export const IMAGE_LIMITS = {
  product: { maxDim: 1000, maxKB: 150 },
  thumb: { maxDim: 360, maxKB: 25 },
  logo: { maxDim: 256, maxKB: 50 },
  banner: { maxDim: 1400, maxKB: 250 },
  vipProof: { maxDim: 1000, maxKB: 200 },
} as const

export const MAX_UPLOADS_PER_PRODUCT = 4
export const MAX_INPUT_FILE_MB = 25

export const HEIC_HELP_MESSAGE =
  'Ảnh định dạng HEIC/HEIF (từ iPhone) chưa được trình duyệt này hỗ trợ. Hãy đổi sang JPG/PNG hoặc trên iPhone vào Cài đặt → Camera → Định dạng → chọn “Tương thích nhất” rồi tải lại.'

export function isHeicFile(file: Pick<File, 'name' | 'type'>): boolean {
  const t = (file.type || '').toLowerCase()
  const n = (file.name || '').toLowerCase()
  return t === 'image/heic' || t === 'image/heif' || n.endsWith('.heic') || n.endsWith('.heif')
}

export function dataUrlKB(dataUrl: string): number {
  const b64 = dataUrl.slice(dataUrl.indexOf(',') + 1)
  return Math.round((b64.length * 3) / 4 / 1024)
}

let webpSupported: boolean | null = null

export function supportsWebpEncode(): boolean {
  if (webpSupported !== null) return webpSupported
  try {
    const c = document.createElement('canvas')
    c.width = 1
    c.height = 1
    webpSupported = c.toDataURL('image/webp', 0.8).startsWith('data:image/webp')
  } catch {
    webpSupported = false
  }
  return webpSupported
}

interface DecodedImage {
  source: CanvasImageSource
  width: number
  height: number
  cleanup: () => void
}

function loadImageElement(src: string, onCleanup?: () => void): Promise<DecodedImage> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () =>
      resolve({
        source: img,
        width: img.naturalWidth,
        height: img.naturalHeight,
        cleanup: () => onCleanup?.(),
      })
    img.onerror = () => {
      onCleanup?.()
      reject(new Error('Không đọc được ảnh.'))
    }
    img.src = src
  })
}

async function decodeSource(source: File | string): Promise<DecodedImage> {
  if (typeof source === 'string') return loadImageElement(source)
  const heic = isHeicFile(source)
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(source, { imageOrientation: 'from-image' })
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      }
    } catch {
      /* fallback to object URL below */
    }
  }
  const objectUrl = URL.createObjectURL(source)
  try {
    return await loadImageElement(objectUrl, () => URL.revokeObjectURL(objectUrl))
  } catch {
    if (heic) throw new Error(HEIC_HELP_MESSAGE)
    throw new Error('Không đọc được tệp ảnh. Hãy thử chọn ảnh JPG, PNG hoặc WebP khác.')
  }
}

/**
 * Step-down drawing keeps memory low and quality crisp when shrinking large phone photos (e.g. 4000x3000 -> 1000x750).
 */
function renderResized(decoded: DecodedImage, targetW: number, targetH: number, transparent: boolean): HTMLCanvasElement {
  let curSource: CanvasImageSource = decoded.source
  let curW = decoded.width
  let curH = decoded.height
  const tempCanvases: HTMLCanvasElement[] = []

  while (curW * 0.5 > targetW && curH * 0.5 > targetH) {
    const nextW = Math.max(targetW, Math.round(curW * 0.5))
    const nextH = Math.max(targetH, Math.round(curH * 0.5))
    const c = document.createElement('canvas')
    c.width = nextW
    c.height = nextH
    const ctx = c.getContext('2d')
    if (!ctx) break
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(curSource, 0, 0, nextW, nextH)
    tempCanvases.push(c)
    curSource = c
    curW = nextW
    curH = nextH
  }

  const out = document.createElement('canvas')
  out.width = targetW
  out.height = targetH
  const ctx = out.getContext('2d')
  if (!ctx) throw new Error('Trình duyệt không hỗ trợ nén ảnh.')
  if (!transparent) {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, targetW, targetH)
  }
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(curSource, 0, 0, targetW, targetH)
  for (const c of tempCanvases) {
    c.width = 0
    c.height = 0
  }
  return out
}

function yieldFrame(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0))
}

/**
 * Resizes and re-encodes an image until it fits under maxKB, returning a data URL.
 * Prefers WebP when supported by the browser, falling back to JPEG (or PNG for transparent logos).
 * Throws a Vietnamese error message when the image cannot be read or made small enough.
 */
export async function compressImage(
  source: File | string,
  opts: { maxDim: number; maxKB: number; transparent?: boolean },
): Promise<string> {
  if (source instanceof File) {
    const heic = isHeicFile(source)
    if (!heic && source.type && !source.type.startsWith('image/')) {
      throw new Error('Tệp không phải hình ảnh.')
    }
    if (source.size > MAX_INPUT_FILE_MB * 1024 * 1024) {
      throw new Error(`Ảnh "${source.name}" quá lớn (tối đa ${MAX_INPUT_FILE_MB} MB trước khi nén).`)
    }
  }

  const decoded = await decodeSource(source)
  const useWebp = supportsWebpEncode()
  const transparent = Boolean(opts.transparent)

  try {
    let dim = opts.maxDim
    for (let attempt = 0; attempt < 7; attempt++) {
      const scale = Math.min(1, dim / Math.max(decoded.width, decoded.height))
      const w = Math.max(1, Math.round(decoded.width * scale))
      const h = Math.max(1, Math.round(decoded.height * scale))
      const canvas = renderResized(decoded, w, h, transparent)

      for (const q of [0.82, 0.72, 0.6, 0.48, 0.38]) {
        const mime = useWebp ? 'image/webp' : transparent ? 'image/png' : 'image/jpeg'
        let out = canvas.toDataURL(mime, q)
        if (useWebp && !out.startsWith('data:image/webp')) {
          out = canvas.toDataURL(transparent ? 'image/png' : 'image/jpeg', q)
        }
        if (dataUrlKB(out) <= opts.maxKB) {
          canvas.width = 0
          canvas.height = 0
          return out
        }
      }

      canvas.width = 0
      canvas.height = 0
      dim = Math.round(dim * 0.75)
      await yieldFrame()
    }
    throw new Error(`Ảnh quá lớn, không nén được dưới ${opts.maxKB} KB. Hãy chọn ảnh khác hoặc dán link ảnh.`)
  } finally {
    decoded.cleanup()
  }
}

export function isImageUrl(s: string): boolean {
  return /^https:\/\/\S+$/i.test(s.trim())
}

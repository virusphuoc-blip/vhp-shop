const FONT_SPEC: Record<string, string> = {
  Archivo: 'Archivo:wght@600;700;800',
  'Baloo 2': 'Baloo+2:wght@500;700;800',
  'Barlow Condensed': 'Barlow+Condensed:wght@600;700',
  'Chakra Petch': 'Chakra+Petch:wght@600;700',
  'Cormorant Garamond': 'Cormorant+Garamond:wght@600;700',
  'Josefin Sans': 'Josefin+Sans:wght@600;700',
  Lexend: 'Lexend:wght@600;700;800',
  Lora: 'Lora:wght@600;700',
  Merriweather: 'Merriweather:wght@700',
  Montserrat: 'Montserrat:wght@600;700;800',
  Nunito: 'Nunito:wght@600;800;900',
  Oswald: 'Oswald:wght@500;600;700',
  'Playfair Display': 'Playfair+Display:wght@600;700',
  Prata: 'Prata',
  Quicksand: 'Quicksand:wght@600;700',
  'Roboto Slab': 'Roboto+Slab:wght@600;700',
  'Space Grotesk': 'Space+Grotesk:wght@600;700',
}

const loaded = new Set<string>(['Be Vietnam Pro'])

/** Tải động Google Font tiêu đề khi mở trang cửa hàng để không làm chậm lần tải đầu. */
export function loadHeadingFont(fontStack: string) {
  if (typeof document === 'undefined' || !fontStack) return
  const primary = fontStack.split(',')[0]?.trim().replace(/^['"]|['"]$/g, '')
  if (!primary || loaded.has(primary)) return
  const spec = FONT_SPEC[primary]
  if (!spec) return
  loaded.add(primary)
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = `https://fonts.googleapis.com/css2?family=${spec}&display=swap`
  document.head.appendChild(link)
}

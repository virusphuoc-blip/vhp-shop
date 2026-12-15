import { useState } from 'react'
import { Alert } from '../../components/ui'
import { buildOrdersCsv, buildProductsCsv, buildStoreBackupJson, downloadTextFile } from '../../lib/backup'
import { getProductMedia, listOrders } from '../../lib/db'
import { useDash } from './DashContext'

export default function BackupCard() {
  const { store, products } = useDash()
  const [busy, setBusy] = useState<'json' | 'products' | 'orders' | ''>('')
  const [msg, setMsg] = useState<{ kind: 'success' | 'error'; text: string } | null>(null)

  const today = () => new Date().toISOString().slice(0, 10)

  const downloadJson = async () => {
    setBusy('json')
    setMsg(null)
    try {
      const [orders, fullProducts] = await Promise.all([
        listOrders(store.id),
        Promise.all(
          products.map(async (p) => {
            if (!p.uploadCount) return p
            const media = await getProductMedia(store.id, p.id)
            return media.length ? { ...p, images: [...p.images, ...media] } : p
          }),
        ),
      ])
      const json = buildStoreBackupJson(store, fullProducts, orders)
      downloadTextFile(`${store.slug}-backup-${today()}.json`, json, 'application/json;charset=utf-8')
      setMsg({ kind: 'success', text: `Đã tải bản sao lưu đầy đủ (${fullProducts.length} sản phẩm, ${orders.length} đơn hàng).` })
    } catch (e) {
      setMsg({ kind: 'error', text: (e as Error).message })
    } finally {
      setBusy('')
    }
  }

  const downloadProducts = () => {
    setBusy('products')
    setMsg(null)
    try {
      downloadTextFile(`${store.slug}-san-pham-${today()}.csv`, buildProductsCsv(products), 'text/csv;charset=utf-8')
      setMsg({ kind: 'success', text: `Đã xuất ${products.length} sản phẩm ra file CSV (mở được bằng Excel).` })
    } catch (e) {
      setMsg({ kind: 'error', text: (e as Error).message })
    } finally {
      setBusy('')
    }
  }

  const downloadOrders = async () => {
    setBusy('orders')
    setMsg(null)
    try {
      const orders = await listOrders(store.id)
      downloadTextFile(`${store.slug}-don-hang-${today()}.csv`, buildOrdersCsv(orders), 'text/csv;charset=utf-8')
      setMsg({ kind: 'success', text: `Đã xuất ${orders.length} đơn hàng ra file CSV (mở được bằng Excel).` })
    } catch (e) {
      setMsg({ kind: 'error', text: (e as Error).message })
    } finally {
      setBusy('')
    }
  }

  return (
    <section className="card space-y-3" data-testid="backup-card">
      <div>
        <h2 className="font-bold">☁️ Sao lưu & xuất dữ liệu cửa hàng</h2>
        <p className="mt-1 text-xs text-slate-600">
          Dữ liệu cửa hàng luôn được đồng bộ thời gian thực trên đám mây Firebase Firestore. Ngoài ra, bạn nên tải bản sao lưu về máy định kỳ để lưu trữ an toàn hoặc đối soát bằng Excel.
        </p>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        <button type="button" className="btn-primary min-h-11 text-xs sm:text-sm" disabled={!!busy} onClick={downloadJson} data-testid="backup-json-btn">
          {busy === 'json' ? 'Đang tạo...' : '⬇ Tải bản sao lưu đầy đủ (.JSON)'}
        </button>
        <button type="button" className="btn-ghost min-h-11 text-xs sm:text-sm" disabled={!!busy} onClick={downloadProducts} data-testid="backup-products-btn">
          {busy === 'products' ? 'Đang xuất...' : `⬇ Xuất sản phẩm (${products.length}) (.CSV)`}
        </button>
        <button type="button" className="btn-ghost min-h-11 text-xs sm:text-sm" disabled={!!busy} onClick={downloadOrders} data-testid="backup-orders-btn">
          {busy === 'orders' ? 'Đang xuất...' : '⬇ Xuất đơn hàng (.CSV)'}
        </button>
      </div>
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
    </section>
  )
}

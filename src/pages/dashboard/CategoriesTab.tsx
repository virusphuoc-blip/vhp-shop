import { useState, type FormEvent } from 'react'
import { Alert } from '../../components/ui'
import { saveCategories } from '../../lib/db'
import { categoryNameError, MAX_CATEGORIES, MAX_CATEGORY_LEN, storeCategories } from '../../lib/categories'
import { getTemplate } from '../../templates'
import { useDash } from './DashContext'

export default function CategoriesTab() {
  const { store, setStore, products, reloadProducts } = useDash()
  const t = getTemplate(store.template)
  const list = storeCategories(store, t.categories)
  const [name, setName] = useState('')
  const [editing, setEditing] = useState<{ from: string; value: string } | null>(null)
  const [err, setErr] = useState('')
  const [ok, setOk] = useState('')
  const [busy, setBusy] = useState(false)
  const countOf = (c: string) => products.filter((p) => p.category === c).length

  const save = async (next: string[], move?: { from: string; to: string }, msg = 'Đã lưu danh mục.') => {
    setErr('')
    setOk('')
    setBusy(true)
    try {
      await saveCategories(store.id, next, move && { ...move, products })
      setStore({ ...store, categories: next })
      if (move && countOf(move.from)) await reloadProducts()
      setOk(msg)
      return true
    } catch (e) {
      setErr((e as { code?: string }).code === 'permission-denied' ? 'Không lưu được danh mục (quyền ghi bị từ chối).' : (e as Error).message)
      return false
    } finally {
      setBusy(false)
    }
  }

  const add = async (e: FormEvent) => {
    e.preventDefault()
    const n = name.trim()
    const bad = categoryNameError(n, list)
    if (bad) return setErr(bad)
    if (await save([...list, n], undefined, `Đã thêm danh mục "${n}".`)) setName('')
  }

  const rename = async (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return
    const n = editing.value.trim()
    if (n === editing.from) return setEditing(null)
    const bad = categoryNameError(n, list, editing.from)
    if (bad) return setErr(bad)
    if (await save(list.map((c) => (c === editing.from ? n : c)), { from: editing.from, to: n }, `Đã đổi "${editing.from}" thành "${n}".`)) setEditing(null)
  }

  const remove = async (c: string) => {
    const n = countOf(c)
    const rest = list.filter((x) => x !== c)
    if (n && !rest.length) return setErr('Không xoá được danh mục cuối cùng khi còn sản phẩm. Hãy thêm danh mục khác trước.')
    const to = rest[0]
    if (!confirm(n ? `Xoá danh mục "${c}"? ${n} sản phẩm sẽ chuyển sang "${to}".` : `Xoá danh mục "${c}"?`)) return
    await save(rest, n ? { from: c, to } : undefined, `Đã xoá danh mục "${c}".`)
  }

  const moveUp = (i: number) => {
    if (i <= 0) return
    const next = [...list]
    ;[next[i - 1], next[i]] = [next[i], next[i - 1]]
    save(next, undefined, 'Đã đổi thứ tự.')
  }

  return (
    <div>
      <p className="text-sm text-slate-600">Danh mục hiện trên trang cửa hàng theo thứ tự bên dưới. Đổi tên hoặc xoá danh mục sẽ tự chuyển các sản phẩm thuộc danh mục đó.</p>
      {!store.categories && <p className="mt-1 text-xs text-slate-500">Đang dùng danh mục mặc định của mẫu {t.name}. Thêm/sửa/xoá lần đầu sẽ lưu thành danh mục riêng của shop.</p>}
      <form onSubmit={add} className="mt-3 flex gap-2">
        <input className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={MAX_CATEGORY_LEN} placeholder="Tên danh mục mới" aria-label="Tên danh mục mới" />
        <button className="btn-primary shrink-0" disabled={busy || list.length >= MAX_CATEGORIES}>+ Thêm</button>
      </form>
      {err && <div className="mt-3"><Alert>{err}</Alert></div>}
      {ok && <div className="mt-3"><Alert kind="success">{ok}</Alert></div>}
      <ul className="mt-4 space-y-2">
        {list.map((c, i) => (
          <li key={c} className="card flex items-center gap-2 p-3" data-testid="dash-category">
            {editing?.from === c ? (
              <form onSubmit={rename} className="flex flex-1 gap-2">
                <input className="field" autoFocus value={editing.value} maxLength={MAX_CATEGORY_LEN} onChange={(e) => setEditing({ from: c, value: e.target.value })} aria-label={`Tên mới cho ${c}`} />
                <button className="btn-primary shrink-0 px-3" disabled={busy}>Lưu</button>
                <button type="button" className="btn-ghost shrink-0 px-3" onClick={() => setEditing(null)}>Huỷ</button>
              </form>
            ) : (
              <>
                <span className="text-xl">{t.categoryIcons[c] || t.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{c}</div>
                  <div className="text-xs text-slate-500">{countOf(c)} sản phẩm</div>
                </div>
                <button type="button" className="btn-ghost px-2" disabled={busy || i === 0} onClick={() => moveUp(i)} aria-label={`Đưa ${c} lên trên`}>↑</button>
                <button type="button" className="btn-ghost px-2.5" disabled={busy} onClick={() => { setErr(''); setEditing({ from: c, value: c }) }} aria-label={`Sửa ${c}`}>Sửa</button>
                <button type="button" className="btn-ghost px-2.5 text-rose-600" disabled={busy} onClick={() => remove(c)} aria-label={`Xoá ${c}`}>Xoá</button>
              </>
            )}
          </li>
        ))}
        {!list.length && <li className="py-10 text-center text-slate-500">Chưa có danh mục.</li>}
      </ul>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Plus, Trash2, X, ChevronDown, FileText } from 'lucide-react'
import { api } from '../api'

const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(n)

const STATUS_OPTS = ['draft', 'sent', 'paid', 'overdue']
const statusStyle = {
  paid: 'bg-emerald-500/15 text-emerald-400 border-emerald-400/20',
  sent: 'bg-sky-500/15 text-sky-400 border-sky-400/20',
  overdue: 'bg-rose-500/15 text-rose-400 border-rose-400/20',
  draft: 'bg-white/5 text-white/40 border-white/10',
}

const emptyItem = { description: '', quantity: 1, unit_price: 0 }

function InvoiceModal({ clients, onClose, onSaved, editInv }) {
  const today = new Date().toISOString().split('T')[0]
  const due30 = new Date(Date.now() + 30 * 864e5).toISOString().split('T')[0]
  const [form, setForm] = useState({
    number: '',
    client_id: clients[0]?.id || '',
    status: 'draft',
    issue_date: today,
    due_date: due30,
    notes: '',
    items: [{ ...emptyItem }],
    ...editInv ? {
      number: editInv.number,
      client_id: editInv.client_id,
      status: editInv.status,
      issue_date: editInv.issue_date,
      due_date: editInv.due_date,
      notes: editInv.notes || '',
      items: editInv.items.map(i => ({ description: i.description, quantity: i.quantity, unit_price: i.unit_price })),
    } : {}
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!editInv) {
      api.invoices.nextNumber().then(r => setForm(f => ({ ...f, number: r.number })))
    }
  }, [])

  const setF = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))
  const setItem = (i, k) => (e) => setForm(f => {
    const items = [...f.items]
    items[i] = { ...items[i], [k]: k === 'description' ? e.target.value : parseFloat(e.target.value) || 0 }
    return { ...f, items }
  })
  const addItem = () => setForm(f => ({ ...f, items: [...f.items, { ...emptyItem }] }))
  const removeItem = (i) => setForm(f => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }))

  const total = form.items.reduce((sum, i) => sum + (i.quantity * i.unit_price), 0)

  const save = async () => {
    if (!form.number || !form.client_id) { setError('Invoice number and client are required'); return }
    setLoading(true)
    try {
      const payload = { ...form, client_id: parseInt(form.client_id) }
      if (editInv) await api.invoices.update(editInv.id, payload)
      else await api.invoices.create(payload)
      onSaved()
    } catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="card w-full max-w-2xl max-h-[90vh] flex flex-col slide-in" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-6 border-b border-ink-700">
          <h2 className="font-display text-2xl">{editInv ? 'Edit Invoice' : 'New Invoice'}</h2>
          <button className="btn-ghost p-2 !px-2" onClick={onClose}><X className="w-4 h-4" /></button>
        </div>

        <div className="overflow-y-auto p-6 space-y-5 flex-1">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Invoice # *</label>
              <input className="input font-mono" value={form.number} onChange={setF('number')} />
            </div>
            <div>
              <label className="label">Status</label>
              <select className="input" value={form.status} onChange={setF('status')}>
                {STATUS_OPTS.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="label">Client *</label>
            <select className="input" value={form.client_id} onChange={setF('client_id')}>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}{c.company ? ` — ${c.company}` : ''}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Issue Date</label>
              <input className="input" type="date" value={form.issue_date} onChange={setF('issue_date')} />
            </div>
            <div>
              <label className="label">Due Date</label>
              <input className="input" type="date" value={form.due_date} onChange={setF('due_date')} />
            </div>
          </div>

          {/* Line items */}
          <div>
            <label className="label">Line Items</label>
            <div className="space-y-2 mb-3">
              <div className="grid grid-cols-12 gap-2 text-xs text-white/30 uppercase tracking-wider px-1">
                <span className="col-span-6">Description</span>
                <span className="col-span-2">Qty</span>
                <span className="col-span-3">Unit Price</span>
                <span className="col-span-1" />
              </div>
              {form.items.map((item, i) => (
                <div key={i} className="grid grid-cols-12 gap-2 items-center">
                  <input className="input col-span-6" value={item.description} onChange={setItem(i, 'description')} placeholder="Service description" />
                  <input className="input col-span-2 font-mono" type="number" min="0.01" step="0.01" value={item.quantity} onChange={setItem(i, 'quantity')} />
                  <input className="input col-span-3 font-mono" type="number" min="0" step="0.01" value={item.unit_price} onChange={setItem(i, 'unit_price')} />
                  <button className="col-span-1 text-white/20 hover:text-rose-400 transition-colors" onClick={() => removeItem(i)}><X className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
            <button className="btn-ghost text-xs" onClick={addItem}><Plus className="w-3 h-3" /> Add Line Item</button>
          </div>

          <div className="flex justify-end">
            <div className="text-right bg-ink-800 rounded-xl px-5 py-3">
              <p className="text-white/40 text-xs mb-1">Total</p>
              <p className="font-mono text-2xl text-gold-400 font-semibold">{fmt(total)}</p>
            </div>
          </div>

          <div>
            <label className="label">Notes</label>
            <textarea className="input resize-none" rows={2} value={form.notes} onChange={setF('notes')} placeholder="Payment terms, bank details, thank-you note…" />
          </div>
        </div>

        <div className="p-6 border-t border-ink-700">
          {error && <p className="text-rose-400 text-sm mb-4">{error}</p>}
          <div className="flex gap-3">
            <button className="btn-ghost flex-1 justify-center" onClick={onClose}>Cancel</button>
            <button className="btn-primary flex-1 justify-center" onClick={save} disabled={loading}>
              {loading ? 'Saving…' : editInv ? 'Update Invoice' : 'Create Invoice'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Invoices() {
  const [invoices, setInvoices] = useState([])
  const [clients, setClients] = useState([])
  const [filterStatus, setFilterStatus] = useState('')
  const [modal, setModal] = useState(false)
  const [editInv, setEditInv] = useState(null)

  const load = async () => {
    const [invs, cls] = await Promise.all([
      api.invoices.list(filterStatus ? { status: filterStatus } : {}),
      api.clients.list()
    ])
    setInvoices(invs)
    setClients(cls)
  }

  useEffect(() => { load() }, [filterStatus])

  const del = async (id) => {
    if (!confirm('Delete this invoice?')) return
    await api.invoices.delete(id)
    load()
  }

  const quickStatus = async (id, status) => {
    await api.invoices.update(id, { status })
    load()
  }

  const fmt2 = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(n)

  return (
    <div className="space-y-8 animate-in">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-4xl text-white mb-1">Invoices</h1>
          <p className="text-white/40">{invoices.length} result{invoices.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex gap-3">
          <select className="input w-auto" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="">All Status</option>
            {STATUS_OPTS.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </select>
          <button className="btn-primary" onClick={() => { setEditInv(null); setModal(true) }}>
            <Plus className="w-4 h-4" /> New Invoice
          </button>
        </div>
      </div>

      <div className="card overflow-hidden">
        {invoices.length === 0 ? (
          <div className="p-16 text-center">
            <FileText className="w-12 h-12 text-white/10 mx-auto mb-4" />
            <p className="text-white/30">No invoices found.</p>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-ink-700">
                {['Invoice', 'Client', 'Issue Date', 'Due Date', 'Total', 'Status', ''].map(h => (
                  <th key={h} className="text-left text-xs text-white/30 uppercase tracking-wider px-6 py-3 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.id} className="border-b border-ink-700/50 hover:bg-ink-800/40 transition-colors group">
                  <td className="px-6 py-4 font-mono text-sm text-gold-400">{inv.number}</td>
                  <td className="px-6 py-4">
                    <p className="text-sm text-white">{inv.client.name}</p>
                    {inv.client.company && <p className="text-xs text-white/30">{inv.client.company}</p>}
                  </td>
                  <td className="px-6 py-4 text-sm text-white/50 font-mono">{inv.issue_date}</td>
                  <td className="px-6 py-4 text-sm text-white/50 font-mono">{inv.due_date}</td>
                  <td className="px-6 py-4 font-mono text-sm font-medium text-white">{fmt2(inv.total)}</td>
                  <td className="px-6 py-4">
                    <div className="relative group/status">
                      <span className={`status-badge border ${statusStyle[inv.status]} cursor-pointer flex items-center gap-1`}>
                        {inv.status} <ChevronDown className="w-3 h-3" />
                      </span>
                      <div className="absolute left-0 top-full mt-1 card py-1 z-10 min-w-32 hidden group-hover/status:block shadow-xl">
                        {STATUS_OPTS.filter(s => s !== inv.status).map(s => (
                          <button key={s} className="w-full text-left px-4 py-2 text-sm hover:bg-ink-800 transition-colors"
                            onClick={() => quickStatus(inv.id, s)}>
                            <span className={`status-badge border ${statusStyle[s]}`}>{s}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button className="btn-ghost p-2 !px-2 text-xs" onClick={() => { setEditInv(inv); setModal(true) }}>Edit</button>
                      <button className="btn-danger p-2 !px-2" onClick={() => del(inv.id)}><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modal && (
        <InvoiceModal
          clients={clients}
          editInv={editInv}
          onClose={() => setModal(false)}
          onSaved={() => { setModal(false); load() }}
        />
      )}
    </div>
  )
}

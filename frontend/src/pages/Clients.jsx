import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, X, Building2, Mail, Phone } from 'lucide-react'
import { api } from '../api'

const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(n)

const emptyForm = { name: '', email: '', company: '', phone: '', address: '' }

export default function Clients() {
  const [clients, setClients] = useState([])
  const [modal, setModal] = useState(null) // null | 'new' | client obj
  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const load = () => api.clients.list().then(setClients)
  useEffect(() => { load() }, [])

  const openNew = () => { setForm(emptyForm); setModal('new'); setError('') }
  const openEdit = (c) => { setForm({ name: c.name, email: c.email || '', company: c.company || '', phone: c.phone || '', address: c.address || '' }); setModal(c); setError('') }
  const close = () => setModal(null)

  const save = async () => {
    if (!form.name.trim()) { setError('Name is required'); return }
    setLoading(true)
    try {
      if (modal === 'new') await api.clients.create(form)
      else await api.clients.update(modal.id, form)
      await load()
      close()
    } catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }

  const del = async (id) => {
    if (!confirm('Delete this client and all their invoices?')) return
    await api.clients.delete(id)
    load()
  }

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  return (
    <div className="space-y-8 animate-in">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-4xl text-white mb-1">Clients</h1>
          <p className="text-white/40">{clients.length} client{clients.length !== 1 ? 's' : ''}</p>
        </div>
        <button className="btn-primary" onClick={openNew}>
          <Plus className="w-4 h-4" /> New Client
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {clients.map((c, i) => (
          <div key={c.id} className="card p-6 group hover:border-ink-600 transition-colors" style={{ animationDelay: `${i * 40}ms` }}>
            <div className="flex items-start justify-between mb-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-gold-400/20 to-gold-600/10 flex items-center justify-center border border-gold-400/20">
                <span className="font-display text-gold-400 text-lg">{c.name[0]}</span>
              </div>
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button className="btn-ghost p-2 !px-2" onClick={() => openEdit(c)}><Pencil className="w-3.5 h-3.5" /></button>
                <button className="btn-danger p-2 !px-2" onClick={() => del(c.id)}><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>

            <h3 className="font-semibold text-white text-lg mb-0.5">{c.name}</h3>
            {c.company && <p className="text-white/40 text-sm flex items-center gap-1.5 mb-3"><Building2 className="w-3 h-3" />{c.company}</p>}

            <div className="space-y-1.5 mb-5">
              {c.email && <p className="text-white/40 text-xs flex items-center gap-1.5"><Mail className="w-3 h-3" />{c.email}</p>}
              {c.phone && <p className="text-white/40 text-xs flex items-center gap-1.5"><Phone className="w-3 h-3" />{c.phone}</p>}
            </div>

            <div className="border-t border-ink-700 pt-4 grid grid-cols-3 gap-3">
              <div>
                <p className="text-white/30 text-xs mb-0.5">Invoices</p>
                <p className="font-mono text-white font-medium">{c.total_invoices}</p>
              </div>
              <div>
                <p className="text-white/30 text-xs mb-0.5">Revenue</p>
                <p className="font-mono text-emerald-400 font-medium text-sm">{fmt(c.total_revenue)}</p>
              </div>
              <div>
                <p className="text-white/30 text-xs mb-0.5">Owed</p>
                <p className={`font-mono font-medium text-sm ${c.outstanding > 0 ? 'text-rose-400' : 'text-white/30'}`}>{fmt(c.outstanding)}</p>
              </div>
            </div>
          </div>
        ))}

        {clients.length === 0 && (
          <div className="col-span-full card p-16 text-center">
            <Building2 className="w-12 h-12 text-white/10 mx-auto mb-4" />
            <p className="text-white/30">No clients yet. Add your first one!</p>
          </div>
        )}
      </div>

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={close}>
          <div className="card w-full max-w-lg p-6 slide-in" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display text-2xl">{modal === 'new' ? 'New Client' : 'Edit Client'}</h2>
              <button className="btn-ghost p-2 !px-2" onClick={close}><X className="w-4 h-4" /></button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="label">Name *</label>
                <input className="input" value={form.name} onChange={set('name')} placeholder="Full name" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Company</label>
                  <input className="input" value={form.company} onChange={set('company')} placeholder="Company name" />
                </div>
                <div>
                  <label className="label">Phone</label>
                  <input className="input" value={form.phone} onChange={set('phone')} placeholder="+1 555 0100" />
                </div>
              </div>
              <div>
                <label className="label">Email</label>
                <input className="input" type="email" value={form.email} onChange={set('email')} placeholder="email@example.com" />
              </div>
              <div>
                <label className="label">Address</label>
                <textarea className="input resize-none" rows={2} value={form.address} onChange={set('address')} placeholder="Street, City, State ZIP" />
              </div>
            </div>

            {error && <p className="text-rose-400 text-sm mt-4">{error}</p>}

            <div className="flex gap-3 mt-6">
              <button className="btn-ghost flex-1 justify-center" onClick={close}>Cancel</button>
              <button className="btn-primary flex-1 justify-center" onClick={save} disabled={loading}>
                {loading ? 'Saving…' : 'Save Client'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

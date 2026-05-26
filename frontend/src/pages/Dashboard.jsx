import { useEffect, useState } from 'react'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { TrendingUp, Users, FileText, AlertCircle, Clock, CheckCircle2 } from 'lucide-react'
import { api } from '../api'

const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(n)

const statusStyle = {
  paid: 'bg-emerald-500/15 text-emerald-400',
  sent: 'bg-sky-500/15 text-sky-400',
  overdue: 'bg-rose-500/15 text-rose-400',
  draft: 'bg-white/10 text-white/50',
}

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="card px-4 py-3">
        <p className="text-white/50 text-xs mb-1">{label}</p>
        <p className="text-gold-400 font-mono font-medium">{fmt(payload[0].value)}</p>
      </div>
    )
  }
  return null
}

export default function Dashboard() {
  const [data, setData] = useState(null)

  useEffect(() => {
    api.dashboard().then(setData).catch(console.error)
  }, [])

  if (!data) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 rounded-full border-2 border-gold-400 border-t-transparent animate-spin" />
    </div>
  )

  const stats = [
    { label: 'Total Earned', value: fmt(data.total_revenue), icon: TrendingUp, color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
    { label: 'Outstanding', value: fmt(data.outstanding), icon: Clock, color: 'text-sky-400', bg: 'bg-sky-400/10' },
    { label: 'Overdue', value: fmt(data.overdue), icon: AlertCircle, color: 'text-rose-400', bg: 'bg-rose-400/10' },
    { label: 'Total Clients', value: data.total_clients, icon: Users, color: 'text-gold-400', bg: 'bg-gold-400/10' },
  ]

  return (
    <div className="space-y-8 animate-in">
      {/* Header */}
      <div>
        <h1 className="font-display text-4xl text-white mb-1">Overview</h1>
        <p className="text-white/40">Your financial snapshot at a glance</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map((s, i) => (
          <div key={i} className="card p-5" style={{ animationDelay: `${i * 60}ms` }}>
            <div className={`w-10 h-10 rounded-xl ${s.bg} flex items-center justify-center mb-4`}>
              <s.icon className={`w-5 h-5 ${s.color}`} />
            </div>
            <p className="text-white/40 text-xs uppercase tracking-wider mb-1">{s.label}</p>
            <p className="text-2xl font-mono font-semibold text-white">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Chart + Status breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="card p-6 xl:col-span-2">
          <h2 className="text-white/60 text-sm font-medium uppercase tracking-wider mb-6">Revenue (6 months)</h2>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={data.monthly_revenue}>
              <defs>
                <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f5c842" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#f5c842" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 12 }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 11 }} tickFormatter={(v) => `$${v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v}`} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="revenue" stroke="#f5c842" strokeWidth={2} fill="url(#rev)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-6">
          <h2 className="text-white/60 text-sm font-medium uppercase tracking-wider mb-6">Invoice Status</h2>
          <div className="space-y-4">
            {[
              { label: 'Paid', count: data.paid_count, color: 'bg-emerald-400' },
              { label: 'Sent', count: data.sent_count, color: 'bg-sky-400' },
              { label: 'Overdue', count: data.overdue_count, color: 'bg-rose-400' },
              { label: 'Draft', count: data.draft_count, color: 'bg-white/20' },
            ].map((s) => {
              const total = data.paid_count + data.sent_count + data.overdue_count + data.draft_count
              const pct = total > 0 ? (s.count / total) * 100 : 0
              return (
                <div key={s.label}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-white/60">{s.label}</span>
                    <span className="text-white font-mono">{s.count}</span>
                  </div>
                  <div className="h-1.5 bg-ink-700 rounded-full overflow-hidden">
                    <div className={`h-full ${s.color} rounded-full transition-all duration-700`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Recent invoices */}
      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-ink-700">
          <h2 className="text-white/60 text-sm font-medium uppercase tracking-wider">Recent Invoices</h2>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-ink-700">
              {['Invoice', 'Client', 'Amount', 'Due', 'Status'].map(h => (
                <th key={h} className="text-left text-xs text-white/30 uppercase tracking-wider px-6 py-3 font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.recent_invoices.map((inv) => (
              <tr key={inv.id} className="border-b border-ink-700/50 hover:bg-ink-800/50 transition-colors">
                <td className="px-6 py-4 font-mono text-sm text-gold-400">{inv.number}</td>
                <td className="px-6 py-4 text-sm text-white">{inv.client.name}</td>
                <td className="px-6 py-4 font-mono text-sm text-white">{fmt(inv.total)}</td>
                <td className="px-6 py-4 text-sm text-white/40">{inv.due_date}</td>
                <td className="px-6 py-4">
                  <span className={`status-badge ${statusStyle[inv.status]}`}>{inv.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

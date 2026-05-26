import { useState } from 'react'
import { LayoutDashboard, Users, FileText, Zap } from 'lucide-react'
import Dashboard from './pages/Dashboard'
import Clients from './pages/Clients'
import Invoices from './pages/Invoices'

const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'invoices', label: 'Invoices', icon: FileText },
  { id: 'clients', label: 'Clients', icon: Users },
]

export default function App() {
  const [page, setPage] = useState('dashboard')

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className="w-60 flex-shrink-0 flex flex-col bg-ink-900 border-r border-ink-700">
        {/* Logo */}
        <div className="px-6 py-6 border-b border-ink-700">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gold-400 flex items-center justify-center">
              <Zap className="w-4 h-4 text-ink-950" />
            </div>
            <div>
              <span className="font-display text-white text-lg leading-none block">InvoiceFlow</span>
              <span className="text-white/30 text-xs">Freelance Finance</span>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setPage(id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-200 ${
                page === id
                  ? 'bg-gold-400/10 text-gold-400 font-medium'
                  : 'text-white/40 hover:text-white hover:bg-ink-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </nav>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-ink-700">
          <p className="text-white/20 text-xs">Built with FastAPI + React</p>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-6xl mx-auto px-8 py-8">
          {page === 'dashboard' && <Dashboard />}
          {page === 'invoices' && <Invoices />}
          {page === 'clients' && <Clients />}
        </div>
      </main>
    </div>
  )
}

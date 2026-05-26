const BASE = '/api'

async function req(path, options = {}) {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Request failed' }))
    throw new Error(err.detail || 'Request failed')
  }
  return res.status === 204 ? null : res.json()
}

export const api = {
  dashboard: () => req('/dashboard'),

  clients: {
    list: () => req('/clients'),
    create: (data) => req('/clients', { method: 'POST', body: data }),
    update: (id, data) => req(`/clients/${id}`, { method: 'PUT', body: data }),
    delete: (id) => req(`/clients/${id}`, { method: 'DELETE' }),
  },

  invoices: {
    list: (params = {}) => {
      const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString()
      return req(`/invoices${qs ? '?' + qs : ''}`)
    },
    create: (data) => req('/invoices', { method: 'POST', body: data }),
    update: (id, data) => req(`/invoices/${id}`, { method: 'PUT', body: data }),
    delete: (id) => req(`/invoices/${id}`, { method: 'DELETE' }),
    nextNumber: () => req('/invoices/next-number'),
  },
}

'use client'

import { useState, useEffect } from 'react'
import { Button, Input, Badge } from '@/components/ui'

type Contact = {
  id: string
  phone: string
  name: string | null
  email: string | null
  company: string | null
  consentType: string
  dncListed: boolean
  totalCalls: number
  lastCalledAt: string | null
  lastOutcome: string | null
}

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)

  const loadContacts = (p: number, q?: string) => {
    setLoading(true)
    const params = new URLSearchParams({ page: p.toString(), limit: '50' })
    if (q) params.set('search', q)
    fetch(`/api/calling/contacts?${params}`)
      .then(r => r.json())
      .then(d => {
        setContacts(d.contacts ?? [])
        setTotal(d.pagination?.total ?? 0)
        setPage(p)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => { loadContacts(1) }, [])

  const handleSearch = () => { loadContacts(1, search) }

  const addContact = async () => {
    const phone = prompt('Phone (E.164):')
    if (!phone) return
    const name = prompt('Name:')
    const res = await fetch('/api/calling/contacts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, name: name || 'Unknown', consentType: 'NONE' }),
    })
    if (res.ok) loadContacts(page, search)
    else {
      const d = await res.json()
      alert(d.error)
    }
  }

  const toggleDNC = async (id: string, current: boolean) => {
    await fetch(`/api/calling/contacts/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dncListed: !current,
        ...(current ? {} : { optOutDate: new Date().toISOString(), optOutMethod: 'manual' }),
      }),
    })
    loadContacts(page, search)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-gray-900">Contacts</h2>
        <Button onClick={addContact}>+ Add Contact</Button>
      </div>

      <div className="flex gap-2 mb-4">
        <Input placeholder="Search by name, phone, email..." value={search}
          onChange={e => setSearch(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSearch()} />
        <Button variant="secondary" onClick={handleSearch}>Search</Button>
      </div>

      {loading ? (
        <p className="text-sm text-gray-400">Loading...</p>
      ) : contacts.length === 0 ? (
        <p className="text-sm text-gray-400">No contacts found.</p>
      ) : (
        <>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-xs font-medium text-gray-500 uppercase">
                <th className="pb-2">Phone</th>
                <th className="pb-2">Name</th>
                <th className="pb-2">Company</th>
                <th className="pb-2">Consent</th>
                <th className="pb-2">Calls</th>
                <th className="pb-2">DNC</th>
              </tr>
            </thead>
            <tbody>
              {contacts.map(c => (
                <tr key={c.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-2 font-mono">{c.phone}</td>
                  <td className="py-2 text-gray-700">{c.name ?? '-'}</td>
                  <td className="py-2 text-gray-500">{c.company ?? '-'}</td>
                  <td className="py-2">
                    <Badge tone={c.consentType === 'PEWC' ? 'green' : c.consentType === 'EXPRESS' ? 'blue' : 'gray'}>
                      {c.consentType}
                    </Badge>
                  </td>
                  <td className="py-2 text-gray-500">{c.totalCalls}</td>
                  <td className="py-2">
                    <button
                      onClick={() => toggleDNC(c.id, c.dncListed)}
                      className={`rounded-md px-2 py-1 text-xs font-medium ${c.dncListed ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-600'}`}
                    >
                      {c.dncListed ? 'DNC' : 'Active'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex gap-2 mt-4">
            <button disabled={page <= 1} onClick={() => loadContacts(page - 1, search)}
              className="px-3 py-1 text-sm border border-gray-300 rounded-md disabled:opacity-50">Prev</button>
            <span className="px-3 py-1 text-sm text-gray-500">Page {page} ({total} total)</span>
            <button disabled={contacts.length < 50} onClick={() => loadContacts(page + 1, search)}
              className="px-3 py-1 text-sm border border-gray-300 rounded-md disabled:opacity-50">Next</button>
          </div>
        </>
      )}
    </div>
  )
}

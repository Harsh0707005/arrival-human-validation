'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

interface Annotater {
  id: number
  name: string
  email: string
  isAdmin: boolean
}

interface StatsItem {
  annotaterId: number
  name: string
  email: string
  totalValidated: number
}

export default function AdminDashboard() {
  const router = useRouter()
  const [annotaters, setAnnotaters] = useState<Annotater[]>([])
  const [stats, setStats] = useState<StatsItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [formData, setFormData] = useState({ name: '', email: '', password: '', isAdmin: false })
  const [creating, setCreating] = useState(false)
  const [passwordChange, setPasswordChange] = useState({ id: 0, password: '' })
  const [changingPassword, setChangingPassword] = useState(false)

  const loadData = async () => {
    try {
      setLoading(true)
      const [annotatersRes, statsRes] = await Promise.all([
        fetch('/api/admin/annotaters'),
        fetch('/api/admin/stats')
      ])
      const annotatersJson = await annotatersRes.json()
      const statsJson = await statsRes.json()
      if (!annotatersJson.success) throw new Error(annotatersJson.message || 'Failed to load annotaters')
      if (!statsJson.success) throw new Error(statsJson.message || 'Failed to load stats')
      setAnnotaters(annotatersJson.annotaters)
      setStats(statsJson.stats)
    } catch (err: any) {
      setError(err.message || 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setCreating(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/annotaters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })
      const json = await res.json()
      if (!json.success) throw new Error(json.message || 'Failed to create annotater')
      setFormData({ name: '', email: '', password: '', isAdmin: false })
      await loadData()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setCreating(false)
    }
  }

  const handlePasswordChange = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setChangingPassword(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/annotaters', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(passwordChange)
      })
      const json = await res.json()
      if (!json.success) throw new Error(json.message || 'Failed to change password')
      setPasswordChange({ id: 0, password: '' })
      await loadData()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setChangingPassword(false)
    }
  }

  if (loading) {
    return (
      <main style={{ padding: 24 }}>
        <div style={{ background: '#fff', padding: 40, borderRadius: 12, textAlign: 'center', boxShadow: '0 2px 10px rgba(0,0,0,0.1)', maxWidth: 600, margin: '0 auto' }}>
          <h2 style={{ margin: 0 }}>Loading Admin Dashboard...</h2>
        </div>
      </main>
    )
  }

  return (
    <main style={{ padding: 24 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 20 }}>
        <section style={{ background: '#fff', padding: 20, borderRadius: 8, boxShadow: '0 2px 10px rgba(0,0,0,0.1)' }}>
          <h3 style={{ marginTop: 0, marginBottom: 12 }}>Create Annotater</h3>
          {error && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 6, padding: 12, marginBottom: 12, color: '#b91c1c' }}>{error}</div>
          )}
          <form onSubmit={handleCreate}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Name</label>
                <input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required style={{ width: '100%', padding: 10, border: '2px solid #e5e7eb', borderRadius: 6 }} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Email</label>
                <input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required style={{ width: '100%', padding: 10, border: '2px solid #e5e7eb', borderRadius: 6 }} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Password</label>
                <input type="password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} required style={{ width: '100%', padding: 10, border: '2px solid #e5e7eb', borderRadius: 6 }} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input id="grant-admin" type="checkbox" checked={formData.isAdmin} onChange={(e) => setFormData({ ...formData, isAdmin: e.target.checked })} />
                <label htmlFor="grant-admin" style={{ userSelect: 'none', cursor: 'pointer' }}>Grant admin access</label>
              </div>
            </div>
            <button type="submit" disabled={creating} style={{ marginTop: 16, background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: '#fff', border: 'none', padding: '10px 16px', borderRadius: 6, cursor: creating ? 'not-allowed' : 'pointer', fontWeight: 700 }}>
              {creating ? 'Creating...' : 'Create Annotater'}
            </button>
          </form>
        </section>

        <section style={{ background: '#fff', padding: 20, borderRadius: 8, boxShadow: '0 2px 10px rgba(0,0,0,0.1)' }}>
          <h3 style={{ marginTop: 0, marginBottom: 12 }}>Annotater Stats</h3>
          <div style={{ overflow: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', borderBottom: '2px solid #eee', padding: 8 }}>Name</th>
                  <th style={{ textAlign: 'left', borderBottom: '2px solid #eee', padding: 8 }}>Email</th>
                  <th style={{ textAlign: 'right', borderBottom: '2px solid #eee', padding: 8 }}>Validated Products</th>
                </tr>
              </thead>
              <tbody>
                {stats.map((row) => (
                  <tr key={row.annotaterId}>
                    <td style={{ padding: 8, borderBottom: '1px solid #f3f4f6' }}>{row.name}</td>
                    <td style={{ padding: 8, borderBottom: '1px solid #f3f4f6' }}>{row.email}</td>
                    <td style={{ padding: 8, borderBottom: '1px solid #f3f4f6', textAlign: 'right' }}>{row.totalValidated}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section style={{ background: '#fff', padding: 20, borderRadius: 8, boxShadow: '0 2px 10px rgba(0,0,0,0.1)' }}>
          <h3 style={{ marginTop: 0, marginBottom: 12 }}>Change Password</h3>
          <form onSubmit={handlePasswordChange}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Select Annotater</label>
                <select 
                  value={passwordChange.id} 
                  onChange={(e) => setPasswordChange({ ...passwordChange, id: parseInt(e.target.value) })}
                  required
                  style={{ width: '100%', padding: 10, border: '2px solid #e5e7eb', borderRadius: 6 }}
                >
                  <option value={0}>Select an annotater...</option>
                  {annotaters.map((a) => (
                    <option key={a.id} value={a.id}>{a.name} ({a.email}) {a.isAdmin ? '(admin)' : ''}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>New Password</label>
                <input 
                  type="password" 
                  value={passwordChange.password} 
                  onChange={(e) => setPasswordChange({ ...passwordChange, password: e.target.value })} 
                  required 
                  style={{ width: '100%', padding: 10, border: '2px solid #e5e7eb', borderRadius: 6 }} 
                />
              </div>
            </div>
            <button 
              type="submit" 
              disabled={changingPassword || passwordChange.id === 0} 
              style={{ 
                marginTop: 16, 
                background: changingPassword ? '#9ca3af' : 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', 
                color: '#fff', 
                border: 'none', 
                padding: '10px 16px', 
                borderRadius: 6, 
                cursor: changingPassword ? 'not-allowed' : 'pointer', 
                fontWeight: 700 
              }}
            >
              {changingPassword ? 'Changing...' : 'Change Password'}
            </button>
          </form>
        </section>

        <section style={{ background: '#fff', padding: 20, borderRadius: 8, boxShadow: '0 2px 10px rgba(0,0,0,0.1)' }}>
          <h3 style={{ marginTop: 0, marginBottom: 12 }}>All Annotaters</h3>
          <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
            {annotaters.map((a) => (
              <li key={a.id} style={{ padding: 10, borderBottom: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>
                  <strong>{a.name}</strong> — {a.email} {a.isAdmin ? '(admin)' : ''}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  )
}



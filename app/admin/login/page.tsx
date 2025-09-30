'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function AdminLoginPage() {
  const router = useRouter()
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const checkAdmin = async () => {
      try {
        const response = await fetch('/api/me')
        const result = await response.json()
        if (result.success && result.user?.isAdmin) {
          router.replace('/admin')
          if (typeof window !== 'undefined') window.location.href = '/admin'
        }
      } catch {}
    }
    checkAdmin()
  }, [router])

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    setError(null)
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })
      const result = await response.json()
      if (result.success) {
        router.replace('/admin')
        if (typeof window !== 'undefined') window.location.href = '/admin'
      } else {
        setError(result.message || 'Login failed')
      }
    } catch (err: any) {
      setError('Error logging in: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main style={{ 
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(135deg, #0ea5e9 0%, #6366f1 100%)', padding: 24
    }}>
      <div style={{ background: '#fff', padding: 40, borderRadius: 12, boxShadow: '0 10px 40px rgba(0,0,0,0.2)', maxWidth: 450, width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: 30 }}>
          <h1 style={{ margin: '0 0 10px 0', color: '#111827', fontSize: '2rem', fontWeight: 800 }}>Admin Login</h1>
          <p style={{ margin: 0, color: '#6b7280', fontSize: '1rem' }}>Access the admin dashboard</p>
        </div>

        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 6, padding: 12, marginBottom: 20, color: '#b91c1c', fontSize: '0.9rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 20 }}>
            <label htmlFor="email" style={{ display: 'block', marginBottom: 8, fontWeight: 600, color: '#111827', fontSize: '0.95rem' }}>Email *</label>
            <input type="email" name="email" id="email" value={formData.email} onChange={(e) => handleInputChange('email', e.target.value)} required placeholder="Enter admin email" style={{ width: '100%', padding: 12, border: '2px solid #e5e7eb', borderRadius: 6, fontSize: '1rem', outline: 'none' }} />
          </div>
          <div style={{ marginBottom: 25 }}>
            <label htmlFor="password" style={{ display: 'block', marginBottom: 8, fontWeight: 600, color: '#111827', fontSize: '0.95rem' }}>Password *</label>
            <input type="password" name="password" id="password" value={formData.password} onChange={(e) => handleInputChange('password', e.target.value)} required placeholder="Enter password" style={{ width: '100%', padding: 12, border: '2px solid #e5e7eb', borderRadius: 6, fontSize: '1rem', outline: 'none' }} />
          </div>
          <button type="submit" disabled={loading} style={{ width: '100%', background: loading ? '#9ca3af' : 'linear-gradient(135deg, #0ea5e9 0%, #6366f1 100%)', color: '#fff', border: 'none', padding: '14px 20px', borderRadius: 6, cursor: loading ? 'not-allowed' : 'pointer', fontSize: '1rem', fontWeight: 700, transition: 'transform 0.2s, box-shadow 0.2s', opacity: loading ? 0.9 : 1 }}>
            {loading ? 'Logging in...' : 'Login as Admin'}
          </button>
        </form>
      </div>
    </main>
  )
}



'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function LoginPage() {
  const router = useRouter()
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Check if user is already logged in
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/me')
        const result = await response.json()
        
        if (result.success) {
          // Redirect admins to admin dashboard, others to validate
          if (result.user?.isAdmin) {
            router.replace('/admin')
            if (typeof window !== 'undefined') window.location.href = '/admin'
          } else {
            router.replace('/validate')
            if (typeof window !== 'undefined') window.location.href = '/validate'
          }
        }
      } catch (err) {
        // Not logged in, stay on login page
      }
    }
    
    checkAuth()
  }, [router])

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
    setError(null)
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      const result = await response.json()

      if (result.success) {
        // Login successful: admins -> /admin, others -> /validate
        if (result.user?.isAdmin) {
          router.replace('/admin')
          if (typeof window !== 'undefined') window.location.href = '/admin'
        } else {
          router.replace('/validate')
          if (typeof window !== 'undefined') window.location.href = '/validate'
        }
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
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding: 24
    }}>
      <div style={{
        background: '#fff',
        padding: 40,
        borderRadius: 12,
        boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
        maxWidth: 450,
        width: '100%'
      }}>
        <div style={{ textAlign: 'center', marginBottom: 30 }}>
          <h1 style={{
            margin: '0 0 10px 0',
            color: '#333',
            fontSize: '2rem',
            fontWeight: 700,
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            Data Annotater Login
          </h1>
          <p style={{
            margin: 0,
            color: '#666',
            fontSize: '1rem'
          }}>
            Please login to access the validation portal
          </p>
        </div>

        {error && (
          <div style={{
            background: '#fee',
            border: '1px solid #fcc',
            borderRadius: 6,
            padding: 12,
            marginBottom: 20,
            color: '#c33',
            fontSize: '0.9rem'
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 20 }}>
            <label htmlFor="email" style={{ 
              display: 'block', 
              marginBottom: 8, 
              fontWeight: 600,
              color: '#333',
              fontSize: '0.95rem'
            }}>
              Email Address *
            </label>
            <input
              type="email"
              name="email"
              id="email"
              value={formData.email}
              onChange={(e) => handleInputChange('email', e.target.value)}
              required
              placeholder="Enter your email"
              style={{ 
                width: '100%', 
                padding: 12, 
                border: '2px solid #ddd', 
                borderRadius: 6,
                fontSize: '1rem',
                transition: 'border-color 0.2s',
                outline: 'none'
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = '#667eea'
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = '#ddd'
              }}
            />
          </div>

          <div style={{ marginBottom: 25 }}>
            <label htmlFor="password" style={{ 
              display: 'block', 
              marginBottom: 8, 
              fontWeight: 600,
              color: '#333',
              fontSize: '0.95rem'
            }}>
              Password *
            </label>
            <input
              type="password"
              name="password"
              id="password"
              value={formData.password}
              onChange={(e) => handleInputChange('password', e.target.value)}
              required
              placeholder="Enter your password"
              style={{ 
                width: '100%', 
                padding: 12, 
                border: '2px solid #ddd', 
                borderRadius: 6,
                fontSize: '1rem',
                transition: 'border-color 0.2s',
                outline: 'none'
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = '#667eea'
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = '#ddd'
              }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              background: loading 
                ? '#ccc' 
                : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: '#fff',
              border: 'none',
              padding: '14px 20px',
              borderRadius: 6,
              cursor: loading ? 'not-allowed' : 'pointer',
              fontSize: '1rem',
              fontWeight: 700,
              transition: 'transform 0.2s, box-shadow 0.2s',
              opacity: loading ? 0.7 : 1
            }}
            onMouseOver={(e) => {
              if (!loading) {
                e.currentTarget.style.transform = 'translateY(-2px)'
                e.currentTarget.style.boxShadow = '0 4px 20px rgba(102, 126, 234, 0.4)'
              }
            }}
            onMouseOut={(e) => {
              if (!loading) {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = 'none'
              }
            }}
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        {/* Sign-ups disabled: removing register link */}

        <div style={{
          marginTop: 25,
          padding: 15,
          background: '#f8f9fa',
          borderRadius: 6,
          fontSize: '0.85rem',
          color: '#666'
        }}>
          <p style={{ margin: '0 0 8px 0', fontWeight: 600 }}>Note:</p>
          <p style={{ margin: 0 }}>
            You must be logged in to access the product validation portal. 
            All validations will be tracked and linked to your account.
          </p>
        </div>
      </div>
    </main>
  )
}
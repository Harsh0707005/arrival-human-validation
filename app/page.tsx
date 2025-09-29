import Link from 'next/link';

export default function Home() {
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
        maxWidth: 500,
        width: '100%'
      }}>
        <div style={{ textAlign: 'center', marginBottom: 30 }}>
          <h1 style={{ 
            marginTop: 0,
            marginBottom: 10,
            fontSize: '2.5rem',
            fontWeight: 700,
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            Product Validation Portal
          </h1>
          <p style={{ 
            margin: 0, 
            color: '#666',
            fontSize: '1.1rem',
            lineHeight: 1.6
          }}>
            Validate and annotate product information from our database.
          </p>
        </div>

        <div style={{
          background: '#f8f9fa',
          padding: 20,
          borderRadius: 8,
          marginBottom: 25
        }}>
          <h3 style={{ marginTop: 0, marginBottom: 10, color: '#333', fontSize: '1.1rem' }}>
            Getting Started
          </h3>
          <p style={{ margin: 0, color: '#666', fontSize: '0.95rem', lineHeight: 1.6 }}>
            You must be logged in as a data annotater to access the validation portal. 
            Register for an account or login if you already have one.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Link href="/login" style={{
            display: 'block',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: '#fff',
            padding: '14px 20px',
            borderRadius: 6,
            textDecoration: 'none',
            textAlign: 'center',
            fontSize: '1rem',
            fontWeight: 700,
            transition: 'transform 0.2s, box-shadow 0.2s'
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px)'
            e.currentTarget.style.boxShadow = '0 4px 20px rgba(102, 126, 234, 0.4)'
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.transform = 'translateY(0)'
            e.currentTarget.style.boxShadow = 'none'
          }}>
            Login
          </Link>

          <Link href="/register" style={{
            display: 'block',
            background: '#fff',
            color: '#667eea',
            border: '2px solid #667eea',
            padding: '14px 20px',
            borderRadius: 6,
            textDecoration: 'none',
            textAlign: 'center',
            fontSize: '1rem',
            fontWeight: 700,
            transition: 'transform 0.2s, box-shadow 0.2s'
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.background = '#f8f9fa'
            e.currentTarget.style.transform = 'translateY(-2px)'
            e.currentTarget.style.boxShadow = '0 4px 20px rgba(102, 126, 234, 0.2)'
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.background = '#fff'
            e.currentTarget.style.transform = 'translateY(0)'
            e.currentTarget.style.boxShadow = 'none'
          }}>
            Register New Account
          </Link>
        </div>

        <div style={{
          marginTop: 25,
          padding: 15,
          background: '#e3f2fd',
          borderRadius: 6,
          borderLeft: '4px solid #2196f3',
          fontSize: '0.85rem',
          color: '#666'
        }}>
          <p style={{ margin: '0 0 8px 0', fontWeight: 600, color: '#1976d2' }}>Access Required</p>
          <p style={{ margin: 0 }}>
            The validation portal requires authentication. All validations will be 
            tracked and linked to your account.
          </p>
        </div>
      </div>
    </main>
  );
}



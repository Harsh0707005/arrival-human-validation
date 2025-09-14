import Link from 'next/link';

export default function Home() {
  return (
    <main style={{ padding: 24 }}>
      <div style={{ background: '#fff', padding: 24, borderRadius: 8, boxShadow: '0 2px 10px rgba(0,0,0,0.1)' }}>
        <h2 style={{ marginTop: 0 }}>Human Validation Portal</h2>
        <p>Start validating products from the database.</p>
        <Link href="/validate" style={{
          display: 'inline-block',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: '#fff',
          padding: '10px 16px',
          borderRadius: 6,
          textDecoration: 'none'
        }}>Go to Validate</Link>
      </div>
    </main>
  );
}



'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface Brand {
  id: number
  name: string
  productCount: number
}

interface Category {
  id: number
  name: string
  productCount: number
}

interface Product {
  id: number
  name: string
  description: string
  url: string
  price: number
  sku_id: string
  images: string[]
  status: string
  lastInaccuracy: string[]
  validatedBy: number | null
  createdAt: string
  updatedAt: string
  brand: { id: number; name: string }
  category: { id: number; name: string }
  country: { id: number; name: string; code: string; currency: string; currencySymbol: string }
}

interface CurrentUser {
  id: number
  name: string
  email: string
}

type ViewMode = 'overview' | 'products'
type FilterType = 'brand' | 'category' | null

const ALL_COLUMNS = [
  'id',
  'name',
  'description',
  'url',
  'price',
  'sku_id',
  'images',
  'status',
  'lastInaccuracy',
  'validatedBy',
  'createdAt',
  'updatedAt',
  'brand',
  'category',
  'country'
]

export default function OverviewPage() {
  const router = useRouter()
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null)
  const [brands, setBrands] = useState<Brand[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState<ViewMode>('overview')
  const [filterType, setFilterType] = useState<FilterType>(null)
  const [filterId, setFilterId] = useState<number | null>(null)
  const [filterName, setFilterName] = useState<string>('')
  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(new Set(ALL_COLUMNS))
  const [showColumnSelector, setShowColumnSelector] = useState(false)

  useEffect(() => {
    loadCurrentUser()
    loadBrands()
    loadCategories()
    
    // Load column preferences from localStorage
    const savedColumns = localStorage.getItem('overviewColumnPreferences')
    if (savedColumns) {
      try {
        const parsed = JSON.parse(savedColumns)
        setVisibleColumns(new Set(parsed))
      } catch (e) {
        console.error('Failed to parse saved columns:', e)
      }
    }
  }, [])

  // Save column preferences to localStorage
  useEffect(() => {
    if (visibleColumns.size > 0) {
      localStorage.setItem('overviewColumnPreferences', JSON.stringify(Array.from(visibleColumns)))
    }
  }, [visibleColumns])

  const loadCurrentUser = async () => {
    try {
      const response = await fetch('/api/me')
      const result = await response.json()

      if (result.success) {
        setCurrentUser(result.user)
      } else {
        router.push('/login')
      }
    } catch (err) {
      router.push('/login')
    }
  }

  const loadBrands = async () => {
    try {
      const response = await fetch('/api/overview/brands')
      const result = await response.json()
      if (result.success) {
        setBrands(result.brands)
      }
    } catch (err) {
      console.error('Failed to load brands:', err)
    } finally {
      setLoading(false)
    }
  }

  const loadCategories = async () => {
    try {
      const response = await fetch('/api/overview/categories')
      const result = await response.json()
      if (result.success) {
        setCategories(result.categories)
      }
    } catch (err) {
      console.error('Failed to load categories:', err)
    }
  }

  const loadProducts = async (type: FilterType, id: number, name: string) => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (type === 'brand') {
        params.append('brandId', id.toString())
      } else if (type === 'category') {
        params.append('categoryId', id.toString())
      }

      const response = await fetch(`/api/overview/products?${params.toString()}`)
      const result = await response.json()
      
      if (result.success) {
        setProducts(result.products)
        setViewMode('products')
        setFilterType(type)
        setFilterId(id)
        setFilterName(name)
      }
    } catch (err) {
      console.error('Failed to load products:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleBackToOverview = () => {
    setViewMode('overview')
    setFilterType(null)
    setFilterId(null)
    setFilterName('')
    setProducts([])
  }

  const toggleColumn = (column: string) => {
    setVisibleColumns(prev => {
      const newSet = new Set(prev)
      if (newSet.has(column)) {
        newSet.delete(column)
      } else {
        newSet.add(column)
      }
      return newSet
    })
  }

  const handleLogout = async () => {
    try {
      await fetch('/api/logout', { method: 'POST' })
      router.push('/login')
    } catch (err) {
      console.error('Logout error:', err)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const formatValue = (value: any, column: string): string => {
    if (value === null || value === undefined) return '-'
    
    if (column === 'images' && Array.isArray(value)) {
      return value.length > 0 ? `${value.length} image(s)` : 'No images'
    }
    
    if (column === 'lastInaccuracy' && Array.isArray(value)) {
      return value.length > 0 ? value.join(', ') : 'None'
    }
    
    if (column === 'createdAt' || column === 'updatedAt') {
      return formatDate(value)
    }
    
    if (typeof value === 'object') {
      if (column === 'brand') return value.name
      if (column === 'category') return value.name
      if (column === 'country') return `${value.name} (${value.code})`
    }
    
    return String(value)
  }

  if (loading && viewMode === 'overview') {
    return (
      <main style={{ padding: 24 }}>
        <div style={{
          background: '#fff',
          padding: 40,
          borderRadius: 12,
          textAlign: 'center',
          boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
          maxWidth: 600,
          margin: '0 auto'
        }}>
          <div style={{
            width: 60,
            height: 60,
            border: '4px solid #f3f3f3',
            borderTop: '4px solid #667eea',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 20px'
          }} />
          <h2 style={{ margin: '0 0 10px 0', color: '#333', fontSize: '1.5rem', fontWeight: 600 }}>
            Loading Overview
          </h2>
        </div>
        <style jsx>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </main>
    )
  }

  return (
    <main style={{ padding: 24 }}>
      {/* User info header */}
      {currentUser && (
        <div style={{
          background: '#fff',
          padding: 15,
          borderRadius: 8,
          boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
          marginBottom: 20,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <p style={{ margin: 0, fontSize: '0.9rem', color: '#666' }}>Logged in as</p>
            <p style={{ margin: '4px 0 0 0', fontSize: '1.1rem', fontWeight: 600, color: '#333' }}>
              {currentUser.name}
            </p>
            <p style={{ margin: '2px 0 0 0', fontSize: '0.85rem', color: '#888' }}>
              {currentUser.email}
            </p>
          </div>
          <button
            onClick={handleLogout}
            style={{
              background: 'linear-gradient(135deg, #dc3545 0%, #c82333 100%)',
              color: '#fff',
              border: 'none',
              padding: '10px 20px',
              borderRadius: 6,
              cursor: 'pointer',
              fontSize: '0.95rem',
              fontWeight: 600,
              transition: 'transform 0.2s, box-shadow 0.2s'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)'
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(220, 53, 69, 0.3)'
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.transform = 'translateY(0)'
              e.currentTarget.style.boxShadow = 'none'
            }}
          >
            Logout
          </button>
        </div>
      )}

      {viewMode === 'overview' ? (
        <div>
          <h1 style={{ marginBottom: 24, color: '#333', fontSize: '2rem', fontWeight: 700 }}>
            Data Overview
          </h1>

          {/* Brands Section */}
          <div style={{
            background: '#fff',
            padding: 20,
            borderRadius: 8,
            boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
            marginBottom: 20
          }}>
            <h2 style={{ marginTop: 0, marginBottom: 16, color: '#333', fontSize: '1.5rem', fontWeight: 600 }}>
              Brands ({brands.length})
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 12 }}>
              {brands.map(brand => (
                <div
                  key={brand.id}
                  onClick={() => loadProducts('brand', brand.id, brand.name)}
                  style={{
                    padding: 16,
                    border: '2px solid #e0e0e0',
                    borderRadius: 8,
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    backgroundColor: '#f9f9f9'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = '#667eea'
                    e.currentTarget.style.backgroundColor = '#f0f4ff'
                    e.currentTarget.style.transform = 'translateY(-2px)'
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.2)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = '#e0e0e0'
                    e.currentTarget.style.backgroundColor = '#f9f9f9'
                    e.currentTarget.style.transform = 'translateY(0)'
                    e.currentTarget.style.boxShadow = 'none'
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: '1.1rem', color: '#333', marginBottom: 8 }}>
                    {brand.name}
                  </div>
                  <div style={{ fontSize: '0.9rem', color: '#666' }}>
                    {brand.productCount} product{brand.productCount !== 1 ? 's' : ''}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Categories Section */}
          <div style={{
            background: '#fff',
            padding: 20,
            borderRadius: 8,
            boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
            marginBottom: 20
          }}>
            <h2 style={{ marginTop: 0, marginBottom: 16, color: '#333', fontSize: '1.5rem', fontWeight: 600 }}>
              Categories ({categories.length})
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 12 }}>
              {categories.map(category => (
                <div
                  key={category.id}
                  onClick={() => loadProducts('category', category.id, category.name)}
                  style={{
                    padding: 16,
                    border: '2px solid #e0e0e0',
                    borderRadius: 8,
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    backgroundColor: '#f9f9f9'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = '#667eea'
                    e.currentTarget.style.backgroundColor = '#f0f4ff'
                    e.currentTarget.style.transform = 'translateY(-2px)'
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.2)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = '#e0e0e0'
                    e.currentTarget.style.backgroundColor = '#f9f9f9'
                    e.currentTarget.style.transform = 'translateY(0)'
                    e.currentTarget.style.boxShadow = 'none'
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: '1.1rem', color: '#333', marginBottom: 8 }}>
                    {category.name}
                  </div>
                  <div style={{ fontSize: '0.9rem', color: '#666' }}>
                    {category.productCount} product{category.productCount !== 1 ? 's' : ''}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div>
          {/* Products View */}
          <div style={{
            background: '#fff',
            padding: 20,
            borderRadius: 8,
            boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
            marginBottom: 20
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div>
                <button
                  onClick={handleBackToOverview}
                  style={{
                    background: 'linear-gradient(135deg, #6c757d 0%, #5a6268 100%)',
                    color: '#fff',
                    border: 'none',
                    padding: '8px 16px',
                    borderRadius: 6,
                    cursor: 'pointer',
                    fontSize: '0.95rem',
                    fontWeight: 600,
                    marginBottom: 12
                  }}
                >
                  ← Back to Overview
                </button>
                <h2 style={{ margin: 0, color: '#333', fontSize: '1.5rem', fontWeight: 600 }}>
                  {filterType === 'brand' ? 'Brand' : 'Category'}: {filterName}
                </h2>
                <p style={{ margin: '8px 0 0 0', color: '#666', fontSize: '0.95rem' }}>
                  {products.length} product{products.length !== 1 ? 's' : ''}
                </p>
              </div>
              <button
                onClick={() => setShowColumnSelector(!showColumnSelector)}
                style={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: '#fff',
                  border: 'none',
                  padding: '10px 20px',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: '0.95rem',
                  fontWeight: 600
                }}
              >
                {showColumnSelector ? 'Hide' : 'Show'} Columns
              </button>
            </div>

            {/* Column Selector */}
            {showColumnSelector && (
              <div style={{
                background: '#f8f9fa',
                padding: 16,
                borderRadius: 8,
                marginBottom: 20,
                border: '1px solid #e0e0e0'
              }}>
                <h3 style={{ marginTop: 0, marginBottom: 12, fontSize: '1rem', fontWeight: 600 }}>
                  Select Columns to Display
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 8 }}>
                  {ALL_COLUMNS.map(column => (
                    <label
                      key={column}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        padding: '8px 12px',
                        border: '2px solid #ddd',
                        borderRadius: 6,
                        cursor: 'pointer',
                        backgroundColor: visibleColumns.has(column) ? '#e3f2fd' : '#fff',
                        transition: 'all 0.2s'
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={visibleColumns.has(column)}
                        onChange={() => toggleColumn(column)}
                        style={{ marginRight: 8, transform: 'scale(1.2)' }}
                      />
                      <span style={{ fontSize: '0.9rem', textTransform: 'capitalize' }}>
                        {column.replace(/([A-Z])/g, ' $1').trim()}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Products Table */}
            {loading ? (
              <div style={{ textAlign: 'center', padding: 40 }}>
                <div style={{
                  width: 40,
                  height: 40,
                  border: '3px solid #f3f3f3',
                  borderTop: '3px solid #667eea',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite',
                  margin: '0 auto'
                }} />
                <p style={{ marginTop: 16, color: '#666' }}>Loading products...</p>
              </div>
            ) : products.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 40, color: '#666' }}>
                No products found
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '0.9rem'
                }}>
                  <thead>
                    <tr style={{ background: '#f8f9fa', borderBottom: '2px solid #dee2e6' }}>
                      {ALL_COLUMNS.filter(col => visibleColumns.has(col)).map(column => (
                        <th
                          key={column}
                          style={{
                            padding: '12px 8px',
                            textAlign: 'left',
                            fontWeight: 600,
                            color: '#333',
                            textTransform: 'capitalize',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {column.replace(/([A-Z])/g, ' $1').trim()}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((product, idx) => (
                      <tr
                        key={product.id}
                        style={{
                          borderBottom: '1px solid #e0e0e0',
                          backgroundColor: idx % 2 === 0 ? '#fff' : '#f9f9f9'
                        }}
                      >
                        {ALL_COLUMNS.filter(col => visibleColumns.has(col)).map(column => (
                          <td
                            key={column}
                            style={{
                              padding: '12px 8px',
                              maxWidth: column === 'description' ? '300px' : '200px',
                              wordWrap: 'break-word',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis'
                            }}
                            title={column === 'description' || column === 'url' ? formatValue((product as any)[column], column) : undefined}
                          >
                            {column === 'url' ? (
                              <a
                                href={(product as any)[column]}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ color: '#667eea', textDecoration: 'none' }}
                                onClick={(e) => e.stopPropagation()}
                              >
                                {formatValue((product as any)[column], column)}
                              </a>
                            ) : (
                              formatValue((product as any)[column], column)
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </main>
  )
}

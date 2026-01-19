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

interface Country {
  id: number
  name: string
  code: string
  currency: string
  currencySymbol: string
}

interface BrandCountry {
  id: number
  name: string
  code: string
  currency: string
  currencySymbol: string
  productCount: number
  activeCount: number
  inactiveCount: number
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
  const [countries, setCountries] = useState<Country[]>([])
  const [selectedBrandId, setSelectedBrandId] = useState<number | null>(null)
  const [selectedBrandName, setSelectedBrandName] = useState<string>('')
  const [brandCountries, setBrandCountries] = useState<BrandCountry[]>([])
  const [brandTotalProducts, setBrandTotalProducts] = useState<number>(0)
  const [selectedCountryId, setSelectedCountryId] = useState<string>('all')
  const [selectedProductCountryId, setSelectedProductCountryId] = useState<string>('all')
  const [loading, setLoading] = useState(true)
  const [loadingBrandData, setLoadingBrandData] = useState(false)
  const [viewMode, setViewMode] = useState<ViewMode>('overview')
  const [filterType, setFilterType] = useState<FilterType>(null)
  const [filterId, setFilterId] = useState<number | null>(null)
  const [filterName, setFilterName] = useState<string>('')
  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(new Set(ALL_COLUMNS))
  const [showColumnSelector, setShowColumnSelector] = useState(false)
  
  // Pagination state
  const [brandsPage, setBrandsPage] = useState(1)
  const [brandsPagination, setBrandsPagination] = useState({ total: 0, totalPages: 0, pageSize: 20 })
  const [categoriesPage, setCategoriesPage] = useState(1)
  const [categoriesPagination, setCategoriesPagination] = useState({ total: 0, totalPages: 0, pageSize: 20 })
  const [productsPage, setProductsPage] = useState(1)
  const [productsPagination, setProductsPagination] = useState({ total: 0, totalPages: 0, pageSize: 20 })

  useEffect(() => {
    // Try to load user if authenticated (optional, no redirect)
    loadCurrentUser()
    // Only load brands initially - nothing else
    loadBrands(1)
    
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

  // Reload brands when page changes
  useEffect(() => {
    if (viewMode === 'overview' && brandsPage > 0) {
      loadBrands(brandsPage)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brandsPage])


  // Reload categories when page changes
  useEffect(() => {
    if (viewMode === 'overview' && categoriesPage > 0) {
      loadCategories(categoriesPage)
    }
  }, [categoriesPage])

  // Reload products when page or country changes
  useEffect(() => {
    if (viewMode === 'products' && productsPage > 0 && filterId && filterType) {
      loadProducts(filterType, filterId, filterName, productsPage, selectedProductCountryId)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productsPage, selectedProductCountryId])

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
      }
      // No redirect - page is accessible without authentication
    } catch (err) {
      // Silently fail - page is accessible without authentication
      console.log('User not authenticated, continuing without user info')
    }
  }

  const loadBrands = async (page: number = 1) => {
    try {
      setLoading(true)
      const response = await fetch(`/api/overview/brands?page=${page}&pageSize=20`)
      const result = await response.json()
      if (result.success) {
        setBrands(result.brands)
        if (result.pagination) {
          setBrandsPagination(result.pagination)
        }
      }
    } catch (err) {
      console.error('Failed to load brands:', err)
    } finally {
      setLoading(false)
    }
  }

  const loadBrandCountries = async (brandId: number) => {
    try {
      setLoadingBrandData(true)
      // Only fetch countries when brand is selected
      const response = await fetch(`/api/overview/brands/${brandId}/countries`)
      const result = await response.json()
      if (result.success) {
        setBrandCountries(result.countries || [])
        setBrandTotalProducts(result.totalProducts || 0)
      }
    } catch (err) {
      console.error('Failed to load brand countries:', err)
      setBrandCountries([])
      setBrandTotalProducts(0)
    } finally {
      setLoadingBrandData(false)
    }
  }

  const handleBrandSelect = (brand: Brand) => {
    setSelectedBrandId(brand.id)
    setSelectedBrandName(brand.name)
    // Only fetch countries when brand is selected
    loadBrandCountries(brand.id)
  }

  const handleBrandDeselect = () => {
    setSelectedBrandId(null)
    setSelectedBrandName('')
    setBrandCountries([])
    setBrandTotalProducts(0)
  }

  const loadCategories = async (page: number = 1) => {
    try {
      const response = await fetch(`/api/overview/categories?page=${page}&pageSize=20`)
      const result = await response.json()
      if (result.success) {
        setCategories(result.categories)
        if (result.pagination) {
          setCategoriesPagination(result.pagination)
        }
      }
    } catch (err) {
      console.error('Failed to load categories:', err)
    }
  }

  const loadProducts = async (type: FilterType, id: number, name: string, page: number = 1, countryId: string = 'all') => {
    setLoading(true)
    // Reset to page 1 if this is a new filter (different ID or type)
    const isNewFilter = filterId !== id || filterType !== type
    const pageToUse = isNewFilter ? 1 : page
    
    try {
      const params = new URLSearchParams()
      if (type === 'brand') {
        params.append('brandId', id.toString())
      } else if (type === 'category') {
        params.append('categoryId', id.toString())
      }
      if (countryId && countryId !== 'all') {
        params.append('countryId', countryId)
      }
      params.append('page', pageToUse.toString())
      params.append('pageSize', '20')

      const response = await fetch(`/api/overview/products?${params.toString()}`)
      const result = await response.json()
      
      if (result.success) {
        setProducts(result.products)
        if (result.pagination) {
          setProductsPagination(result.pagination)
        }
        setViewMode('products')
        setFilterType(type)
        setFilterId(id)
        setFilterName(name)
        setProductsPage(pageToUse)
        setSelectedProductCountryId(countryId)
      }
    } catch (err) {
      console.error('Failed to load products:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleProductCountryChange = (countryId: string) => {
    setSelectedProductCountryId(countryId)
    setProductsPage(1) // Reset to page 1 when country changes
    if (filterId && filterType) {
      loadProducts(filterType, filterId, filterName, 1, countryId)
    }
  }

  const handleBackToOverview = () => {
    setViewMode('overview')
    setFilterType(null)
    setFilterId(null)
    setFilterName('')
    setProducts([])
    setProductsPage(1)
    setSelectedProductCountryId('all')
  }

  const PaginationControls = ({ 
    currentPage, 
    totalPages, 
    onPageChange 
  }: { 
    currentPage: number
    totalPages: number
    onPageChange: (page: number) => void 
  }) => {
    if (totalPages <= 1) return null

    const pages = []
    const maxVisible = 5
    let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2))
    let endPage = Math.min(totalPages, startPage + maxVisible - 1)

    if (endPage - startPage < maxVisible - 1) {
      startPage = Math.max(1, endPage - maxVisible + 1)
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i)
    }

    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        gap: 8, 
        marginTop: 20,
        flexWrap: 'wrap'
      }}>
        <button
          onClick={() => onPageChange(1)}
          disabled={currentPage === 1}
          style={{
            padding: '8px 12px',
            border: '1px solid #ddd',
            borderRadius: 4,
            background: currentPage === 1 ? '#f5f5f5' : '#fff',
            color: currentPage === 1 ? '#999' : '#333',
            cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
            fontSize: '0.9rem'
          }}
        >
          First
        </button>
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          style={{
            padding: '8px 12px',
            border: '1px solid #ddd',
            borderRadius: 4,
            background: currentPage === 1 ? '#f5f5f5' : '#fff',
            color: currentPage === 1 ? '#999' : '#333',
            cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
            fontSize: '0.9rem'
          }}
        >
          Previous
        </button>
        {pages.map(page => (
          <button
            key={page}
            onClick={() => onPageChange(page)}
            style={{
              padding: '8px 12px',
              border: '1px solid #ddd',
              borderRadius: 4,
              background: currentPage === page ? '#667eea' : '#fff',
              color: currentPage === page ? '#fff' : '#333',
              cursor: 'pointer',
              fontSize: '0.9rem',
              fontWeight: currentPage === page ? 600 : 400
            }}
          >
            {page}
          </button>
        ))}
        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          style={{
            padding: '8px 12px',
            border: '1px solid #ddd',
            borderRadius: 4,
            background: currentPage === totalPages ? '#f5f5f5' : '#fff',
            color: currentPage === totalPages ? '#999' : '#333',
            cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
            fontSize: '0.9rem'
          }}
        >
          Next
        </button>
        <button
          onClick={() => onPageChange(totalPages)}
          disabled={currentPage === totalPages}
          style={{
            padding: '8px 12px',
            border: '1px solid #ddd',
            borderRadius: 4,
            background: currentPage === totalPages ? '#f5f5f5' : '#fff',
            color: currentPage === totalPages ? '#999' : '#333',
            cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
            fontSize: '0.9rem'
          }}
        >
          Last
        </button>
        <span style={{ marginLeft: 12, color: '#666', fontSize: '0.9rem' }}>
          Page {currentPage} of {totalPages}
        </span>
      </div>
    )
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

          {/* Brands List with Pagination */}
          <div style={{
            background: '#fff',
            padding: 20,
            borderRadius: 8,
            boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
            marginBottom: 20
          }}>
            <h2 style={{ marginTop: 0, marginBottom: 16, color: '#333', fontSize: '1.5rem', fontWeight: 600 }}>
              Brands {selectedBrandId && `(${brandsPagination.total})`}
            </h2>
            
            {selectedBrandId && (
              <div style={{ marginBottom: 16, padding: 12, background: '#f8f9fa', borderRadius: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span style={{ fontSize: '0.9rem', color: '#666' }}>Selected: </span>
                    <strong style={{ fontSize: '1rem', color: '#333' }}>{selectedBrandName}</strong>
                  </div>
                  <button
                    onClick={handleBrandDeselect}
                    style={{
                      background: '#fff',
                      color: '#666',
                      border: '1px solid #ddd',
                      padding: '6px 12px',
                      borderRadius: 4,
                      cursor: 'pointer',
                      fontSize: '0.85rem'
                    }}
                  >
                    Clear Selection
                  </button>
                </div>
              </div>
            )}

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
                <p style={{ marginTop: 16, color: '#666' }}>Loading brands...</p>
              </div>
            ) : brands.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 40, color: '#666' }}>
                No brands found
              </div>
            ) : (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 12 }}>
                  {brands.map(brand => (
                    <div
                      key={brand.id}
                      onClick={() => handleBrandSelect(brand)}
                      style={{
                        padding: 16,
                        border: selectedBrandId === brand.id ? '2px solid #667eea' : '2px solid #e0e0e0',
                        borderRadius: 8,
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        backgroundColor: selectedBrandId === brand.id ? '#f0f4ff' : '#f9f9f9'
                      }}
                      onMouseEnter={(e) => {
                        if (selectedBrandId !== brand.id) {
                          e.currentTarget.style.borderColor = '#667eea'
                          e.currentTarget.style.backgroundColor = '#f0f4ff'
                          e.currentTarget.style.transform = 'translateY(-2px)'
                          e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.2)'
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (selectedBrandId !== brand.id) {
                          e.currentTarget.style.borderColor = '#e0e0e0'
                          e.currentTarget.style.backgroundColor = '#f9f9f9'
                          e.currentTarget.style.transform = 'translateY(0)'
                          e.currentTarget.style.boxShadow = 'none'
                        }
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
                <PaginationControls
                  currentPage={brandsPage}
                  totalPages={brandsPagination.totalPages}
                  onPageChange={setBrandsPage}
                />
              </>
            )}
          </div>

          {/* Brand Countries Table */}
          {selectedBrandId !== null && (
            <div style={{
              background: '#fff',
              padding: 20,
              borderRadius: 8,
              boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
              marginBottom: 20
            }}>
              <h2 style={{ marginTop: 0, marginBottom: 8, color: '#333', fontSize: '1.5rem', fontWeight: 600 }}>
                {selectedBrandName}
              </h2>
              <p style={{ margin: '0 0 20px 0', color: '#666', fontSize: '0.95rem' }}>
                Total Products: <strong>{brandTotalProducts}</strong>
              </p>

              {loadingBrandData ? (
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
                  <p style={{ marginTop: 16, color: '#666' }}>Loading countries...</p>
                </div>
              ) : brandCountries.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 40, color: '#666' }}>
                  No countries found for this brand
                </div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    fontSize: '0.95rem'
                  }}>
                    <thead>
                      <tr style={{ background: '#f8f9fa', borderBottom: '2px solid #dee2e6' }}>
                        <th style={{
                          padding: '12px 16px',
                          textAlign: 'left',
                          fontWeight: 600,
                          color: '#333',
                          borderBottom: '2px solid #dee2e6'
                        }}>
                          Country
                        </th>
                        <th style={{
                          padding: '12px 16px',
                          textAlign: 'left',
                          fontWeight: 600,
                          color: '#333',
                          borderBottom: '2px solid #dee2e6'
                        }}>
                          Code
                        </th>
                        <th style={{
                          padding: '12px 16px',
                          textAlign: 'left',
                          fontWeight: 600,
                          color: '#333',
                          borderBottom: '2px solid #dee2e6'
                        }}>
                          Total Products
                        </th>
                        <th style={{
                          padding: '12px 16px',
                          textAlign: 'left',
                          fontWeight: 600,
                          color: '#333',
                          borderBottom: '2px solid #dee2e6'
                        }}>
                          Active
                        </th>
                        <th style={{
                          padding: '12px 16px',
                          textAlign: 'left',
                          fontWeight: 600,
                          color: '#333',
                          borderBottom: '2px solid #dee2e6'
                        }}>
                          Inactive
                        </th>
                        <th style={{
                          padding: '12px 16px',
                          textAlign: 'center',
                          fontWeight: 600,
                          color: '#333',
                          borderBottom: '2px solid #dee2e6'
                        }}>
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {brandCountries.map((country, idx) => (
                        <tr
                          key={country.id}
                          style={{
                            borderBottom: '1px solid #e0e0e0',
                            backgroundColor: idx % 2 === 0 ? '#fff' : '#f9f9f9'
                          }}
                        >
                          <td style={{ padding: '12px 16px' }}>
                            {country.name}
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            {country.code}
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            {country.productCount}
                          </td>
                          <td style={{ padding: '12px 16px', color: '#28a745', fontWeight: 500 }}>
                            {country.activeCount || 0}
                          </td>
                          <td style={{ padding: '12px 16px', color: '#dc3545', fontWeight: 500 }}>
                            {country.inactiveCount || 0}
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                            <button
                              onClick={() => loadProducts('brand', selectedBrandId, selectedBrandName, 1, country.id.toString())}
                              style={{
                                background: '#fff',
                                color: '#333',
                                border: '1px solid #ddd',
                                padding: '8px 16px',
                                borderRadius: 4,
                                cursor: 'pointer',
                                fontSize: '0.9rem',
                                fontWeight: 500,
                                transition: 'all 0.2s'
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.backgroundColor = '#f8f9fa'
                                e.currentTarget.style.borderColor = '#667eea'
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.backgroundColor = '#fff'
                                e.currentTarget.style.borderColor = '#ddd'
                              }}
                            >
                              See Products
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Categories Section */}
          <div style={{
            background: '#fff',
            padding: 20,
            borderRadius: 8,
            boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
            marginBottom: 20
          }}>
            <h2 style={{ marginTop: 0, marginBottom: 16, color: '#333', fontSize: '1.5rem', fontWeight: 600 }}>
              Categories ({categoriesPagination.total})
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 12 }}>
              {categories.map(category => (
                <div
                  key={category.id}
                  onClick={() => loadProducts('category', category.id, category.name, 1, selectedCountryId)}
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
            <PaginationControls
              currentPage={categoriesPage}
              totalPages={categoriesPagination.totalPages}
              onPageChange={setCategoriesPage}
            />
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
            <div style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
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
                    {productsPagination.total} product{productsPagination.total !== 1 ? 's' : ''}
                  </p>
                </div>
                <button
                  onClick={() => setShowColumnSelector(!showColumnSelector)}
                  style={{
                    background: '#007bff',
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
              
              {/* Country Filter for Products */}
              <div style={{
                background: '#f8f9fa',
                padding: 16,
                borderRadius: 8,
                border: '1px solid #e0e0e0'
              }}>
                <label style={{ 
                  display: 'block', 
                  marginBottom: 8, 
                  fontSize: '0.95rem', 
                  fontWeight: 600, 
                  color: '#333' 
                }}>
                  Filter by Country:
                </label>
                <select
                  value={selectedProductCountryId}
                  onChange={(e) => handleProductCountryChange(e.target.value)}
                  style={{
                    width: '100%',
                    maxWidth: 400,
                    padding: '10px 12px',
                    fontSize: '0.95rem',
                    border: '2px solid #e0e0e0',
                    borderRadius: 6,
                    backgroundColor: '#fff',
                    cursor: 'pointer',
                    outline: 'none',
                    transition: 'border-color 0.2s'
                  }}
                  onFocus={(e) => e.currentTarget.style.borderColor = '#667eea'}
                  onBlur={(e) => e.currentTarget.style.borderColor = '#e0e0e0'}
                >
                  <option value="all">All Countries</option>
                  {countries.map(country => (
                    <option key={country.id} value={country.id.toString()}>
                      {country.name} ({country.code})
                    </option>
                  ))}
                </select>
              </div>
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
            <PaginationControls
              currentPage={productsPage}
              totalPages={productsPagination.totalPages}
              onPageChange={setProductsPage}
            />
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

'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'

interface Country {
    id: number
    name: string
    code: string
    currency: string
    currencySymbol: string
}

interface Brand {
    id: number
    name: string
}

interface Category {
    id: number
    name: string
}

interface Product {
    id: number
    name: string
    description: string
    price: number
    url: string
    brand: { id: number; name: string }
    category: { id: number; name: string }
    country: { id: number; name: string; code: string; currency: string; currencySymbol: string }
}

interface CurrentUser {
    id: number
    name: string
    email: string
}

interface ValidationData {
    success: boolean
    product: Product
    countries: Country[]
    brands: Brand[]
    categories: Category[]
    processedHTML: string
    error?: string
    message?: string
}

export default function ValidatePage() {
    console.log('🔄 ValidatePage component rendering')

    const router = useRouter()
    const hasLoaded = useRef(false)
    const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null)
    const [data, setData] = useState<ValidationData | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [brandInput, setBrandInput] = useState('')
    const [showBrandDropdown, setShowBrandDropdown] = useState(false)
    const [filteredBrands, setFilteredBrands] = useState<Brand[]>([])
    const [categoryInput, setCategoryInput] = useState('')
    const [showCategoryDropdown, setShowCategoryDropdown] = useState(false)
    const [filteredCategories, setFilteredCategories] = useState<Category[]>([])
    const [formData, setFormData] = useState({
        name: '',
        price: '',
        category: '',
        description: '',
        country: ''
    })
    const [selectedCurrency, setSelectedCurrency] = useState('')
    const [selectedInaccuracies, setSelectedInaccuracies] = useState<string[]>([])
    const [selectedBrandId, setSelectedBrandId] = useState<string>('any')

    const loadCurrentUser = async () => {
        try {
            const response = await fetch('/api/me')
            const result = await response.json()

            if (result.success) {
                setCurrentUser(result.user)
            } else {
                // Not authenticated, redirect to login
                router.push('/login')
            }
        } catch (err) {
            // Error checking auth, redirect to login
            router.push('/login')
        }
    }

    const handleLogout = async () => {
        try {
            await fetch('/api/logout', { method: 'POST' })
            router.push('/login')
        } catch (err) {
            console.error('Logout error:', err)
        }
    }

    const loadProduct = async (brandIdOverride?: string) => {
        try {
            console.log('🔄 Loading product...')
            setLoading(true)
            setError(null)

            // Use override if provided, otherwise use state
            const brandIdToUse = brandIdOverride !== undefined ? brandIdOverride : selectedBrandId
            // Build URL with brand filter
            const brandParam = brandIdToUse && brandIdToUse !== 'any' ? `?brandId=${brandIdToUse}` : ''
            const response = await fetch(`/api/validate-product${brandParam}`)
            const result = await response.json()

            if (result.success) {
                console.log('✅ Product loaded:', result.product.name, 'Brand:', result.product.brand.name)
                setData(result)
                setBrandInput(result.product.brand.name)
                setFilteredBrands(result.brands)
                setCategoryInput(result.product.category.name)
                setFilteredCategories(result.categories)
                setFormData({
                    name: result.product.name,
                    price: result.product.price.toString(),
                    category: result.product.category.name,
                    description: result.product.description,
                    country: result.product.country.id.toString()
                })
                setSelectedCurrency(result.product.country.currency)
                setSelectedInaccuracies([])
            } else {
                setError(result.message || 'Failed to load product')
            }
        } catch (err: any) {
            setError('Error loading product: ' + err.message)
        } finally {
            setLoading(false)
        }
    }

    const filterBrands = (input: string) => {
        if (!data) return
        const filtered = data.brands.filter(brand =>
            brand.name.toLowerCase().includes(input.toLowerCase())
        )
        setFilteredBrands(filtered)
    }

    const hasExactMatch = (input: string) => {
        if (!data) return false
        return data.brands.some(brand => 
            brand.name.toLowerCase() === input.toLowerCase()
        )
    }

    const filterCategories = (input: string) => {
        if (!data) return
        const filtered = data.categories.filter(category =>
            category.name.toLowerCase().includes(input.toLowerCase())
        )
        setFilteredCategories(filtered)
    }

    const hasExactCategoryMatch = (input: string) => {
        if (!data) return false
        return data.categories.some(category => 
            category.name.toLowerCase() === input.toLowerCase()
        )
    }

    const handleBrandInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value
        setBrandInput(value)
        filterBrands(value)
        setShowBrandDropdown(true)
    }

    const selectBrand = (brand: Brand) => {
        setBrandInput(brand.name)
        setShowBrandDropdown(false)
    }

    const handleCategoryInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value
        setCategoryInput(value)
        filterCategories(value)
        setShowCategoryDropdown(true)
    }

    const selectCategory = (category: Category) => {
        setCategoryInput(category.name)
        setFormData(prev => ({
            ...prev,
            category: category.name
        }))
        setShowCategoryDropdown(false)
    }

    const handleInaccuracyChange = (inaccuracyType: string, checked: boolean) => {
        if (checked) {
            setSelectedInaccuracies(prev => [...prev, inaccuracyType])
        } else {
            setSelectedInaccuracies(prev => prev.filter(type => type !== inaccuracyType))
        }
    }

    const handleInputChange = (field: string, value: string) => {
        setFormData(prev => ({
            ...prev,
            [field]: value
        }))
        // Also update categoryInput when category field changes
        if (field === 'category') {
            setCategoryInput(value)
        }
    }

    // Save selected brand to localStorage when it changes
    useEffect(() => {
        if (selectedBrandId) {
            localStorage.setItem('selectedBrandId', selectedBrandId)
        }
    }, [selectedBrandId])

    useEffect(() => {
        console.log('🚀 useEffect triggered - loading product')
        if (!hasLoaded.current) {
            hasLoaded.current = true
            loadCurrentUser()
            // Load brand from localStorage before loading product
            const savedBrandId = localStorage.getItem('selectedBrandId') || 'any'
            setSelectedBrandId(savedBrandId)
            // Load product with the saved brandId
            loadProduct(savedBrandId)
        }
    }, [])

    // Reload product when brand selection changes (but not on initial load)
    const isInitialLoad = useRef(true)
    useEffect(() => {
        if (hasLoaded.current && data && selectedBrandId && !isInitialLoad.current) {
            loadProduct()
        }
        if (hasLoaded.current) {
            isInitialLoad.current = false
        }
    }, [selectedBrandId])

    // Update currency when country changes
    useEffect(() => {
        if (data && formData.country) {
            const selectedCountry = data.countries.find(country => country.id.toString() === formData.country)
            if (selectedCountry) {
                setSelectedCurrency(selectedCountry.currency)
            }
        }
    }, [formData.country, data])

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        if (!data) return

        const formData = new FormData(e.currentTarget)
        const submissionData = Object.fromEntries(formData.entries())
        
        // Add inaccuracy types to submission data
        submissionData.inaccuracyTypes = JSON.stringify(selectedInaccuracies)

        try {
            const response = await fetch('/api/submit-validation', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(submissionData)
            })

            const result = await response.json()

            if (result.success) {
                alert(`Product updated successfully!\n\nUpdated: ${result.updatedProduct.name}\nBrand: ${result.updatedProduct.brand}\nCategory: ${result.updatedProduct.category}\nCountry: ${result.updatedProduct.country}`)
                setSelectedInaccuracies([]) // Reset checkboxes after successful submission
                loadProduct() // Load new product
            } else {
                alert('Error: ' + result.message)
            }
        } catch (err: any) {
            alert('Error submitting: ' + err.message)
        }
    }

    const handleProductAbsent = async () => {
        if (!data) return

        try {
            const response = await fetch('/api/submit-validation', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    productId: data.product.id,
                    name: data.product.name,
                    description: data.product.description,
                    price: data.product.price,
                    brand: data.product.brand.name,
                    category: data.product.category.name,
                    country: data.product.country.id,
                    currency: data.product.country.currency,
                    countryId: data.product.country.id,
                    originalUrl: data.product.url,
                    inaccuracyTypes: JSON.stringify(['product_absent']),
                    productAbsent: true
                })
            })

            const result = await response.json()

            if (result.success) {
                alert('Product marked as absent and set to inactive!')
                loadProduct() // Load new product
            } else {
                alert('Error: ' + result.message)
            }
        } catch (err: any) {
            alert('Error marking product absent: ' + err.message)
        }
    }

    if (loading) {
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
                    <h2 style={{
                        margin: '0 0 10px 0',
                        color: '#333',
                        fontSize: '1.5rem',
                        fontWeight: 600
                    }}>
                        Loading Product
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

    if (error || !data) {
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
                        fontSize: '4rem',
                        marginBottom: 20,
                        color: '#dc3545'
                    }}>
                        ⚠️
                    </div>
                    <h2 style={{
                        margin: '0 0 15px 0',
                        color: '#dc3545',
                        fontSize: '1.5rem',
                        fontWeight: 600
                    }}>
                        Failed to Load Product
                    </h2>
                    <p style={{
                        margin: '0 0 20px 0',
                        color: '#666',
                        fontSize: '1rem',
                        lineHeight: 1.5
                    }}>
                        {error || 'Something went wrong while loading the product.'}
                    </p>
                    <button
                        onClick={loadProduct}
                        style={{
                            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                            color: '#fff',
                            border: 'none',
                            padding: '12px 24px',
                            borderRadius: 6,
                            cursor: 'pointer',
                            fontSize: '1rem',
                            fontWeight: 600,
                            transition: 'transform 0.2s, box-shadow 0.2s'
                        }}
                        onMouseOver={(e) => {
                            e.currentTarget.style.transform = 'translateY(-2px)'
                            e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.3)'
                        }}
                        onMouseOut={(e) => {
                            e.currentTarget.style.transform = 'translateY(0)'
                            e.currentTarget.style.boxShadow = 'none'
                        }}
                    >
                        🔄 Try Again
                    </button>
                </div>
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

            {/* Brand Filter Dropdown */}
            {data && (
                <div style={{
                    background: '#fff',
                    padding: 20,
                    borderRadius: 8,
                    boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
                    marginBottom: 20,
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center'
                }}>
                    <div style={{ width: '100%', maxWidth: 300 }}>
                        <label htmlFor="brandFilter" style={{ 
                            display: 'block', 
                            marginBottom: 8, 
                            fontWeight: 600,
                            fontSize: '1rem',
                            color: '#333'
                        }}>
                            Filter by Brand
                        </label>
                        <select
                            id="brandFilter"
                            value={selectedBrandId}
                            onChange={(e) => setSelectedBrandId(e.target.value)}
                            style={{
                                width: '100%',
                                padding: '12px 16px',
                                border: '2px solid #ddd',
                                borderRadius: 6,
                                fontSize: '1rem',
                                backgroundColor: '#fff',
                                cursor: 'pointer',
                                transition: 'border-color 0.2s',
                                appearance: 'none',
                                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23333' d='M6 9L1 4h10z'/%3E%3C/svg%3E")`,
                                backgroundRepeat: 'no-repeat',
                                backgroundPosition: 'right 12px center',
                                paddingRight: '40px'
                            }}
                            onFocus={(e) => {
                                e.currentTarget.style.borderColor = '#667eea'
                                e.currentTarget.style.outline = 'none'
                            }}
                            onBlur={(e) => {
                                e.currentTarget.style.borderColor = '#ddd'
                            }}
                        >
                            <option value="any">Any</option>
                            {data.brands.map((brand) => (
                                <option key={brand.id} value={brand.id.toString()}>
                                    {brand.name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            )}

            <div style={{ background: '#fff', padding: 20, borderRadius: 8, boxShadow: '0 2px 10px rgba(0,0,0,0.1)' }}>
                <div style={{ background: '#e3f2fd', padding: 15, borderRadius: 6, borderLeft: '4px solid #2196f3', marginBottom: 15 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                        <h3 style={{ marginTop: 0 }}>Product Information from Database</h3>
                        {/* <button
                            onClick={loadProduct}
                            disabled={loading}
                            style={{
                                background: loading
                                    ? 'linear-gradient(135deg, #6c757d 0%, #868e96 100%)'
                                    : 'linear-gradient(135deg, #28a745 0%, #20c997 100%)',
                                color: '#fff',
                                border: 'none',
                                padding: '8px 16px',
                                borderRadius: 6,
                                fontSize: 14,
                                fontWeight: 600,
                                cursor: loading ? 'not-allowed' : 'pointer',
                                opacity: loading ? 0.7 : 1,
                                transition: 'all 0.3s ease',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                minWidth: '140px',
                                justifyContent: 'center'
                            }}
                        >
                            {loading ? (
                                <>
                                    <div style={{
                                        width: 16,
                                        height: 16,
                                        border: '2px solid transparent',
                                        borderTop: '2px solid #fff',
                                        borderRadius: '50%',
                                        animation: 'spin 1s linear infinite'
                                    }} />
                                    Loading...
                                </>
                            ) : (
                                <>
                                    🎲 Get New Product
                                </>
                            )}
                        </button> */}
                    </div>
                     <p><strong>Name:</strong> {data.product.name}</p>
                     <p><strong>Brand:</strong> {data.product.brand.name}</p>
                     <p><strong>Category:</strong> {data.product.category.name}</p>
                     <p><strong>Price:</strong> {data.product.price} {data.product.country.currencySymbol}</p>
                     <p><strong>Country:</strong> {data.product.country.name} ({data.product.country.code}) - {data.product.country.currency}</p>
                     <p><strong>URL:</strong> <a href={data.product.url} target="_blank">{data.product.url}</a></p>
                     <div style={{ marginTop: 15, textAlign: 'center' }}>
                         <button
                             onClick={() => window.open(data.product.url, '_blank')}
                             style={{
                                 background: 'linear-gradient(135deg, #007bff 0%, #0056b3 100%)',
                                 color: '#fff',
                                 border: 'none',
                                 padding: '10px 20px',
                                 borderRadius: 6,
                                 cursor: 'pointer',
                                 fontSize: '14px',
                                 fontWeight: 600,
                                 transition: 'transform 0.2s, box-shadow 0.2s',
                                 display: 'inline-flex',
                                 alignItems: 'center',
                                 gap: '8px'
                             }}
                             onMouseOver={(e) => {
                                 e.currentTarget.style.transform = 'translateY(-2px)'
                                 e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 123, 255, 0.3)'
                             }}
                             onMouseOut={(e) => {
                                 e.currentTarget.style.transform = 'translateY(0)'
                                 e.currentTarget.style.boxShadow = 'none'
                             }}
                         >
                             🔗 Open Product in New Tab
                         </button>
                     </div>
                </div>

                <form onSubmit={handleSubmit} style={{ marginBottom: 16 }}>
                    <div style={{ display: 'flex', gap: 15, marginBottom: 15 }}>
                        <div style={{ flex: 1 }}>
                            <label htmlFor="name" style={{ display: 'block', marginBottom: 5, fontWeight: 600 }}>Product Name *</label>
                            <input
                                name="name"
                                id="name"
                                value={formData.name}
                                onChange={(e) => handleInputChange('name', e.target.value)}
                                required
                                style={{ width: '100%', padding: 10, border: '2px solid #ddd', borderRadius: 4 }}
                            />
                        </div>
                        <div style={{ flex: 1, position: 'relative' }}>
                            <label htmlFor="brand" style={{ display: 'block', marginBottom: 5, fontWeight: 600 }}>Brand *</label>
                            <input
                                name="brand"
                                id="brand"
                                value={brandInput}
                                onChange={handleBrandInputChange}
                                onFocus={() => setShowBrandDropdown(true)}
                                onBlur={() => setTimeout(() => setShowBrandDropdown(false), 200)}
                                required
                                style={{ width: '100%', padding: 10, border: '2px solid #ddd', borderRadius: 4 }}
                                placeholder="Type to search brands..."
                            />
                            {showBrandDropdown && (filteredBrands.length > 0 || (brandInput.trim() && !hasExactMatch(brandInput.trim()))) && (
                                <div style={{
                                    position: 'absolute',
                                    top: '100%',
                                    left: 0,
                                    right: 0,
                                    background: '#fff',
                                    border: '1px solid #ddd',
                                    borderTop: 'none',
                                    borderRadius: '0 0 4px 4px',
                                    maxHeight: '200px',
                                    overflowY: 'auto',
                                    zIndex: 1000,
                                    boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                                }}>
                                    {filteredBrands.map((brand) => (
                                        <div
                                            key={brand.id}
                                            onClick={() => selectBrand(brand)}
                                            style={{
                                                padding: '10px',
                                                cursor: 'pointer',
                                                borderBottom: '1px solid #f0f0f0',
                                                transition: 'background-color 0.2s'
                                            }}
                                            onMouseEnter={(e) => {
                                                e.currentTarget.style.backgroundColor = '#f8f9fa'
                                            }}
                                            onMouseLeave={(e) => {
                                                e.currentTarget.style.backgroundColor = '#fff'
                                            }}
                                        >
                                            {brand.name}
                                        </div>
                                    ))}
                                    {brandInput.trim() && !hasExactMatch(brandInput.trim()) && (
                                        <div
                                            onClick={() => selectBrand({ id: -1, name: brandInput.trim() })}
                                            style={{
                                                padding: '10px',
                                                cursor: 'pointer',
                                                borderBottom: '1px solid #f0f0f0',
                                                transition: 'background-color 0.2s',
                                                backgroundColor: '#e8f5e8',
                                                fontWeight: 600,
                                                color: '#2e7d32'
                                            }}
                                            onMouseEnter={(e) => {
                                                e.currentTarget.style.backgroundColor = '#c8e6c9'
                                            }}
                                            onMouseLeave={(e) => {
                                                e.currentTarget.style.backgroundColor = '#e8f5e8'
                                            }}
                                        >
                                            + Create new brand: "{brandInput.trim()}"
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: 15, marginBottom: 15 }}>
                        <div style={{ flex: 1 }}>
                            <label htmlFor="price" style={{ display: 'block', marginBottom: 5, fontWeight: 600 }}>Price *</label>
                            <input
                                type="number"
                                step="0.01"
                                name="price"
                                id="price"
                                value={formData.price}
                                onChange={(e) => handleInputChange('price', e.target.value)}
                                required
                                style={{ width: '100%', padding: 10, border: '2px solid #ddd', borderRadius: 4 }}
                            />
                        </div>
                        <div style={{ flex: 1, position: 'relative' }}>
                            <label htmlFor="category" style={{ display: 'block', marginBottom: 5, fontWeight: 600 }}>Category *</label>
                            <input
                                name="category"
                                id="category"
                                value={categoryInput}
                                onChange={handleCategoryInputChange}
                                onFocus={() => setShowCategoryDropdown(true)}
                                onBlur={() => setTimeout(() => setShowCategoryDropdown(false), 200)}
                                required
                                style={{ width: '100%', padding: 10, border: '2px solid #ddd', borderRadius: 4 }}
                                placeholder="Type to search categories..."
                            />
                            {showCategoryDropdown && (filteredCategories.length > 0 || (categoryInput.trim() && !hasExactCategoryMatch(categoryInput.trim()))) && (
                                <div style={{
                                    position: 'absolute',
                                    top: '100%',
                                    left: 0,
                                    right: 0,
                                    background: '#fff',
                                    border: '1px solid #ddd',
                                    borderTop: 'none',
                                    borderRadius: '0 0 4px 4px',
                                    maxHeight: '200px',
                                    overflowY: 'auto',
                                    zIndex: 1000,
                                    boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                                }}>
                                    {filteredCategories.map((category) => (
                                        <div
                                            key={category.id}
                                            onClick={() => selectCategory(category)}
                                            style={{
                                                padding: '10px',
                                                cursor: 'pointer',
                                                borderBottom: '1px solid #f0f0f0',
                                                transition: 'background-color 0.2s'
                                            }}
                                            onMouseEnter={(e) => {
                                                e.currentTarget.style.backgroundColor = '#f8f9fa'
                                            }}
                                            onMouseLeave={(e) => {
                                                e.currentTarget.style.backgroundColor = '#fff'
                                            }}
                                        >
                                            {category.name}
                                        </div>
                                    ))}
                                    {categoryInput.trim() && !hasExactCategoryMatch(categoryInput.trim()) && (
                                        <div
                                            onClick={() => selectCategory({ id: -1, name: categoryInput.trim() })}
                                            style={{
                                                padding: '10px',
                                                cursor: 'pointer',
                                                borderBottom: '1px solid #f0f0f0',
                                                transition: 'background-color 0.2s',
                                                backgroundColor: '#e8f5e8',
                                                fontWeight: 600,
                                                color: '#2e7d32'
                                            }}
                                            onMouseEnter={(e) => {
                                                e.currentTarget.style.backgroundColor = '#c8e6c9'
                                            }}
                                            onMouseLeave={(e) => {
                                                e.currentTarget.style.backgroundColor = '#e8f5e8'
                                            }}
                                        >
                                            + Create new category: "{categoryInput.trim()}"
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: 15, marginBottom: 15 }}>
                        <div style={{ flex: 1 }}>
                            <label htmlFor="country" style={{ display: 'block', marginBottom: 5, fontWeight: 600 }}>Country *</label>
                            <select
                                name="country"
                                id="country"
                                value={formData.country}
                                onChange={(e) => handleInputChange('country', e.target.value)}
                                required
                                style={{ width: '100%', padding: 10, border: '2px solid #ddd', borderRadius: 4, backgroundColor: '#fff' }}
                            >
                                {data.countries.map((country) => (
                                    <option key={country.id} value={country.id}>
                                        {country.name} ({country.code}) - {country.currencySymbol}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div style={{ flex: 1 }}>
                            <label htmlFor="currency" style={{ display: 'block', marginBottom: 5, fontWeight: 600 }}>Currency</label>
                            <input
                                type="text"
                                name="currency"
                                id="currency"
                                value={selectedCurrency}
                                readOnly
                                style={{ width: '100%', padding: 10, border: '2px solid #e9ecef', borderRadius: 4, backgroundColor: '#f8f9fa', color: '#6c757d' }}
                            />
                        </div>
                    </div>

                    <div style={{ marginBottom: 15 }}>
                        <label htmlFor="description" style={{ display: 'block', marginBottom: 5, fontWeight: 600 }}>Description *</label>
                        <textarea
                            name="description"
                            id="description"
                            value={formData.description}
                            onChange={(e) => handleInputChange('description', e.target.value)}
                            required
                            style={{ width: '100%', padding: 10, border: '2px solid #ddd', borderRadius: 4, minHeight: 80 }}
                        />
                    </div>

                    <div style={{ marginBottom: 15 }}>
                        <label style={{ display: 'block', marginBottom: 10, fontWeight: 600 }}>Inaccuracy Types (select all that apply)</label>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                            {[
                                { value: 'description', label: 'Description inaccuracy' },
                                { value: 'price', label: 'Price inaccuracy' },
                                { value: 'category', label: 'Category inaccuracy' },
                                { value: 'name', label: 'Name inaccuracy' },
                                { value: 'country', label: 'Country inaccuracy' },
                                { value: 'brand', label: 'Brand inaccuracy' }
                            ].map(({ value, label }) => (
                                <label key={value} style={{ 
                                    display: 'flex', 
                                    alignItems: 'center', 
                                    padding: '8px 12px', 
                                    border: '2px solid #ddd', 
                                    borderRadius: '6px', 
                                    cursor: 'pointer',
                                    transition: 'all 0.2s',
                                    backgroundColor: selectedInaccuracies.includes(value) ? '#e3f2fd' : '#fff'
                                }}>
                                    <input
                                        type="checkbox"
                                        name="inaccuracyTypes"
                                        value={value}
                                        checked={selectedInaccuracies.includes(value)}
                                        onChange={(e) => handleInaccuracyChange(value, e.target.checked)}
                                        style={{ marginRight: '8px', transform: 'scale(1.2)' }}
                                    />
                                    <span style={{ fontSize: '14px', fontWeight: '500' }}>{label}</span>
                                </label>
                            ))}
                        </div>
                    </div>

                    <input type="hidden" name="productId" value={data.product.id} />
                    <input type="hidden" name="originalUrl" value={data.product.url} />
                    <input type="hidden" name="countryId" value={formData.country} />

                    <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
                        <button
                            type="submit"
                            style={{
                                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                                color: '#fff', border: 'none', padding: '12px 30px', borderRadius: 4,
                                fontSize: 16, fontWeight: 700, cursor: 'pointer'
                            }}
                        >
                            Submit Validation
                        </button>
                        
                        <button
                            type="button"
                            onClick={handleProductAbsent}
                            style={{
                                background: 'linear-gradient(135deg, #dc3545 0%, #c82333 100%)',
                                color: '#fff', border: 'none', padding: '12px 30px', borderRadius: 4,
                                fontSize: 16, fontWeight: 700, cursor: 'pointer'
                            }}
                        >
                            Product Absent
                        </button>
                    </div>
                </form>

                <div style={{
                    background: '#fff',
                    borderRadius: 8,
                    overflow: 'hidden',
                    boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
                    position: 'relative'
                }}>
                    <div style={{ background: '#f8f9fa', padding: 12, borderBottom: '1px solid #ddd', fontWeight: 600 }}>
                        Website Preview: {data.product.name}
                    </div>
                    <iframe
                        srcDoc={data.processedHTML}
                        style={{
                            width: '100%',
                            height: '70vh',
                            border: 'none'
                        }}
                        sandbox="allow-same-origin allow-forms allow-scripts"
                    />
                    {loading && (
                        <div style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            background: 'rgba(255, 255, 255, 0.9)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            zIndex: 10
                        }}>
                            <div style={{
                                background: '#fff',
                                padding: 20,
                                borderRadius: 8,
                                boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                                textAlign: 'center'
                            }}>
                                <div style={{
                                    width: 40,
                                    height: 40,
                                    border: '3px solid #f3f3f3',
                                    borderTop: '3px solid #667eea',
                                    borderRadius: '50%',
                                    animation: 'spin 1s linear infinite',
                                    margin: '0 auto 15px'
                                }} />
                                <div style={{ color: '#666', fontSize: '0.9rem' }}>
                                    Loading new product...
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </main>
    )
}



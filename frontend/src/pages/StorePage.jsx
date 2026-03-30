import { useState, useEffect } from 'react'
import { getAllProducts, getFilteredProducts, addToCart, getCart } from '../firebase/services/user'
import { auth } from '../firebase/firebaseConfig'
import { ShoppingCart, SlidersHorizontal, X, Package, RefreshCw, ShoppingBag, CheckCircle, Search } from 'lucide-react'

const StorePage = () => {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [lastVisible, setLastVisible] = useState(null)
  const [hasMore, setHasMore] = useState(true)
  const [cart, setCart] = useState([])
  const [cartLoading, setCartLoading] = useState(false)
  const [addingToCart, setAddingToCart] = useState({})
  const [user, setUser] = useState(null)
  const [search, setSearch] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [successMsg, setSuccessMsg] = useState(null)

  const [filters, setFilters] = useState({
    category: '',
    minPrice: '',
    maxPrice: '',
    status: 'active'
  })

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((firebaseUser) => {
      setUser(firebaseUser)
    })
    return () => unsubscribe()
  }, [])

  useEffect(() => { loadProducts() }, [])

  useEffect(() => {
    if (user?.uid) loadCart()
  }, [user])

  const loadProducts = async (loadMore = false) => {
    setLoading(true)
    setError(null)
    try {
      const hasActiveFilters = Object.values(filters).some(v => v !== '' && v !== undefined)
      const result = hasActiveFilters
        ? await getFilteredProducts(filters, { pageSize: 12, lastVisible: loadMore ? lastVisible : null })
        : await getAllProducts({ pageSize: 12, lastVisible: loadMore ? lastVisible : null })

      if (result.error) throw new Error(result.error)

      setProducts(prev => loadMore ? [...prev, ...result.products] : result.products)
      setLastVisible(result.lastVisible)
      setHasMore(result.hasMore)
    } catch {
      setError('Failed to load products. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const loadCart = async () => {
    if (!user?.uid) return
    setCartLoading(true)
    try {
      const cartItems = await getCart(user.uid)
      setCart(cartItems)
    } catch {
      console.error('Error loading cart')
    } finally {
      setCartLoading(false)
    }
  }

  const handleAddToCart = async (product, e) => {
    e.preventDefault()
    e.stopPropagation()
    if (!user?.uid) {
      alert('Please login to add items to cart')
      return
    }
    setAddingToCart(prev => ({ ...prev, [product.id]: true }))
    try {
      const result = await addToCart(user.uid, {
        productName: product.productName,
        price: product.price,
        imageUrl: product.imageUrl,
        discount: product.discount || 0,
        productId: product.id,
        userId: product.userId
      })
      if (!result) throw new Error('Failed to add to cart')
      await loadCart()
      setSuccessMsg(`${product.productName} added to cart!`)
      setTimeout(() => setSuccessMsg(null), 2500)
    } catch {
      setError('Failed to add item to cart.')
      setTimeout(() => setError(null), 3000)
    } finally {
      setAddingToCart(prev => ({ ...prev, [product.id]: false }))
    }
  }

  const handleFilterChange = (e) => {
    const { name, value } = e.target
    setFilters(prev => ({ ...prev, [name]: value }))
  }

  const applyFilters = () => { setLastVisible(null); loadProducts(false) }

  const resetFilters = () => {
    setFilters({ category: '', minPrice: '', maxPrice: '', status: 'active' })
    setLastVisible(null)
    loadProducts(false)
  }

  const categories = [...new Set(products.map(p => p.category).filter(Boolean))]
  const isInCart = (productId) => cart.some(item => item.productId === productId || item.id === productId)
  const getCartQuantity = (productId) => {
    const item = cart.find(item => item.productId === productId || item.id === productId)
    return item ? item.quantity || 1 : 0
  }

  const filteredProducts = products.filter(p =>
    p.productName?.toLowerCase().includes(search.toLowerCase()) ||
    p.category?.toLowerCase().includes(search.toLowerCase())
  )

  const discountedPrice = (product) =>
    (product.price * (1 - (product.discount || 0) / 100)).toFixed(2)

  return (
    <div className="bg-gray-50 min-h-full">

      {/* Toast */}
      {successMsg && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-2 bg-emerald-500 text-white text-sm font-semibold px-4 py-3 rounded-2xl shadow-lg">
          <CheckCircle size={16} /> {successMsg}
        </div>
      )}

      {/* Sticky filter/search bar */}
      <div className="bg-white border-b border-gray-100 px-6 py-4 shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-bold text-gray-900">Store</h1>
            <p className="text-xs text-gray-400">{filteredProducts.length} products</p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Search */}
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search products..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-900 w-52"
              />
              {search && (
                <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                  <X size={13} />
                </button>
              )}
            </div>

            {/* Filter toggle */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition-all
                ${showFilters
                  ? 'bg-gray-900 text-white border-gray-900'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'}`}
            >
              <SlidersHorizontal size={14} />
              Filters
            </button>

            {/* Cart count */}
            {user && (
              <div className="flex items-center gap-2 bg-gray-100 px-4 py-2 rounded-xl text-sm font-semibold text-gray-700">
                <ShoppingCart size={15} />
                {cartLoading ? '...' : cart.length}
                <span className="font-normal text-gray-500 hidden sm:inline">
                  {cart.length === 1 ? 'item' : 'items'}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Filter panel — inside sticky bar so it sticks too */}
        {showFilters && (
          <div className="max-w-7xl mx-auto mt-4 pt-4 border-t border-gray-100">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Category</label>
                <select name="category" value={filters.category} onChange={handleFilterChange}
                  className="border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-900">
                  <option value="">All Categories</option>
                  {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Min Price (R)</label>
                <input type="number" name="minPrice" placeholder="0.00" value={filters.minPrice}
                  onChange={handleFilterChange} min="0"
                  className="border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-900" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Max Price (R)</label>
                <input type="number" name="maxPrice" placeholder="0.00" value={filters.maxPrice}
                  onChange={handleFilterChange} min="0"
                  className="border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-900" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</label>
                <select name="status" value={filters.status} onChange={handleFilterChange}
                  className="border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-900">
                  <option value="active">Active</option>
                  <option value="">All</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-4">
              <button onClick={applyFilters}
                className="px-5 py-2 rounded-xl text-sm font-semibold bg-gray-900 text-white hover:bg-gray-700 transition-colors">
                Apply Filters
              </button>
              <button onClick={resetFilters}
                className="px-5 py-2 rounded-xl text-sm font-semibold border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors">
                Reset
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-6 py-6">

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-100 text-red-600 rounded-xl px-4 py-3 text-sm mb-6">
            {error}
          </div>
        )}

        {loading && products.length === 0 ? (
          <div className="flex items-center justify-center h-64 text-gray-400 gap-2">
            <RefreshCw size={18} className="animate-spin" /> Loading products...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-400 gap-3">
            <Package size={36} className="text-gray-300" />
            <p className="text-sm">No products found</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredProducts.map(product => {
                const inCart = isInCart(product.id)
                const isAdding = addingToCart[product.id]
                const outOfStock = product.stock !== undefined && product.stock <= 0

                return (
                  <div key={product.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow">

                    {/* Image */}
                    <div className="relative w-full h-44 bg-gray-50">
                      {product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt={product.productName}
                          className="w-full h-full object-cover"
                          onError={e => { e.target.onerror = null; e.target.src = '' }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Package size={32} className="text-gray-300" />
                        </div>
                      )}
                      {product.discount > 0 && (
                        <span className="absolute top-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                          -{product.discount}%
                        </span>
                      )}
                      {inCart && (
                        <span className="absolute top-2 right-2 bg-emerald-500 text-white text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                          <CheckCircle size={10} /> In Cart
                        </span>
                      )}
                    </div>

                    {/* Content */}
                    <div className="p-4 space-y-3">
                      <div>
                        <h3 className="font-semibold text-gray-800 text-sm leading-tight truncate">{product.productName}</h3>
                        <p className="text-xs text-gray-400 mt-0.5">{product.category}</p>
                      </div>

                      {product.description && (
                        <p className="text-xs text-gray-500 line-clamp-2">{product.description}</p>
                      )}

                      {/* Price */}
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-lg font-bold text-gray-900">R{discountedPrice(product)}</p>
                          {product.discount > 0 && (
                            <p className="text-xs text-gray-400 line-through">R{Number(product.price).toFixed(2)}</p>
                          )}
                        </div>
                        {product.stock !== undefined && (
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full
                            ${outOfStock
                              ? 'bg-red-100 text-red-500'
                              : product.stock <= 5
                              ? 'bg-amber-100 text-amber-600'
                              : 'bg-emerald-100 text-emerald-600'}`}>
                            {outOfStock ? 'Out of Stock' : product.stock <= 5 ? `${product.stock} left` : 'In Stock'}
                          </span>
                        )}
                      </div>

                      {/* Add to cart button */}
                      <button
                        onClick={e => handleAddToCart(product, e)}
                        disabled={isAdding || outOfStock}
                        className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all
                          ${isAdding
                            ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                            : outOfStock
                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                            : inCart
                            ? 'bg-emerald-50 text-emerald-600 border border-emerald-200 hover:bg-emerald-100'
                            : 'bg-gray-900 text-white hover:bg-gray-700 active:scale-95'}`}
                      >
                        {isAdding
                          ? <><RefreshCw size={13} className="animate-spin" /> Adding...</>
                          : outOfStock ? 'Out of Stock'
                          : inCart ? <><CheckCircle size={13} /> In Cart ({getCartQuantity(product.id)})</>
                          : <><ShoppingBag size={13} /> Add to Cart</>
                        }
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Load more */}
            {hasMore && (
              <div className="text-center mt-8">
                <button
                  onClick={() => loadProducts(true)}
                  disabled={loading}
                  className="flex items-center gap-2 mx-auto px-8 py-3 rounded-2xl text-sm font-semibold border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors shadow-sm"
                >
                  {loading
                    ? <><RefreshCw size={14} className="animate-spin" /> Loading...</>
                    : 'Load More'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default StorePage
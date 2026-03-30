import { useEffect, useState } from 'react'
import { getAnalyticData } from '../../../firebase/services/vendor'
import { XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, CartesianGrid } from 'recharts'
import { Package, ShoppingCart, Users, TrendingUp, AlertTriangle, XCircle, RefreshCw, Calendar, Clock, CheckCircle, RotateCcw, Truck, PackageCheck } from 'lucide-react'

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6', '#f97316']

const DATE_FILTERS = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'This Week' },
  { key: 'month', label: 'This Month' },
  { key: 'all', label: 'All Time' },
]

const isInRange = (date, filter, customStart, customEnd) => {
  if (!date) return false
  const d = date instanceof Date ? date : new Date(date)  // ← handle both Date and string
  const now = new Date()
  if (filter === 'custom' && customStart && customEnd) {
    return d >= new Date(customStart) && d <= new Date(new Date(customEnd).setHours(23, 59, 59))
  }
  if (filter === 'today') return d.toDateString() === now.toDateString()
  if (filter === 'week') {
    const weekAgo = new Date(now)
    weekAgo.setDate(now.getDate() - 7)
    return d >= weekAgo
  }
  if (filter === 'month') {
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  }
  return true
}

const StatCard = ({ icon: Icon, label, value, sub, color }) => (
  <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex items-start gap-4">
    <div className={`p-3 rounded-xl ${color}`}>
      <Icon size={20} className="text-white" />
    </div>
    <div>
      <p className="text-sm text-gray-500">{label}</p>
      <p className="text-2xl font-bold text-gray-800">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  </div>
)

const AnalyticsDashboard = () => {
  const [raw, setRaw] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filter, setFilter] = useState('month')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      try {
        const data = await getAnalyticData()
        setRaw(data)
      } catch {
        setError('Failed to load analytics.')
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  if (loading) return (
    <div className="flex items-center justify-center h-64 text-gray-400">
      <RefreshCw className="animate-spin mr-2" size={20} /> Loading analytics...
    </div>
  )

  if (error) return (
    <div className="bg-red-50 text-red-600 rounded-xl p-4">{error}</div>
  )

  const { allOrders = [], totalProducts, activeProducts, lowStockProducts, outOfStockProducts, totalCustomers, popularProducts = {} } = raw

  const filteredOrders = allOrders.filter(o => {
  const date = o.orderAt 
  return isInRange(date, filter, customStart, customEnd)
})

  const totalRevenue = filteredOrders.reduce((sum, o) => sum + (Number(o.soldAt) || 0), 0)
  const totalCost = filteredOrders.reduce((sum, o) => sum + (Number(o.cost) || 0), 0)
  const totalOrders = filteredOrders.length

  // Order status counts
  const pendingOrders = filteredOrders.filter(o => o.status === 'pending').length
  const completedOrders = filteredOrders.filter(o => o.status === 'completed').length
  const returnedOrders = filteredOrders.filter(o => o.status === 'returned').length
  const deliveredOrders = filteredOrders.filter(o => o.status === 'delivered').length
  const outForDeliveryOrders = filteredOrders.filter(o => o.status === 'out for delivery').length

  // Pie chart data for order statuses
  const orderStatusPieData = [
    { name: 'Pending', value: pendingOrders },
    { name: 'Completed', value: completedOrders },
    { name: 'Delivered', value: deliveredOrders },
    { name: 'Out for Delivery', value: outForDeliveryOrders },
    { name: 'Returned', value: returnedOrders },
  ].filter(d => d.value > 0)

  // Revenue over time
  const revenueMap = {}
  filteredOrders.forEach(o => {
    const date = o.orderAt
    if (!date) return
    const key = new Date(date).toLocaleDateString('en-ZA', { day: '2-digit', month: 'short' })
    revenueMap[key] = (revenueMap[key] || 0) + (Number(o.price) || 0)
  })
  const revenueData = Object.entries(revenueMap)
    .map(([date, revenue]) => ({ date, revenue }))
    .sort((a, b) => new Date(a.date) - new Date(b.date))

  // Top 10 popular products as a name list
  const popularList = Object.entries(popularProducts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Analytics</h1>
          <p className="text-sm text-gray-500">{filteredOrders.length} orders in selected range</p>
        </div>

        {/* Date filters */}
        <div className="flex flex-wrap items-center gap-2">
          <Calendar size={16} className="text-gray-400" />
          {DATE_FILTERS.map(f => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-all
                ${filter === f.key
                  ? 'bg-gray-900 text-white border-gray-900'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'}`}
            >
              {f.label}
            </button>
          ))}
          <button
            onClick={() => setFilter('custom')}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-all
              ${filter === 'custom'
                ? 'bg-gray-900 text-white border-gray-900'
                : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'}`}
          >
            Custom
          </button>
          {filter === 'custom' && (
            <div className="flex items-center gap-2">
              <input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)}
                className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm" />
              <span className="text-gray-400 text-sm">to</span>
              <input type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)}
                className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm" />
            </div>
          )}
        </div>
      </div>

      {/* Stat Cards — Revenue & Inventory */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={TrendingUp} label="Revenue" value={`R${totalRevenue.toFixed(2)}`} color="bg-indigo-500" />
        <StatCard icon={TrendingUp} label="Total Cost" value={`R${totalCost.toFixed(2)}`} color="bg-pink-500" />
        <StatCard icon={Users} label="Customers" value={totalCustomers} color="bg-blue-500" />
        <StatCard icon={Package} label="Products" value={totalProducts} sub={`${activeProducts} active`} color="bg-purple-500" />
        <StatCard icon={AlertTriangle} label="Low Stock" value={lowStockProducts} sub="5 or fewer left" color="bg-amber-500" />
        <StatCard icon={XCircle} label="Out of Stock" value={outOfStockProducts} color="bg-red-500" />
      </div>

      {/* Order Status Stat Cards */}
      <div>
        <h2 className="text-base font-semibold text-gray-700 mb-3">Order Breakdown</h2>
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          <StatCard icon={ShoppingCart} label="Total Orders" value={totalOrders} color="bg-gray-700" />
          <StatCard icon={Clock} label="Pending" value={pendingOrders} color="bg-amber-500" />
          <StatCard icon={Truck} label="Out for Delivery" value={outForDeliveryOrders} color="bg-orange-500" />
          <StatCard icon={PackageCheck} label="Delivered" value={deliveredOrders} color="bg-emerald-500" />
          <StatCard icon={CheckCircle} label="Completed" value={completedOrders} color="bg-green-600" />
          <StatCard icon={RotateCcw} label="Returned" value={returnedOrders} color="bg-red-500" />
        </div>
      </div>

      {/* Revenue over time */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
        <h2 className="text-base font-semibold text-gray-700 mb-4">Revenue Over Time</h2>
        {revenueData.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-10">No revenue data for this period.</p>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={revenueData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={v => `R${v}`} />
              <Tooltip formatter={v => `R${v}`} />
              <Line type="monotone" dataKey="revenue" stroke="#6366f1" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Order status pie chart */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <h2 className="text-base font-semibold text-gray-700 mb-4">Orders by Status</h2>
          {orderStatusPieData.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-10">No order data for this period.</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={orderStatusPieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {orderStatusPieData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Top 10 popular products list */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <h2 className="text-base font-semibold text-gray-700 mb-4">Top 10 Popular Products</h2>
          {popularList.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-10">No product data available.</p>
          ) : (
            <ol className="space-y-2">
              {popularList.map((product, i) => (
                <li key={product.name} className="flex items-center justify-between gap-3 py-2 border-b border-gray-50 last:border-0">
                  <div className="flex items-center gap-3">
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white
                      ${i === 0 ? 'bg-yellow-400' : i === 1 ? 'bg-gray-400' : i === 2 ? 'bg-amber-600' : 'bg-gray-200 text-gray-600'}`}>
                      {i + 1}
                    </span>
                    <span className="text-sm text-gray-700 font-medium">{product.name}</span>
                  </div>
                  <span className="text-xs text-gray-400 font-medium">{product.count} orders</span>
                </li>
              ))}
            </ol>
          )}
        </div>

      </div>
    </div>
  )
}

export default AnalyticsDashboard
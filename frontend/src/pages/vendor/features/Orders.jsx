import { useEffect, useState } from "react"
import { auth } from "../../../firebase/firebaseConfig"
import { cancelOrder } from '../../../firebase/services/user'
import { getAllOrders } from '../../../firebase/services/vendor'
import {
  Package, RefreshCw, XCircle, AlertCircle, Clock, Settings,
  PackageCheck, Truck, CheckCircle, Ban, RotateCcw, BadgeDollarSign,
  ChevronDown, User
} from "lucide-react"

const STATUS_FLOW = [
  { key: "pending",          label: "Pending",          Icon: Clock,        color: "#f59e0b", bg: "#fef3c7" },
  { key: "processing",       label: "Processing",       Icon: Settings,     color: "#3b82f6", bg: "#dbeafe" },
  { key: "ready",            label: "Ready to Ship",    Icon: PackageCheck, color: "#8b5cf6", bg: "#ede9fe" },
  { key: "out for delivery", label: "Out for Delivery", Icon: Truck,        color: "#f97316", bg: "#ffedd5" },
  { key: "delivered",        label: "Delivered",        Icon: CheckCircle,  color: "#10b981", bg: "#d1fae5" },
]

const EXTRA_STATUSES = {
  cancelled: { label: "Cancelled", Icon: Ban,             color: "#dc2626", bg: "#fee2e2" },
  returned:  { label: "Returned",  Icon: RotateCcw,       color: "#6b7280", bg: "#f3f4f6" },
  refunded:  { label: "Refunded",  Icon: BadgeDollarSign, color: "#0891b2", bg: "#e0f2fe" },
}

const getStatusMeta = (key) =>
  STATUS_FLOW.find(s => s.key === key) ||
  EXTRA_STATUSES[key] ||
  { label: key, Icon: Package, color: "#6b7280", bg: "#f3f4f6" }

const StatusBadge = ({ status }) => {
  const meta = getStatusMeta(status)
  const { Icon } = meta
  return (
    <span
      className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-xs font-semibold border"
      style={{ color: meta.color, background: meta.bg, borderColor: `${meta.color}33` }}
    >
      <Icon size={11} /> {meta.label}
    </span>
  )
}

const OrderProgressBar = ({ currentStatus }) => {
  const currentIdx = STATUS_FLOW.findIndex(s => s.key === currentStatus)
  if (currentIdx === -1) return null
  return (
    <div className="mt-4">
      <div className="flex items-center">
        {STATUS_FLOW.map((step, i) => {
          const done = i <= currentIdx
          const active = i === currentIdx
          const { Icon } = step
          return (
            <div key={step.key} className="flex items-center flex-1">
              <div
                className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center transition-all"
                style={{
                  background: done ? step.color : "#e5e7eb",
                  color: done ? "#fff" : "#9ca3af",
                  boxShadow: active ? `0 0 0 3px ${step.color}44` : "none",
                }}
              >
                {done && !active ? <CheckCircle size={14} /> : <Icon size={14} />}
              </div>
              {i < STATUS_FLOW.length - 1 && (
                <div className="flex-1 h-0.5 transition-all"
                  style={{ background: i < currentIdx ? "#10b981" : "#e5e7eb" }} />
              )}
            </div>
          )
        })}
      </div>
      <div className="flex mt-1">
        {STATUS_FLOW.map(s => (
          <span key={s.key} className="flex-1 text-center text-gray-400" style={{ fontSize: 9 }}>
            {s.label}
          </span>
        ))}
      </div>
    </div>
  )
}

const Orders = () => {
  const [allOrders, setAllOrders] = useState([])   // flat array of all orders
  const [openUids, setOpenUids] = useState([])     // array of expanded uids
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [cancellingId, setCancellingId] = useState(null)
  const [successMsg, setSuccessMsg] = useState(null)

  useEffect(() => { fetchOrders() }, [])

  const fetchOrders = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getAllOrders()  // returns { uid: [orders] }

      // Flatten the object into a single array
      const flat = []
      Object.entries(data).forEach(([uid, orders]) => {
        orders.forEach(order => {
          flat.push({ ...order, uid })
        })
      })

      setAllOrders(flat)
    } catch {
      setError("Failed to load orders.")
    } finally {
      setLoading(false)
    }
  }

  // Get unique uids from the flat array
  const uniqueUids = []
  allOrders.forEach(order => {
    if (!uniqueUids.includes(order.uid)) {
      uniqueUids.push(order.uid)
    }
  })

  // Get orders belonging to a specific uid
  const getOrdersForUid = (uid) => {
    return allOrders.filter(order => order.uid === uid)
  }

  // Toggle a uid open or closed
  const toggleUid = (uid) => {
    if (openUids.includes(uid)) {
      setOpenUids(openUids.filter(u => u !== uid))
    } else {
      setOpenUids([...openUids, uid])
    }
  }

  const handleCancel = async (order) => {
    if (!window.confirm(`Cancel order for "${order.productName}"?`)) return
    setCancellingId(order.id)
    try {
      const ok = await cancelOrder(order.uid, order.id)
      if (ok) {
        setAllOrders(prev =>
          prev.map(o => o.id === order.id ? { ...o, status: "cancelled" } : o)
        )
        setSuccessMsg("Order cancelled.")
        setTimeout(() => setSuccessMsg(null), 3000)
      } else {
        setError("Failed to cancel order.")
      }
    } catch {
      setError("Failed to cancel order.")
    } finally {
      setCancellingId(null)
    }
  }

  const canCancel = (status) =>
    !["out for delivery", "delivered", "cancelled", "returned", "refunded"].includes(status)

  if (loading) return (
    <div className="flex items-center justify-center py-16 text-gray-400 gap-2">
      <RefreshCw size={18} className="animate-spin" /> Loading orders...
    </div>
  )

  return (
    <div className="p-4 max-w-2xl mx-auto">

      {/* Toast */}
      {successMsg && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-2 bg-emerald-500 text-white text-sm font-semibold px-4 py-3 rounded-2xl shadow-lg">
          <CheckCircle size={15} /> {successMsg}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">All Orders</h1>
          <p className="text-sm text-gray-500 mt-1">
            {allOrders.length} order{allOrders.length !== 1 ? "s" : ""} · {uniqueUids.length} customer{uniqueUids.length !== 1 ? "s" : ""}
          </p>
        </div>
        <button onClick={fetchOrders}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-gray-200 text-sm text-gray-500 hover:bg-gray-50 transition-colors">
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-100 text-red-600 rounded-xl px-4 py-3 text-sm mb-4">
          <AlertCircle size={15} /> {error}
        </div>
      )}

      {/* Empty */}
      {uniqueUids.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400 gap-3">
          <Package size={40} className="text-gray-300" />
          <p className="text-sm">No orders found.</p>
        </div>
      )}

      {/* One card per uid */}
      <div className="flex flex-col gap-3">
        {uniqueUids.map(uid => {
          const userOrders = getOrdersForUid(uid)
          const isOpen = openUids.includes(uid)
          const activeCount = userOrders.filter(o => o.status !== "delivered").length

          return (
            <div key={uid} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">

              {/* Clickable uid header */}
              <button
                onClick={() => toggleUid(uid)}
                className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center flex-shrink-0">
                    <User size={18} className="text-indigo-500" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-800 font-mono">{uid}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-gray-400">{userOrders.length} order{userOrders.length !== 1 ? "s" : ""}</span>
                      {activeCount > 0 && (
                        <span className="text-xs bg-amber-100 text-amber-600 font-semibold px-2 py-0.5 rounded-full">
                          {activeCount} active
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <ChevronDown
                  size={18}
                  className={`text-gray-400 flex-shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                />
              </button>

              {/* Orders shown only if uid is in openUids */}
              {isOpen && (
                <div className="border-t border-gray-100 px-4 py-4 flex flex-col gap-3">
                  {userOrders.map(order => {
                    const isCancelling = cancellingId === order.id
                    return (
                      <div
                        key={order.id}
                        className={`bg-gray-50 rounded-xl border border-gray-100 p-4 transition-opacity ${isCancelling ? "opacity-50" : ""}`}
                      >
                        {/* Order header */}
                        <div className="flex items-start justify-between gap-3 flex-wrap">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-gray-900 text-sm">
                                #{order.id.slice(-8).toUpperCase()}
                              </span>
                              <StatusBadge status={order.status} />
                            </div>
                            <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                              <Clock size={10} />
                              {order.orderAt
                                ? new Date(order.orderAt).toLocaleDateString("en-ZA", { day: "2-digit", month: "short", year: "numeric" })
                                : "Date unknown"}
                            </p>
                          </div>
                          {canCancel(order.status) && (
                            <button
                              onClick={() => handleCancel(order)}
                              disabled={isCancelling}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-red-500 border border-red-200 hover:bg-red-50 bg-white transition-colors disabled:opacity-50"
                            >
                              <XCircle size={13} />
                              {isCancelling ? "Cancelling..." : "Cancel"}
                            </button>
                          )}
                        </div>

                        <OrderProgressBar currentStatus={order.status} />

                        {/* Product info */}
                        <div className="mt-3 flex items-center gap-3 bg-white rounded-xl px-4 py-3 border border-gray-100">
                          {order.imageUrl && (
                            <img src={order.imageUrl} alt={order.productName}
                              className="w-10 h-10 rounded-lg object-cover flex-shrink-0"
                              onError={e => { e.target.style.display = "none" }} />
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-sm text-gray-800 truncate">{order.productName}</p>
                            <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                              <Package size={10} /> Qty: {order.quantity || 1}
                              {order.discount > 0 && ` · ${order.discount}% off`}
                            </p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="font-bold text-sm text-gray-800">
                              R{Number(order.soldAt || order.price).toFixed(2)}
                            </p>
                            <p className="text-xs text-gray-400 capitalize flex items-center justify-end gap-1">
                              <BadgeDollarSign size={10} />
                              {order.payment_status?.replace("_", " ")}
                            </p>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default Orders
import { useEffect, useState } from "react";
import { getAllOrders, updateOrderStatus } from "../../../firebase/services/vendor";
import { auth } from "../../../firebase/firebaseConfig";
import { ShoppingBag, RefreshCw, ChevronRight, AlertCircle, CheckCircle } from "lucide-react";

const STATUS_FLOW = [
  { key: "pending", label: "Pending", icon: "🕐", color: "#f59e0b", bg: "#fef3c7", tailwind: "bg-amber-500" },
  { key: "processing", label: "Processing", icon: "⚙️", color: "#3b82f6", bg: "#dbeafe", tailwind: "bg-blue-500" },
  { key: "ready", label: "Ready to Ship", icon: "📦", color: "#8b5cf6", bg: "#ede9fe", tailwind: "bg-violet-500" },
  { key: "out for delivery", label: "Out for Delivery", icon: "🚚", color: "#f97316", bg: "#ffedd5", tailwind: "bg-orange-500" },
  { key: "delivered", label: "Delivered", icon: "✅", color: "#10b981", bg: "#d1fae5", tailwind: "bg-emerald-500" },
];

const FILTERS = [
  { key: "all", label: "All Orders" },
  { key: "pending", label: "Pending" },
  { key: "processing", label: "Processing" },
  { key: "ready", label: "Ready to Ship" },
  { key: "out for delivery", label: "Out for Delivery" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
  { key: "returned", label: "Returned" },
  { key: "refunded", label: "Refunded" },
];

const getStatusMeta = (key) =>
  STATUS_FLOW.find(s => s.key === key) || { key, label: key, icon: "•", color: "#6b7280", bg: "#f3f4f6" };

const StatusBadge = ({ status }) => {
  const meta = getStatusMeta(status);
  return (
    <span
      className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-xs font-semibold border"
      style={{ color: meta.color, background: meta.bg, borderColor: `${meta.color}33` }}
    >
      {meta.icon} {meta.label}
    </span>
  );
};

const OrderProgressBar = ({ currentStatus }) => {
  const currentIdx = STATUS_FLOW.findIndex(s => s.key === currentStatus);
  if (currentIdx === -1) return null;

  return (
    <div className="mt-4">
      <div className="flex items-center">
        {STATUS_FLOW.map((step, i) => {
          const done = i <= currentIdx;
          const active = i === currentIdx;
          return (
            <div key={step.key} className="flex items-center flex-1">
              <div
                className="w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold transition-all"
                style={{
                  background: done ? step.color : "#e5e7eb",
                  color: done ? "#fff" : "#9ca3af",
                  boxShadow: active ? `0 0 0 3px ${step.color}44` : "none",
                }}
              >
                {done ? (active ? step.icon : "✓") : i + 1}
              </div>
              {i < STATUS_FLOW.length - 1 && (
                <div
                  className="flex-1 h-0.5 transition-all"
                  style={{ background: i < currentIdx ? "#10b981" : "#e5e7eb" }}
                />
              )}
            </div>
          );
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
  );
};

const ManageOrders = () => {
  const [allOrdersMap, setAllOrdersMap] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("all");
  const [updatingId, setUpdatingId] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  useEffect(() => { fetchOrderItems(); }, []);

  const fetchOrderItems = async () => {
    setLoading(true);
    setError(null);
    try {
      const user = auth.currentUser;
      if (!user) { setError("Only Admin can access this section."); return; }
      const data = await getAllOrders();
      setAllOrdersMap(data);
    } catch {
      setError("Failed to fetch orders. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const allOrders = Object.entries(allOrdersMap).flatMap(([uid, items]) =>
    items.map(item => ({ ...item, uid }))
  );

  const filteredOrders = filter === "all" ? allOrders : allOrders.filter(o => o.status === filter);

  const statusCounts = {};
  allOrders.forEach(o => { statusCounts[o.status] = (statusCounts[o.status] || 0) + 1; });

  const handleAdvanceStatus = async (order) => {
    const currentIdx = STATUS_FLOW.findIndex(s => s.key === order.status);
    if (currentIdx === -1 || currentIdx === STATUS_FLOW.length - 1) return;
    const nextStatus = STATUS_FLOW[currentIdx + 1].key;
    setUpdatingId(order.id);
    try {
      await updateOrderStatus(order.uid, order.id, nextStatus);
      setAllOrdersMap(prev => {
        const updated = { ...prev };
        updated[order.uid] = updated[order.uid].map(item =>
          item.id === order.id ? { ...item, status: nextStatus, updatedAt: new Date() } : item
        );
        return updated;
      });
      setSuccessMsg(`Order ${order.id.slice(-6).toUpperCase()} → ${getStatusMeta(nextStatus).label}`);
      setTimeout(() => setSuccessMsg(null), 2500);
    } catch {
      setError("Failed to update order status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSetStatus = async (order, newStatus) => {
    if (order.status === newStatus) return;
    setUpdatingId(order.id);
    try {
      await updateOrderStatus(order.uid, order.id, newStatus);
      setAllOrdersMap(prev => {
        const updated = { ...prev };
        updated[order.uid] = updated[order.uid].map(item =>
          item.id === order.id ? { ...item, status: newStatus, updatedAt: new Date() } : item
        );
        return updated;
      });
      setSuccessMsg(`Order updated to "${getStatusMeta(newStatus).label}"`);
      setTimeout(() => setSuccessMsg(null), 2500);
    } catch {
      setError("Failed to update order status.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">

      {/* Toast */}
      {successMsg && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-2 bg-emerald-500 text-white text-sm font-semibold px-4 py-3 rounded-2xl shadow-lg">
          <CheckCircle size={16} /> {successMsg}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Manage Orders</h1>
          <p className="text-sm text-gray-500 mt-1">
            {allOrders.length} orders · {Object.keys(allOrdersMap).length} customers
          </p>
        </div>
        <button
          onClick={fetchOrderItems}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
        >
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {FILTERS.map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-all
              ${filter === f.key
                ? 'bg-gray-900 text-white border-gray-900'
                : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'}`}
          >
            {f.label}
            {statusCounts[f.key] !== undefined && (
              <span className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full
                ${filter === f.key ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'}`}>
                {statusCounts[f.key]}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-100 text-red-600 rounded-xl px-4 py-3 text-sm mb-6">
          <AlertCircle size={15} /> {error}
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center h-64 text-gray-400 gap-2">
          <RefreshCw size={18} className="animate-spin" /> Loading orders...
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 text-gray-400 gap-3">
          <ShoppingBag size={36} className="text-gray-300" />
          <p className="text-sm">No orders found for this filter.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {filteredOrders.map(order => {
            const currentIdx = STATUS_FLOW.findIndex(s => s.key === order.status);
            const inFlow = currentIdx !== -1;
            const canAdvance = inFlow && currentIdx < STATUS_FLOW.length - 1;
            const nextStep = canAdvance ? STATUS_FLOW[currentIdx + 1] : null;
            const isUpdating = updatingId === order.id;

            return (
              <div
                key={order.id}
                className={`bg-white rounded-2xl border border-gray-100 shadow-sm p-5 transition-opacity ${isUpdating ? 'opacity-50' : ''}`}
              >
                {/* Order header */}
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="font-bold text-gray-900">
                        Order #{order.id.slice(-8).toUpperCase()}
                      </span>
                      <StatusBadge status={order.status} />
                    </div>
                    <p className="text-xs text-gray-400 mt-1">
                      Customer: {order.uid.slice(0, 12)}...
                      {order.OrderAt && ` · Placed ${new Date(order.OrderAt).toLocaleDateString('en-ZA')}`}
                      {order.updatedAt && ` · Updated ${new Date(order.updatedAt).toLocaleDateString('en-ZA')}`}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {canAdvance && (
                      <button
                        onClick={() => handleAdvanceStatus(order)}
                        disabled={isUpdating}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white transition-opacity disabled:opacity-50"
                        style={{ background: nextStep.color }}
                      >
                        {isUpdating ? "Updating..." : `Mark as ${nextStep.label} ${nextStep.icon}`}
                        <ChevronRight size={14} />
                      </button>
                    )}
                    {!["cancelled", "returned", "refunded", "delivered"].includes(order.status) && (
                      <select
                        onChange={e => e.target.value && handleSetStatus(order, e.target.value)}
                        value=""
                        disabled={isUpdating}
                        className="px-3 py-2 rounded-xl text-sm border border-gray-200 bg-gray-50 text-gray-600 cursor-pointer focus:outline-none focus:ring-2 focus:ring-gray-900"
                      >
                        <option value="">Other actions...</option>
                        <option value="cancelled">Cancel Order</option>
                        <option value="returned">Mark Returned</option>
                        <option value="refunded">Mark Refunded</option>
                      </select>
                    )}
                  </div>
                </div>

                {/* Progress bar */}
                {inFlow && <OrderProgressBar currentStatus={order.status} />}

                {/* Product info */}
                {order.productName && (
                  <div className="mt-4 flex flex-wrap items-center gap-4 bg-gray-50 rounded-xl px-4 py-3 text-sm text-gray-700">
                    <span>🛍 <strong>{order.productName}</strong></span>
                    {order.quantity && <span className="text-gray-500">Qty: {order.quantity}</span>}
                    {order.soldAt && <span className="font-semibold text-gray-800">R{Number(order.soldAt).toFixed(2)}</span>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ManageOrders;
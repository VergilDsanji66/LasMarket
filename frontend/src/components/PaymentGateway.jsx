import { useState } from "react";
import { auth } from "../firebase/firebaseConfig";
import { addToOrder, RemoveFromCart, addToCart } from "../firebase/services/user";

const StatusBadge = ({ status }) => {
  const map = {
    paid: { bg: "#d1fae5", color: "#065f46", label: "Paid" },
    pay_on_delivery: { bg: "#fef9c3", color: "#78350f", label: "Pay on Delivery" },
    cancelled: { bg: "#fee2e2", color: "#7f1d1d", label: "Cancelled" },
  };
  const s = map[status];
  if (!s) return null;
  return (
    <span
      style={{
        background: s.bg,
        color: s.color,
        padding: "2px 10px",
        borderRadius: "999px",
        fontSize: "0.72rem",
        fontWeight: 700,
        letterSpacing: "0.04em",
        fontFamily: "'DM Mono', monospace",
      }}
    >
      {s.label}
    </span>
  );
};

const Spinner = () => (
  <svg
    style={{ animation: "spin 0.8s linear infinite", width: 20, height: 20 }}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity=".25" />
    <path
      d="M4 12a8 8 0 018-8"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
    />
  </svg>
);

const PaymentGateway = ({ cartItems = [], onClose, onSuccess }) => {
  const [step, setStep] = useState("review");
  const [paymentType, setPaymentType] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const user = auth.currentUser;

  const total = cartItems.reduce(
    (sum, item) =>
      sum + item.price * (1 - (item.discount || 0) / 100) * (item.quantity || 1),
    0
  );

  const handlePayment = async (type) => {
    if (!user?.uid) {
      setError("You must be logged in to complete a purchase.");
      return;
    }

    setPaymentType(type);
    setStep("processing");
    setError(null);

    await new Promise((r) => setTimeout(r, 1600));

    const payment_status = type === "pay_now" ? "paid" : "pay_on_delivery";

    try {
      await Promise.all(
        cartItems.map((item) =>
          addToOrder(user.uid, { ...item, payment_status })
        )
      );

      await Promise.all(
        cartItems.map((item) => RemoveFromCart(user.uid, item.id))
      );

      setResult(payment_status);
      setStep("result");
      onSuccess?.(cartItems, payment_status);
    } catch (err) {
      setError(err.message || "Payment failed. Please try again.");
      setStep("review");
    }
  };

  const handleCancel = async () => {
    if (user?.uid) {
      await Promise.all(
        cartItems.map((item) =>
          addToOrder(user.uid, { ...item, payment_status: "cancelled" })
        )
      );

      await Promise.all(
        cartItems.map((item) => RemoveFromCart(user.uid, item.id))
      );
    }
    setResult("cancelled");
    setStep("result");
  };

  const overlay = {
    position: "fixed",
    inset: 0,
    background: "rgba(10,10,20,0.55)",
    backdropFilter: "blur(4px)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 9999,
    padding: "1rem",
    fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
  };

  const card = {
    background: "#fff",
    borderRadius: "1.5rem",
    boxShadow: "0 24px 80px rgba(0,0,0,0.18)",
    width: "100%",
    maxWidth: 480,
    overflow: "hidden",
  };

  const header = {
    background: "linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)",
    padding: "1.5rem 1.75rem 1.25rem",
    color: "#fff",
  };

  const body = { padding: "1.5rem 1.75rem" };

  const divider = {
    height: 1,
    background: "#f0f0f0",
    margin: "1rem 0",
  };

  const btn = (variant) => {
    const base = {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      width: "100%",
      padding: "0.85rem",
      borderRadius: "0.85rem",
      border: "none",
      cursor: "pointer",
      fontFamily: "inherit",
      fontSize: "0.95rem",
      fontWeight: 700,
      letterSpacing: "0.02em",
      transition: "opacity 0.15s, transform 0.1s",
    };
    const variants = {
      primary: { background: "#1a1a2e", color: "#fff" },
      secondary: { background: "#f4f4f6", color: "#1a1a2e" },
      danger: { background: "#fff", color: "#dc2626", border: "1.5px solid #fca5a5" },
    };
    return { ...base, ...variants[variant] };
  };

  const ReviewScreen = () => (
    <>
      <div style={header}>
        <p style={{ fontSize: "0.7rem", letterSpacing: "0.12em", opacity: 0.6, marginBottom: 4, fontFamily: "'DM Mono', monospace", textTransform: "uppercase" }}>
          Secure Checkout
        </p>
        <h2 style={{ margin: 0, fontSize: "1.4rem", fontWeight: 800 }}>Order Summary</h2>
      </div>

      <div style={body}>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 200, overflowY: "auto" }}>
          {cartItems.map((item) => (
            <div key={item.id} style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <img
                src={item.imageUrl || "/api/placeholder/48/48"}
                alt={item.productName}
                style={{ width: 48, height: 48, borderRadius: 10, objectFit: "cover", flexShrink: 0 }}
                onError={(e) => { e.target.src = "/api/placeholder/48/48"; }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: 0, fontWeight: 600, fontSize: "0.88rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {item.productName}
                </p>
                <p style={{ margin: 0, fontSize: "0.78rem", color: "#888" }}>
                  Qty {item.quantity || 1}
                  {item.discount > 0 && ` · ${item.discount}% off`}
                </p>
              </div>
              <p style={{ margin: 0, fontWeight: 700, fontSize: "0.9rem", color: "#1a1a2e", flexShrink: 0 }}>
                R{(item.price * (1 - (item.discount || 0) / 100) * (item.quantity || 1)).toFixed(2)}
              </p>
            </div>
          ))}
        </div>

        <div style={divider} />

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
          <span style={{ fontWeight: 600, color: "#444" }}>Total</span>
          <span style={{ fontWeight: 800, fontSize: "1.25rem", color: "#1a1a2e" }}>
            R{total.toFixed(2)}
          </span>
        </div>

        {error && (
          <div style={{ background: "#fee2e2", borderRadius: 10, padding: "0.65rem 0.9rem", marginBottom: "1rem", color: "#991b1b", fontSize: "0.84rem" }}>
            {error}
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <button style={btn("primary")} onClick={() => handlePayment("pay_now")}
            onMouseEnter={e => e.currentTarget.style.opacity = "0.88"}
            onMouseLeave={e => e.currentTarget.style.opacity = "1"}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="1" y="4" width="22" height="16" rx="3" /><line x1="1" y1="10" x2="23" y2="10" />
            </svg>
            Pay Now · R{total.toFixed(2)}
          </button>

          <button style={btn("secondary")} onClick={() => handlePayment("pay_on_delivery")}
            onMouseEnter={e => e.currentTarget.style.opacity = "0.75"}
            onMouseLeave={e => e.currentTarget.style.opacity = "1"}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M1 3h15v13H1z" /><path d="M16 8h4l3 3v5h-7V8z" /><circle cx="5.5" cy="18.5" r="2.5" /><circle cx="18.5" cy="18.5" r="2.5" />
            </svg>
            Pay on Delivery
          </button>

          <button style={btn("danger")} onClick={handleCancel}
            onMouseEnter={e => e.currentTarget.style.opacity = "0.75"}
            onMouseLeave={e => e.currentTarget.style.opacity = "1"}
          >
            Cancel Order
          </button>
        </div>
      </div>
    </>
  );

  const ProcessingScreen = () => (
    <div style={{ ...body, textAlign: "center", padding: "3.5rem 2rem" }}>
      <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 64, height: 64, borderRadius: "50%", background: "#f0f0f8", marginBottom: "1.25rem", color: "#1a1a2e" }}>
        <Spinner />
      </div>
      <h3 style={{ margin: "0 0 0.4rem", fontWeight: 800, fontSize: "1.15rem" }}>
        {paymentType === "pay_now" ? "Processing Payment…" : "Confirming Order…"}
      </h3>
      <p style={{ margin: 0, color: "#888", fontSize: "0.88rem" }}>
        Please wait, do not close this window.
      </p>
    </div>
  );

  const ResultScreen = () => {
    const config = {
      paid: {
        icon: "✓",
        iconBg: "#d1fae5",
        iconColor: "#065f46",
        title: "Payment Successful!",
        sub: `R${total.toFixed(2)} has been charged. Your order is confirmed.`,
      },
      pay_on_delivery: {
        icon: "📦",
        iconBg: "#fef9c3",
        iconColor: "#78350f",
        title: "Order Confirmed!",
        sub: "You'll pay when your order arrives. We'll keep it ready for you.",
      },
      cancelled: {
        icon: "✕",
        iconBg: "#fee2e2",
        iconColor: "#991b1b",
        title: "Order Cancelled",
        sub: "Your order has been cancelled. Your cart items have been updated.",
      },
    }[result];

    return (
      <div style={{ ...body, textAlign: "center", padding: "3rem 2rem" }}>
        <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 64, height: 64, borderRadius: "50%", background: config.iconBg, color: config.iconColor, fontSize: "1.75rem", marginBottom: "1.25rem" }}>
          {config.icon}
        </div>
        <StatusBadge status={result} />
        <h3 style={{ margin: "0.75rem 0 0.4rem", fontWeight: 800, fontSize: "1.2rem" }}>{config.title}</h3>
        <p style={{ margin: "0 0 1.75rem", color: "#666", fontSize: "0.88rem", lineHeight: 1.6 }}>{config.sub}</p>
        <button
          style={{ ...btn("primary"), maxWidth: 200, margin: "0 auto" }}
          onClick={onClose}
          onMouseEnter={e => e.currentTarget.style.opacity = "0.85"}
          onMouseLeave={e => e.currentTarget.style.opacity = "1"}
        >
          Close
        </button>
      </div>
    );
  };

  return (
    <div style={overlay} onClick={(e) => e.target === e.currentTarget && step === "review" && onClose?.()}>
      <div style={card}>
        {step === "review" && <ReviewScreen />}
        {step === "processing" && <ProcessingScreen />}
        {step === "result" && <ResultScreen />}
      </div>
    </div>
  );
};

export default PaymentGateway;

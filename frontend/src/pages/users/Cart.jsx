import { Trash2, Plus, Minus } from "lucide-react";
import { auth } from "../../firebase/firebaseConfig";
import { getCart, RemoveFromCart, updateCartQuantity } from "../../firebase/services/user"
import { useState, useEffect } from "react";
import PaymentGateway from "../../components/PaymentGateway";

const Cart = () => {
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [user, setUser] = useState(null);
  const [showPayment, setShowPayment] = useState(false);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((firebaseUser) => {
      setUser(firebaseUser)
    })
    return () => unsubscribe()
  }, [])

  useEffect(() => {
    if (user?.uid) {
      fetchCartItems()
    }
  }, [user])

  const fetchCartItems = async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await getCart(user.uid);
      setCartItems(items)
    } catch (err) {
      console.error(err);
      setError('Failed to fetch cart items. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const handleQuantityChange = async (item, delta) => {
      const newQuantity = Math.max(1, (item.quantity || 1) + delta);
      if (newQuantity === item.quantity) return;

      setCartItems(prev =>
          prev.map(i => i.id === item.id ? { ...i, quantity: newQuantity } : i)
      );

      try {
          await updateCartQuantity(user.uid, item.id, newQuantity);
      } catch (err) {
          console.error(err);
          setCartItems(prev =>
              prev.map(i => i.id === item.id ? { ...i, quantity: item.quantity } : i)
          );
          setError('Failed to update quantity. Please try again.');
      }
  }

  const handleDelete = async (item) => {
    if (!user?.uid) {
      setError('You must be logged in to remove items from the cart.')
      return
    }
    try {
      const result = await RemoveFromCart(user.uid, item.id)
      if (result) {
        setCartItems(prev => prev.filter(i => i.id !== item.id))
      } else {
        setError('Failed to remove item. Please try again.')
      }
    } catch (err) {
      console.error(err)
      setError('Failed to remove item. Please try again.')
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <svg className="animate-spin h-8 w-8 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <span className="ml-2">Loading cart...</span>
      </div>
    )
  }

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-6">Your Cart</h1>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {!user && (
        <div className="text-center py-12">
          <p className="text-gray-500">Please log in to view your cart.</p>
        </div>
      )}

      {user && cartItems.length === 0 && !loading && (
        <div className="text-center py-12">
          <p className="text-gray-500">Your cart is empty.</p>
        </div>
      )}

      {cartItems.length > 0 && (
        <div className="flex flex-col gap-4">
          {cartItems.map((item) => (
            <div key={item.id} className="flex items-center gap-4 border rounded-lg p-4 shadow-sm">
              <img
                src={item.imageUrl || '/api/placeholder/100/100'}
                alt={item.productName}
                className="w-24 h-24 object-cover rounded"
                onError={(e) => {
                  e.target.onerror = null
                  e.target.src = '/api/placeholder/100/100'
                }}
              />
              <div className="flex-1">
                <h3 className="font-semibold text-lg">{item.productName}</h3>
                <p className="text-blue-600 font-bold">
                  R{(item.price * (1 - (item.discount || 0) / 100)).toFixed(2)}
                </p>
                {item.discount > 0 && (
                  <p className="text-sm text-green-600">{item.discount}% off</p>
                )}

                {/* Quantity controls */}
                <div className="flex items-center gap-2 mt-2">
                  <button
                    onClick={() => handleQuantityChange(item, -1)}
                    disabled={item.quantity <= 1}
                    className={`w-7 h-7 rounded-full border flex items-center justify-center transition-colors
                      ${item.quantity <= 1
                        ? 'border-gray-200 text-gray-300 cursor-not-allowed bg-gray-50'
                        : 'border-gray-300 text-gray-600 hover:bg-gray-100 cursor-pointer'}`}
                  >
                    <Minus size={12} />
                  </button>
                  <span className="text-sm font-semibold w-6 text-center">
                    {item.quantity || 1}
                  </span>
                  <button
                    onClick={() => handleQuantityChange(item, 1)}
                    className="w-7 h-7 rounded-full border border-gray-300 text-gray-600 flex items-center justify-center hover:bg-gray-100 transition-colors cursor-pointer"
                  >
                    <Plus size={12} />
                  </button>
                  <p className="text-sm text-gray-500 ml-1">
                    Subtotal: R{(item.price * (1 - (item.discount || 0) / 100) * (item.quantity || 1)).toFixed(2)}
                  </p>
                </div>
              </div>

              <button
                onClick={() => handleDelete(item)}
                className="text-red-500 hover:text-red-700 transition-colors flex items-center gap-1"
              >
                <Trash2 size={18} /> Delete
              </button>
            </div>
          ))}

          <div className="border-t pt-4 mt-2">
            <p className="text-xl font-bold text-right">
              Total: R{cartItems.reduce((sum, item) =>
                sum + (item.price * (1 - (item.discount || 0) / 100) * (item.quantity || 1)), 0
              ).toFixed(2)}
            </p>
          </div>
        </div>
      )}

      <button className="underline cursor-pointer" onClick={() => setShowPayment(true)}>
        Proceed to Checkout
      </button>

      {showPayment && (
        <PaymentGateway
          cartItems={cartItems}
          onClose={() => setShowPayment(false)}
          onSuccess={(items, type) => {
            console.log("Payment done:", type, items);
            setCartItems([]);
            setShowPayment(false);
          }}
        />
      )}
    </div>
  )
}

export default Cart
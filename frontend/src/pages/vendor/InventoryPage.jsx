import { useState } from "react"
import AddProduct from "../../pages/vendor/features/AddProducts"
import ManageInventory from "./features/ManageInventory"
import ManageOrders from "./features/ManageOrders"
import AnalyticsDashboard from "./features/AnalysicDashboard"
import { LayoutGrid, Plus, ShoppingBag, BarChart2 } from "lucide-react"

const NAV_ITEMS = [
  { key: 'manageInventory', label: 'Inventory', icon: LayoutGrid },
  { key: 'addProduct', label: 'Add Product', icon: Plus },
  { key: 'orders', label: 'Orders', icon: ShoppingBag },
  { key: 'analys', label: 'Analytics', icon: BarChart2 },
]

const InventoryPage = () => {
  const [handleSection, setHandleSection] = useState('manageInventory')

  const renderSection = () => {
    switch (handleSection) {
      case 'manageInventory': return <ManageInventory />
      case 'addProduct': return <AddProduct />
      case 'orders': return <ManageOrders />
      case 'analys': return <AnalyticsDashboard />
      default: return <ManageInventory />
    }
  }

  const active = NAV_ITEMS.find(n => n.key === handleSection)

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">

      {/* Top header */}
      <header className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between sticky top-0 z-40 shadow-sm">
        <div>
          <h1 className="text-lg font-bold text-gray-900">Vendor Dashboard</h1>
          <p className="text-xs text-gray-400">{active?.label}</p>
        </div>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setHandleSection(key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all
                ${handleSection === key
                  ? 'bg-gray-900 text-white'
                  : 'text-gray-500 hover:bg-gray-100 hover:text-gray-800'}`}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
        </nav>
      </header>

      {/* Page content */}
      <main className="flex-1 pb-24 md:pb-6">
        {renderSection()}
      </main>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-100 flex items-center justify-around px-2 py-2 shadow-lg">
        {NAV_ITEMS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setHandleSection(key)}
            className={`flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-xl transition-all
              ${handleSection === key ? 'text-gray-900' : 'text-gray-400 hover:text-gray-600'}`}
          >
            <div className={`p-1.5 rounded-xl transition-all ${handleSection === key ? 'bg-gray-900' : ''}`}>
              <Icon size={18} className={handleSection === key ? 'text-white' : ''} />
            </div>
            <span className="text-xs font-medium">{label}</span>
          </button>
        ))}
      </nav>

    </div>
  )
}

export default InventoryPage
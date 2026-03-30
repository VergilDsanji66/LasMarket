import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'

import { AuthProvider } from './contexts/AuthContext.jsx'

import './index.css'
import App from './App.jsx'
import Login from './pages/auth/Login.jsx'
import Signup from './pages/auth/Signup.jsx'
import ForgotPassword from './pages/auth/ForgotPassword.jsx'
import InventoryPage from './pages/vendor/InventoryPage.jsx'
import Cart from './pages/users/Cart.jsx'
import Orders from './pages/vendor/features/Orders.jsx'
import Store from './pages/StorePage.jsx'
import Profile from './pages/users/Profile.jsx'

const router = createBrowserRouter([
  // Pages WITHOUT navbar
  { path: 'login', element: <Login /> },
  { path: 'signup', element: <Signup /> },
  { path: 'forgot-password', element: <ForgotPassword /> },

  // Pages WITH navbar
  {
    path: "/",
    element: <App />,
    children: [
      { index: true, element: <Store /> },
      { path: 'vendor/inventory', element: <InventoryPage /> },
      { path: 'cart', element: <Cart /> },
      { path: 'orders', element: <Orders /> },
      { path: 'profile', element: <Profile /> },
    ]
  }
])
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </StrictMode>,
)
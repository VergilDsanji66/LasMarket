import { addDoc, collection, collectionGroup, deleteDoc, doc, getDoc, getDocs, query, updateDoc, where } from "firebase/firestore"
import { db } from "../firebaseConfig"
import { getAllProducts } from "./user"


export async function addProducts(uid, productData) {
    try {
        const inventoryRef = collection(db, 'users', uid, 'inventory')

        const docRef = await addDoc(inventoryRef, {
            ...productData,
            stock: Number(productData.stock) || 0,
            price: Number(productData.price) || 0,
            cost: Number(productData.cost) || 0,
            discount: Number(productData.discount) || 0,
            imageUrl: productData.imageUrl,
            status: 'active',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        })

        return {
            id: docRef.id,
            ...productData,
            createdAt: new Date(),
        }
    } catch (error) {
        console.error('Error adding product: ', error)
        throw new Error(`Failed to add product: ${error.message}`)
    }
}

export async function getProducts(uid) {
    try {
        const querySnapshot = await getDocs(collection(db, 'users', uid, 'inventory'))

        const products = []
        querySnapshot.forEach((doc) => {
            products.push({
                id: doc.id,
                ...doc.data(),
            })
        })
        return products
    } catch (error) {
        console.error('Error fetching products: ', error)
        throw new Error(`Failed to fetch products: ${error.message}`)
    }
}

export async function updateProduct(uid, updatedProduct) {
    if (!updatedProduct.id) {
        throw new Error("Product not found")
    }

    const productRef = doc(db, 'users', uid, 'inventory', updatedProduct.id)

    try {
        const productSnap = await getDoc(productRef)
        if (!productSnap.exists()) {
            throw new Error("Product not found")
        }

        const { id, ...dataWithoutId } = updatedProduct

        const updatedData = {
            ...dataWithoutId,
            stock: Number(updatedProduct.stock) || 0,
            discount: Number(updatedProduct.discount) || 0,
            price: Number(updatedProduct.price) || 0,
            cost: Number(updatedProduct.cost) || 0,
            imageUrl: updatedProduct.imageUrl,
            updatedAt: new Date().toISOString(),
        }

        await updateDoc(productRef, updatedData)

        return {
            id,
            ...updatedData,
        }
    } catch (error) {
        console.error('Error updating product: ', error)
        throw new Error(`Failed to update product: ${error.message}`)
    }
}

export async function deleteProduct(uid, productId) {
    try {
        const productRef = doc(db, 'users', uid, 'inventory', productId)
        await deleteDoc(productRef)
        return { success: true, message: 'Product deleted successfully', productId }
    } catch (error) {
        console.error('Error deleting product: ', error)
        return { success: false, error: error.message, productId }
    }
}

export async function deleteWithConfirmation(uid, productId) {
    if (window.confirm("Are you sure you want to delete this product?")) {
        return await deleteProduct(uid, productId)
    }

    return { 
        success: false, 
        cancelled: true,
        message: "Deletion cancelled" 
    };
}

export async function deleteWithCustomModal(showModal, uid, productId, productName) {
    const confirmed = await showModal({
        title: "Delete Product",
        message: `Are you sure you want to delete "${productName}"?`,
        confirmText: "Delete",
        cancelText: "Cancel",
        type: "danger"
    });

    if (confirmed) {
        return await deleteProduct(uid, productId);
    }
    
    return { 
        success: false, 
        cancelled: true 
    };
}

export async function getAllOrders() {
  try {
    const orderRef = collectionGroup(db, 'orders')
    const querySnapshot = await getDocs(orderRef)

    const allOrders = {}

    querySnapshot.forEach((doc) => {
      const data = doc.data()
      const uid = doc.ref.parent.parent.id

      if (!allOrders[uid]) {
        allOrders[uid] = []
      }

      allOrders[uid].push({
        id: doc.id,
        ...data,
        uid,
        orderAt: data.orderAt?.toDate?.() || (data.orderAt ? new Date(data.orderAt) : null),
        updatedAt: data.updatedAt?.toDate?.() || (data.updatedAt ? new Date(data.updatedAt) : null)
      })
    })

    return allOrders

  } catch (error) {
    console.error('getAllOrders error:', error)
    return {}
  }
}

export async function updateOrderStatus(uid, orderId, newStatus) {
    try {
        const orderRef = doc(db, 'users', uid, 'orders', orderId)
        console.log("Full path:", orderRef.path)
        
        await updateDoc(orderRef, {
            status: newStatus,
            updatedAt: new Date().toISOString()
        })

        return { 
            id: orderId, 
            status: newStatus, 
            updatedAt: new Date().toISOString() 
        }
    } catch (error) {
        console.error('Error updating order status:', error)
        throw new Error(`Failed to update order status: ${error.message}`)
    }
}

export async function getAnalyticData() {
    try {
        const allProductsRaw = await getAllProducts({ pageSize: 1000 })
        const allProducts = Array.isArray(allProductsRaw?.products) ? allProductsRaw.products : []

        const totalProducts = allProducts.length
        const activeProducts = allProducts.filter(p => p.status === 'active').length
        const lowStockProducts = allProducts.filter(p => p.stock <= 5 && p.stock > 0).length
        const outOfStockProducts = allProducts.filter(p => p.stock === 0).length

        const Orders = await getAllOrders()
        const allOrders = Object.values(Orders).flat()
        const totalOrders = allOrders.length
        const totalRevenue = allOrders.reduce((sum, order) => sum + (Number(order.soldAt) || 0), 0)
        const totalCost = allOrders.reduce((sum, order) => sum + (Number(order.cost) || 0), 0)
        const totalCustomers = Object.keys(allOrders).length

        const statusBreakdown = {}
        allOrders.forEach(order => {
            statusBreakdown[order.status] = (statusBreakdown[order.status] || 0) + 1
        })

        const popularProducts = {}
        allOrders.forEach(order => {
            if (order.productName) {
                popularProducts[order.productName] = (popularProducts[order.productName] || 0) + 1
            }
        })

        return {
            totalProducts,
            activeProducts,
            lowStockProducts,
            outOfStockProducts,
            totalOrders,
            totalRevenue,
            totalCost,
            totalCustomers,
            statusBreakdown,
            popularProducts,
            allOrders,
        }
    } catch (error) {
        console.error('Error fetching analytic data: ', error)
        throw new Error(`Failed to fetch analytic data: ${error.message}`)
    }
}
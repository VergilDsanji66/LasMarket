import { collectionGroup, getDocs, query, limit, startAfter, orderBy, where, collection, addDoc, updateDoc, deleteDoc, doc } from "firebase/firestore";
import { db } from "../firebaseConfig";

export async function getFilteredProducts(filters = {}, pagination = {}) {
    const { pageSize = 10, lastVisible = null } = pagination;
    const { category, minPrice, maxPrice, status } = filters;
    
    try {
        const productsRef = collectionGroup(db, "inventory");
        
        const constraints = [];
        
        if (category) {
            constraints.push(where("category", "==", category));
        }
        
        if (minPrice !== undefined && minPrice !== '') {
            constraints.push(where("price", ">=", Number(minPrice)));
        }
        
        if (maxPrice !== undefined && maxPrice !== '') {
            constraints.push(where("price", "<=", Number(maxPrice)));
        }
        
        if (status) {
            constraints.push(where("status", "==", status));
        }
        
        constraints.push(orderBy("createdAt", "desc"));
        constraints.push(limit(pageSize));
        
        if (lastVisible) {
            constraints.push(startAfter(lastVisible));
        }
        
        const q = query(productsRef, ...constraints);
        const querySnapshot = await getDocs(q);
        
        const lastVisibleDoc = querySnapshot.docs[querySnapshot.docs.length - 1];
        
        const products = [];
        querySnapshot.forEach((doc) => {
            products.push({
                id: doc.id,
                userId: doc.ref.parent.parent?.id,
                ...doc.data(),
                createdAt: doc.data().createdAt?.toDate?.() || doc.data().createdAt,
                updatedAt: doc.data().updatedAt?.toDate?.() || doc.data().updatedAt
            });
        });
        
        return {
            products,
            lastVisible: lastVisibleDoc,
            hasMore: querySnapshot.docs.length === pageSize
        };
        
    } catch (error) {
        console.error('Error fetching filtered products:', error);
        return {
            products: [],
            lastVisible: null,
            hasMore: false,
            error: error.message
        };
    }
}

export async function getAllProducts(options = {}) {
    const { pageSize = 10, lastVisible = null } = options;
    
    try {
        const productsRef = collectionGroup(db, "inventory");
        
        let q = query(
            productsRef,
            orderBy("createdAt", "desc"),
            limit(pageSize)
        );
        
        if (lastVisible) {
            q = query(q, startAfter(lastVisible));
        }
        
        const querySnapshot = await getDocs(q);
        
        const lastVisibleDoc = querySnapshot.docs[querySnapshot.docs.length - 1];
        
        const products = [];
        querySnapshot.forEach((doc) => {
            products.push({
                id: doc.id,
                ...doc.data(),
                userId: doc.ref.parent.parent?.id
            });
        });
        
        return {
            products,
            lastVisible: lastVisibleDoc,
            hasMore: querySnapshot.docs.length === pageSize
        };
        
    } catch (error) {
        console.error('Error fetching all products:', error);
        return {
            products: [],
            lastVisible: null,
            hasMore: false,
            error: error.message
        };
    }
}

export async function addToCart(uid, productData) {
    try {
        const cartRef = collection(db, 'users', uid, 'cart')
        const now = new Date()

        const q = query(cartRef, where("productName", "==", productData.productName))
        const querySnapshot = await getDocs(q)

        if (!querySnapshot.empty) {
            const existingDoc = querySnapshot.docs[0]
            const existingData = existingDoc.data()
            const newQuantity = (existingData.quantity || 1) + (productData.quantity || 1)

            await updateDoc(doc(cartRef, existingDoc.id), {
                quantity: newQuantity,
                updatedAt: now
            })

            return existingDoc.id
        } else {
            const { id, ...dataWithoutId } = productData
            const newCartItem = {
                ...dataWithoutId,
                uid,
                quantity: productData.quantity || 1,
                AddedAt: now,
                updatedAt: now
            }
            const docRef = await addDoc(cartRef, newCartItem)
            return docRef.id
        }
    } catch (error) {
        console.log("Failed to add to cart", error)
        return null
    }
}

export async function updateCartQuantity(uid, itemId, newQuantity) {
    try {
        const cartRef = doc(db, 'users', uid, 'cart', itemId)
        await updateDoc(cartRef, {
            quantity: Math.max(1, newQuantity),
            updatedAt: new Date()
        })
        return true
    } catch (error) {
        console.log("Failed to update cart quantity", error)
        return false
    }
}

export async function getCart(uid) {
    try {
        const cartRef = collection(db, 'users', uid, 'cart')

        const cartSnap = await getDocs(cartRef)
        const products = []
        cartSnap.forEach((doc) => {
            products.push({
                id: doc.id,
                ...doc.data()
            })
        })
        return products
    } catch(error) {
        console.log("Getting Cart error:", error)
        throw error
    }
}

export async function RemoveFromCart(uid, itemId){
    try {
        const cartRef = doc(db, 'users', uid, 'cart', itemId)
        await deleteDoc(cartRef)
        console.log("Item removed from cart:", itemId)
        return true
    } catch (error) {
        console.log("Failed to remove from cart", error)
        return false
    }
}

export async function addToOrder(uid, productData) {
    try {
        const orderRef = collection(db, 'users', uid, 'orders')
        const { id, ...dataWithoutId } = productData

        const quantity = productData.quantity || 1
        const price = Number(productData.price) || 0
        const discount = Number(productData.discount) || 0
        const soldAt = price * (1 - discount / 100) * quantity

        let costPerUnit = 0
        try {
            const inventoryRef = collection(db, 'users', uid, 'inventory')
            const q = query(inventoryRef, where("productName", "==", productData.productName))
            const snap = await getDocs(q)
            if (!snap.empty) {
                costPerUnit = Number(snap.docs[0].data().cost) || 0
            }
        } catch (err) {
            console.warn("Could not fetch cost from inventory:", err)
        }

        const cost = costPerUnit * quantity

        const docRef = await addDoc(orderRef, {
            ...dataWithoutId,
            uid,
            status: "pending",
            cost,
            soldAt,
            orderAt: new Date(),
            updatedAt: new Date()
        })

        return docRef.id
    } catch(err) {
        console.log("Failed to add to order", err)
        throw err
    }
}

export async function updateOrder(uid, productName) {
    const orderRef = collection(db, 'users', uid, 'orders')
    const q = query(orderRef, where("productName", "==", productName))
    const snap = await getDocs(q)
    if (!snap.empty) {
        await updateDoc(doc(orderRef, snap.docs[0].id), {
            updatedAt: new Date()
        })
        return true
    }
}

export async function getUserOrders(uid) {
    try {
        const orderRef = collection(db, 'users', uid, 'orders')
        const snap = await getDocs(orderRef)
        const orders = []
        snap.forEach((doc) => {
            orders.push({
                id: doc.id,
                ...doc.data(),
                orderAt: doc.data().orderAt?.toDate?.() || (doc.data().orderAt ? new Date(doc.data().orderAt) : null),
                updatedAt: doc.data().updatedAt?.toDate?.() || (doc.data().updatedAt ? new Date(doc.data().updatedAt) : null),
            })
        })
        return orders
    } catch (error) {
        console.log("Failed to get user orders", error)
        throw error
    }
}

export async function cancelOrder(uid, orderId) {
    try {
        const orderRef = doc(db, 'users', uid, 'orders', orderId)
        await updateDoc(orderRef, {
            status: "cancelled",
            updatedAt: new Date()
        })
        return true
    } catch (error) {
        console.log("Failed to cancel order", error)
        return false
    }
}
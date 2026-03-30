import { useEffect, useState } from "react";
import { auth } from "../../../firebase/firebaseConfig";
import { getProducts, deleteWithConfirmation } from "../../../firebase/services/vendor";
import { Pen, Trash2, Package, AlertTriangle, XCircle, CheckCircle, Search, X } from "lucide-react";
import UpdateProduct from "./UpdateProduct";

const FILTERS = [
    { key: 'all', label: 'All Products' },
    { key: 'active', label: 'Active' },
    { key: 'lowStock', label: 'Low Stock' },
    { key: 'outOfStock', label: 'Out of Stock' },
];

const StockBadge = ({ stock }) => {
    if (stock === 0) return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-600">
            <XCircle size={10} /> Out of Stock
        </span>
    );
    if (stock <= 5) return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-600">
            <AlertTriangle size={10} /> Low Stock
        </span>
    );
    return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle size={10} /> In Stock
        </span>
    );
};

const ManageInventory = () => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [filter, setFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [editingProduct, setEditingProduct] = useState(null);
    const [showEditModal, setShowEditModal] = useState(false);
    const [deletingId, setDeletingId] = useState(null);

    useEffect(() => {
        fetchProducts();
    }, [filter]);

    const fetchProducts = async () => {
        setLoading(true);
        setError(null);
        try {
            const user = auth.currentUser;
            if (!user) {
                setError('Only Admin can access this section.');
                return;
            }

            let productsData = await getProducts(user.uid);

            if (filter === 'lowStock') productsData = productsData.filter(p => p.stock <= 5 && p.stock > 0);
            else if (filter === 'outOfStock') productsData = productsData.filter(p => p.stock === 0);
            else if (filter === 'active') productsData = productsData.filter(p => p.status === 'active');

            setProducts(productsData);
        } catch (err) {
            setError('Failed to fetch products. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleEditClick = (product) => {
        setEditingProduct(product);
        setShowEditModal(true);
    };

    const handleCloseModal = () => {
        setShowEditModal(false);
        setEditingProduct(null);
    };

    const handleUpdateSuccess = (updatedProduct) => {
        setProducts(products.map(p => p.id === updatedProduct.id ? updatedProduct : p));
        handleCloseModal();
    };

    const handleDelete = async (product) => {
        const user = auth.currentUser;
        if (!user) return;
        setDeletingId(product.id);
        const result = await deleteWithConfirmation(user.uid, product.id, product.productName);
        if (result?.success) setProducts(products.filter(p => p.id !== product.id));
        setDeletingId(null);
    };

    const filtered = products.filter(p =>
        p.productName?.toLowerCase().includes(search.toLowerCase()) ||
        p.category?.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="p-6 max-w-7xl mx-auto">

            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Inventory</h1>
                    <p className="text-sm text-gray-500 mt-1">{filtered.length} products</p>
                </div>

                {/* Search */}
                <div className="relative">
                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search products..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-900 w-64"
                    />
                    {search && (
                        <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                            <X size={14} />
                        </button>
                    )}
                </div>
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
                    </button>
                ))}
            </div>

            {/* Error */}
            {error && (
                <div className="bg-red-50 text-red-600 border border-red-100 rounded-xl px-4 py-3 text-sm mb-6">
                    {error}
                </div>
            )}

            {/* Loading */}
            {loading ? (
                <div className="flex items-center justify-center h-64 text-gray-400 text-sm">
                    Loading products...
                </div>
            ) : filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-gray-400 gap-3">
                    <Package size={36} className="text-gray-300" />
                    <p className="text-sm">No products found</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {filtered.map(product => (
                        <div key={product.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow">

                            {/* Image */}
                            <div className="relative w-full h-44 bg-gray-50">
                                {product.imageUrl ? (
                                    <img
                                        src={product.imageUrl}
                                        alt={product.productName}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                        <Package size={32} className="text-gray-300" />
                                    </div>
                                )}
                                {/* Discount badge */}
                                {product.discount > 0 && (
                                    <span className="absolute top-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                                        -{product.discount}%
                                    </span>
                                )}
                            </div>

                            {/* Content */}
                            <div className="p-4 space-y-3">
                                <div>
                                    <h3 className="font-semibold text-gray-800 text-sm leading-tight truncate">{product.productName}</h3>
                                    <p className="text-xs text-gray-400 mt-0.5">{product.category}</p>
                                </div>

                                {/* Price row */}
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-lg font-bold text-gray-900">R{Number(product.price).toFixed(2)}</p>
                                        {product.cost > 0 && (
                                            <p className="text-xs text-gray-400">Cost: R{Number(product.cost).toFixed(2)}</p>
                                        )}
                                    </div>
                                    <StockBadge stock={product.stock} />
                                </div>

                                {/* Stock count */}
                                <div className="flex items-center justify-between text-xs text-gray-500">
                                    <span>{product.stock} units left</span>
                                    <span className={`font-medium px-2 py-0.5 rounded-full text-xs
                                        ${product.status === 'active' ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-500'}`}>
                                        {product.status}
                                    </span>
                                </div>

                                {/* Actions */}
                                <div className="flex gap-2 pt-1">
                                    <button
                                        onClick={() => handleEditClick(product)}
                                        className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                                    >
                                        <Pen size={13} /> Edit
                                    </button>
                                    <button
                                        onClick={() => handleDelete(product)}
                                        disabled={deletingId === product.id}
                                        className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold bg-red-50 text-red-500 hover:bg-red-100 transition-colors disabled:opacity-50"
                                    >
                                        <Trash2 size={13} />
                                        {deletingId === product.id ? 'Deleting...' : 'Delete'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Edit Modal */}
            {showEditModal && editingProduct && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between p-5 border-b border-gray-100">
                            <h3 className="font-bold text-gray-800">Edit Product</h3>
                            <button onClick={handleCloseModal} className="p-2 rounded-xl hover:bg-gray-100 transition-colors">
                                <X size={18} className="text-gray-500" />
                            </button>
                        </div>
                        <div className="p-5">
                            <UpdateProduct
                                product={editingProduct}
                                onUpdate={handleUpdateSuccess}
                                onCancel={handleCloseModal}
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ManageInventory;
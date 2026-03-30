import { useState } from "react";
import { auth } from "../../../firebase/firebaseConfig";
import { updateProduct } from "../../../firebase/services/vendor";
import { Package, Banknote, FileText, Hash, Layers, Percent, Link, AlertCircle, Minus, Plus } from "lucide-react";

const UpdateProduct = ({ product, onUpdate, onCancel }) => {
    const [formData, setFormData] = useState({
        productName: product.productName || '',
        price: product.price || 0,
        cost: product.cost || 0,
        description: product.description || '',
        stock: product.stock || 0,
        category: product.category || '',
        discount: product.discount || 0,
        imageUrl: product.imageUrl || '',
        status: product.status || 'active'
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const handleChange = (e) => {
        const { name, value, type } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'number' ? (value === '' ? '' : Number(value)) : value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            const user = auth.currentUser;
            if (!user) throw new Error('You must be logged in');
            const updateData = {
                id: product.id,
                ...formData,
                price: Number(formData.price),
                cost: Number(formData.cost),
                stock: Number(formData.stock),
                discount: Number(formData.discount) || 0
            };
            const updatedProduct = await updateProduct(user.uid, updateData);
            if (onUpdate) onUpdate(updatedProduct);
        } catch (err) {
            setError(err.message || 'Failed to update product.');
        } finally {
            setLoading(false);
        }
    };

    const handleQuickStockUpdate = async (newStock) => {
        try {
            const user = auth.currentUser;
            const updatedProduct = await updateProduct(user.uid, { id: product.id, stock: newStock });
            setFormData(prev => ({ ...prev, stock: newStock }));
            if (onUpdate) onUpdate(updatedProduct);
        } catch (err) {
            setError('Failed to update stock: ' + err.message);
        }
    };

    const inputClass = "w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-700 placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all";
    const labelClass = "text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1.5 mb-1";

    return (
        <form onSubmit={handleSubmit} className="space-y-5">

            {error && (
                <div className="flex items-center gap-2 bg-red-50 border border-red-100 text-red-600 rounded-xl px-4 py-3 text-sm">
                    <AlertCircle size={15} className="shrink-0" /> {error}
                </div>
            )}

            {/* Image preview */}
            {formData.imageUrl && (
                <div className="flex items-center gap-4 bg-gray-50 rounded-2xl p-3">
                    <img
                        src={formData.imageUrl}
                        alt="Preview"
                        className="w-16 h-16 object-cover rounded-xl border border-gray-200"
                    />
                    <div>
                        <p className="text-sm font-semibold text-gray-700">{formData.productName || 'Product'}</p>
                        <p className="text-xs text-gray-400">{formData.category}</p>
                    </div>
                </div>
            )}

            {/* Basic Info */}
            <div className="space-y-4">
                <div>
                    <label className={labelClass}><Package size={11} /> Product Name <span className="text-red-400">*</span></label>
                    <input name="productName" value={formData.productName} onChange={handleChange} placeholder="Product name" required className={inputClass} />
                </div>

                <div>
                    <label className={labelClass}><FileText size={11} /> Description</label>
                    <textarea name="description" value={formData.description} onChange={handleChange} placeholder="Product description..." rows={3} className={`${inputClass} resize-none`} />
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className={labelClass}><Layers size={11} /> Category</label>
                        <input name="category" value={formData.category} onChange={handleChange} placeholder="e.g. Electronics" className={inputClass} />
                    </div>
                    <div>
                        <label className={labelClass}>Status</label>
                        <select name="status" value={formData.status} onChange={handleChange} className={inputClass}>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                            <option value="archived">Archived</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Pricing */}
            <div className="bg-gray-50 rounded-2xl p-4 space-y-3">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">Pricing (ZAR)</p>
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className={labelClass}><Banknote size={11} /> Cost Price</label>
                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">R</span>
                            <input type="number" name="cost" value={formData.cost} onChange={handleChange} placeholder="0.00" min="0" step="0.01" className={`${inputClass} pl-7`} />
                        </div>
                    </div>
                    <div>
                        <label className={labelClass}><Banknote size={11} /> Selling Price <span className="text-red-400">*</span></label>
                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">R</span>
                            <input type="number" name="price" value={formData.price} onChange={handleChange} placeholder="0.00" required min="0" step="0.01" className={`${inputClass} pl-7`} />
                        </div>
                    </div>
                </div>
                <div>
                    <label className={labelClass}><Percent size={11} /> Discount</label>
                    <div className="relative">
                        <input type="number" name="discount" value={formData.discount} onChange={handleChange} placeholder="0" min="0" max="100" className={`${inputClass} pr-8`} />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">%</span>
                    </div>
                </div>

                {/* Margin */}
                {formData.cost > 0 && formData.price > 0 && (
                    <div className="grid grid-cols-3 gap-2 pt-1">
                        {[
                            { label: 'Cost', value: `R${Number(formData.cost).toFixed(2)}` },
                            { label: 'Price', value: `R${Number(formData.price).toFixed(2)}` },
                            { label: 'Margin', value: `R${(Number(formData.price) - Number(formData.cost)).toFixed(2)}`, highlight: true, positive: formData.price > formData.cost },
                        ].map(item => (
                            <div key={item.label} className="bg-white rounded-xl p-2.5 text-center border border-gray-100">
                                <p className="text-xs text-gray-400">{item.label}</p>
                                <p className={`text-sm font-bold mt-0.5 ${item.highlight ? (item.positive ? 'text-emerald-600' : 'text-red-500') : 'text-gray-700'}`}>
                                    {item.value}
                                </p>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Stock */}
            <div className="bg-gray-50 rounded-2xl p-4 space-y-3">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">Stock Management</p>
                <div>
                    <label className={labelClass}><Hash size={11} /> Stock Count <span className="text-red-400">*</span></label>
                    <div className="flex items-center gap-2">
                        <button type="button" onClick={() => setFormData(p => ({ ...p, stock: Math.max(0, p.stock - 1) }))}
                            className="p-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-100 transition-colors">
                            <Minus size={14} className="text-gray-600" />
                        </button>
                        <input type="number" name="stock" value={formData.stock} onChange={handleChange} required min="0"
                            className={`${inputClass} text-center font-bold text-lg`} />
                        <button type="button" onClick={() => setFormData(p => ({ ...p, stock: p.stock + 1 }))}
                            className="p-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-100 transition-colors">
                            <Plus size={14} className="text-gray-600" />
                        </button>
                    </div>
                </div>

                {/* Quick stock buttons */}
                <div className="flex gap-2">
                    <button type="button" onClick={() => handleQuickStockUpdate(0)}
                        className="flex-1 py-2 rounded-xl text-xs font-semibold bg-red-50 text-red-500 hover:bg-red-100 transition-colors border border-red-100">
                        Mark Out of Stock
                    </button>
                    <button type="button" onClick={() => handleQuickStockUpdate(10)}
                        className="flex-1 py-2 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors border border-emerald-100">
                        Restock +10
                    </button>
                    <button type="button" onClick={() => handleQuickStockUpdate(formData.stock + 50)}
                        className="flex-1 py-2 rounded-xl text-xs font-semibold bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors border border-blue-100">
                        Restock +50
                    </button>
                </div>
            </div>

            {/* Image URL */}
            <div>
                <label className={labelClass}><Link size={11} /> Image URL</label>
                <input name="imageUrl" value={formData.imageUrl} onChange={handleChange} placeholder="https://example.com/image.jpg" className={inputClass} />
            </div>

            {/* Footer actions */}
            <div className="flex gap-3 pt-2">
                <button type="button" onClick={onCancel}
                    className="flex-1 py-3 rounded-2xl text-sm font-semibold border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors">
                    Cancel
                </button>
                <button type="submit" disabled={loading}
                    className={`flex-1 py-3 rounded-2xl text-sm font-bold text-white transition-all
                        ${loading ? 'bg-gray-300 cursor-not-allowed' : 'bg-gray-900 hover:bg-gray-700 active:scale-95'}`}>
                    {loading ? 'Updating...' : 'Save Changes'}
                </button>
            </div>
        </form>
    );
};

export default UpdateProduct;
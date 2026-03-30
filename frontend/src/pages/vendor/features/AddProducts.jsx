import { useState } from "react";
import { auth } from "../../../firebase/firebaseConfig";
import { addProducts } from "../../../firebase/services/vendor";
import { Package, Tag, FileText, Hash, Layers, Percent, Link, Upload, X, CheckCircle, AlertCircle, Banknote } from "lucide-react";

const InputField = ({ icon: Icon, label, name, type = "text", placeholder, required, min, max, step, textarea, formData, onChange }) => (
    <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1.5">
            <Icon size={12} />
            {label} {required && <span className="text-red-400">*</span>}
        </label>
        {textarea ? (
            <textarea
                name={name}
                placeholder={placeholder}
                value={formData[name]}
                onChange={onChange}
                rows={3}
                className="border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-700 placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent resize-none transition-all"
            />
        ) : (
            <div className="relative">
                {(name === 'price' || name === 'cost') && (
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">R</span>
                )}
                {name === 'discount' && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">%</span>
                )}
                <input
                    type={type}
                    name={name}
                    placeholder={placeholder}
                    value={formData[name]}
                    onChange={onChange}
                    required={required}
                    min={min}
                    max={max}
                    step={step}
                    className={`w-full border border-gray-200 rounded-xl py-3 text-sm text-gray-700 placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all
                        ${(name === 'price' || name === 'cost') ? 'pl-7 pr-4' : name === 'discount' ? 'pl-4 pr-8' : 'px-4'}`}
                />
            </div>
        )}
    </div>
);

const AddProducts = () => {
    const [formData, setFormData] = useState({
        productName: '',
        price: '',
        cost: '',
        description: '',
        stock: '',
        category: '',
        discount: '',
        imageUrl: ''
    });

    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState('');
    const [uploading, setUploading] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(false);

    const handleInputChange = (e) => {
        const { name, value, type } = e.target;
        setFormData((prevData) => ({
            ...prevData,
            [name]: type === 'number' ? (value === '' ? '' : Number(value)) : value
        }));
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (!file.type.startsWith('image/')) {
                setError('Please select an image file');
                return;
            }
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
            setError(null);
        }
    };

    const uploadImageToCloudinary = async (file) => {
        const imgData = new FormData();
        imgData.append('file', file);
        imgData.append('upload_preset', 'ml_default');
        imgData.append('cloud_name', 'daebqt8pr');
        try {
            setUploading(true);
            const res = await fetch('https://api.cloudinary.com/v1_1/daebqt8pr/image/upload', {
                method: 'POST',
                body: imgData
            });
            if (!res.ok) throw new Error('Upload failed');
            const data = await res.json();
            return data.secure_url;
        } catch (error) {
            throw new Error('Failed to upload image');
        } finally {
            setUploading(false);
        }
    };

    const handleProductSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError("");
        setSuccess(false);

        if (!formData.productName || !formData.price || !formData.stock || !formData.category) {
            setError("Please fill in all required fields.");
            setLoading(false);
            return;
        }

        const currentUser = auth.currentUser;
        if (!currentUser) {
            setError("You must be logged in to add products.");
            setLoading(false);
            return;
        }

        try {
            let imageUrl = formData.imageUrl;
            if (imageFile) imageUrl = await uploadImageToCloudinary(imageFile);

            await addProducts(currentUser.uid, {
                productName: formData.productName,
                price: Number(formData.price),
                cost: Number(formData.cost),
                description: formData.description || '',
                stock: Number(formData.stock),
                category: formData.category,
                discount: Number(formData.discount) || 0,
                imageUrl: imageUrl || ''
            });

            setSuccess(true);
            setFormData({ productName: '', price: '', cost: '', description: '', stock: '', category: '', discount: '', imageUrl: '' });
            setImageFile(null);
            setImagePreview('');
            setTimeout(() => setSuccess(false), 3000);
        } catch (err) {
            setError(err.message || "Failed to add product. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="max-w-2xl mx-auto">

                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-2xl font-bold text-gray-900">Add New Product</h1>
                    <p className="text-sm text-gray-500 mt-1">Fill in the details to list a new product</p>
                </div>

                {/* Alerts */}
                {error && (
                    <div className="flex items-center gap-3 bg-red-50 border border-red-100 text-red-600 rounded-xl px-4 py-3 mb-6 text-sm">
                        <AlertCircle size={16} className="shrink-0" />
                        {error}
                    </div>
                )}
                {success && (
                    <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-100 text-emerald-600 rounded-xl px-4 py-3 mb-6 text-sm">
                        <CheckCircle size={16} className="shrink-0" />
                        Product added successfully!
                    </div>
                )}

                <form onSubmit={handleProductSubmit} className="space-y-6">

                    {/* Basic Info */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-4">
                        <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wide">Basic Info</h2>
                        <InputField
                            icon={Package}
                            label="Product Name"
                            name="productName"
                            placeholder="e.g. Wireless Headphones"
                            required
                            formData={formData}
                            onChange={handleInputChange}
                        />
                        <InputField
                            icon={FileText}
                            label="Description"
                            name="description"
                            placeholder="Describe the product..."
                            textarea
                            formData={formData}
                            onChange={handleInputChange}
                        />
                        <div className="grid grid-cols-2 gap-4">
                            <InputField
                                icon={Layers}
                                label="Category"
                                name="category"
                                placeholder="e.g. Electronics"
                                required
                                formData={formData}
                                onChange={handleInputChange}
                            />
                            <InputField
                                icon={Hash}
                                label="Stock"
                                name="stock"
                                type="number"
                                placeholder="0"
                                min="0"
                                required
                                formData={formData}
                                onChange={handleInputChange}
                            />
                        </div>
                    </div>

                    {/* Pricing */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-4">
                        <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wide">Pricing (ZAR)</h2>
                        <div className="grid grid-cols-2 gap-4">
                            <InputField
                                icon={Tag}
                                label="Cost Price"
                                name="cost"
                                type="number"
                                placeholder="0.00"
                                min="0"
                                step="0.01"
                                formData={formData}
                                onChange={handleInputChange}
                            />
                            <InputField
                                icon={Banknote}
                                label="Selling Price"
                                name="price"
                                type="number"
                                placeholder="0.00"
                                min="0"
                                step="0.01"
                                required
                                formData={formData}
                                onChange={handleInputChange}
                            />
                        </div>
                        <InputField
                            icon={Percent}
                            label="Discount"
                            name="discount"
                            type="number"
                            placeholder="0"
                            min="0"
                            max="100"
                            formData={formData}
                            onChange={handleInputChange}
                        />

                        {/* Margin preview */}
                        {formData.cost > 0 && formData.price > 0 && (
                            <div className="bg-gray-50 rounded-xl p-4 grid grid-cols-3 gap-4 text-center">
                                <div>
                                    <p className="text-xs text-gray-400 mb-1">Cost</p>
                                    <p className="text-sm font-bold text-gray-700">R{Number(formData.cost).toFixed(2)}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-400 mb-1">Selling Price</p>
                                    <p className="text-sm font-bold text-gray-700">R{Number(formData.price).toFixed(2)}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-400 mb-1">Margin</p>
                                    <p className={`text-sm font-bold ${formData.price > formData.cost ? 'text-emerald-600' : 'text-red-500'}`}>
                                        R{(Number(formData.price) - Number(formData.cost)).toFixed(2)}
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Image */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-4">
                        <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wide">Product Image</h2>

                        {/* Upload area */}
                        <label htmlFor="image-upload" className={`flex flex-col items-center justify-center gap-3 border-2 border-dashed rounded-xl p-8 cursor-pointer transition-all
                            ${imagePreview ? 'border-gray-200 bg-gray-50' : 'border-gray-200 hover:border-gray-400 hover:bg-gray-50'}`}>
                            {imagePreview ? (
                                <div className="relative">
                                    <img src={imagePreview} alt="Preview" className="w-32 h-32 object-cover rounded-xl" />
                                    <button
                                        type="button"
                                        onClick={(e) => { e.preventDefault(); setImagePreview(''); setImageFile(null); }}
                                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-0.5"
                                    >
                                        <X size={14} />
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <div className="p-3 bg-gray-100 rounded-xl">
                                        <Upload size={20} className="text-gray-400" />
                                    </div>
                                    <div className="text-center">
                                        <p className="text-sm font-medium text-gray-600">Click to upload image</p>
                                        <p className="text-xs text-gray-400 mt-1">PNG, JPG, WEBP supported</p>
                                    </div>
                                </>
                            )}
                            <input id="image-upload" type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                        </label>

                        <div className="flex items-center gap-3">
                            <div className="flex-1 h-px bg-gray-100" />
                            <span className="text-xs text-gray-400 font-medium">OR</span>
                            <div className="flex-1 h-px bg-gray-100" />
                        </div>

                        <div className="flex flex-col gap-1">
                            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1.5">
                                <Link size={12} /> Image URL
                            </label>
                            <input
                                type="url"
                                name="imageUrl"
                                placeholder="https://example.com/image.jpg"
                                value={formData.imageUrl}
                                onChange={handleInputChange}
                                className="border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-700 placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all"
                            />
                        </div>
                    </div>

                    {/* Submit */}
                    <button
                        type="submit"
                        disabled={loading || uploading}
                        className={`w-full py-4 rounded-2xl text-sm font-bold tracking-wide transition-all
                            ${loading || uploading
                                ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                : 'bg-gray-900 text-white hover:bg-gray-700 active:scale-95'}`}
                    >
                        {uploading ? "Uploading Image..." : loading ? "Adding Product..." : "Add Product"}
                    </button>

                </form>
            </div>
        </div>
    );
};

export default AddProducts;

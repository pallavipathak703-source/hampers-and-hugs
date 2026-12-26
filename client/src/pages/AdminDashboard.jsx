import React, { useState, useEffect } from 'react';
import { apiUrl } from '../utils/api';
import {
  Package,
  ShoppingBag,
  Settings,
  TrendingUp,
  Plus,
  Edit2,
  Trash2,
  LogOut,
  Search,
  CheckCircle2,
  X,
  MessageCircle,
  Save,
  Box,
  Tag,
  Inbox,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useConfig } from '../context/ConfigContext';
import { formatPrice } from '../utils/currency';
import MediaPlaceholder from '../components/MediaPlaceholder';
import {
  JEWELLERY_CATEGORIES,
  HAMPER_CATEGORIES,
  ACCESSORY_CATEGORIES,
} from '../data/catalog';

export default function AdminDashboard() {
  const { admin, token, logout } = useAuth();
  const { settings, fetchConfig } = useConfig();

  // Active Tab: 'overview' | 'products' | 'categories' | 'orders' | 'requests' | 'settings'
  const [activeTab, setActiveTab] = useState('overview');

  // Categories State
  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    group: 'Jewellery',
    description: '',
  });

  // Customisation & Bulk Requests State
  const [customRequests, setCustomRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(false);

  // Stats State
  const [stats, setStats] = useState({
    totalOrders: 0,
    pendingOrders: 0,
    processingOrders: 0,
    packedOrders: 0,
    shippedOrders: 0,
    deliveredOrders: 0,
    totalRevenue: 0,
  });

  // Products State
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [productTypeFilter, setProductTypeFilter] = useState('all');
  const [productSearch, setProductSearch] = useState('');
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  // Product Form State
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    price: 0,
    originalPrice: '',
    group: 'Gift Hampers',
    category: 'Birthday Hampers',
    isReadyMadeHamper: true,
    isBuilderItem: false,
    builderCategory: 'None',
    isPlaceholderPrice: true,
    supportsPersonalisation: false,
    personalisationNote: '',
    images: '',
    stock: 0,
    badge: 'New',
    itemsIncluded: '',
  });

  // Orders State
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');
  const [orderSearch, setOrderSearch] = useState('');
  const [selectedOrderDetails, setSelectedOrderDetails] = useState(null);

  // Settings State Form
  const [settingsForm, setSettingsForm] = useState({
    storeName: '',
    whatsappNumber: '',
    supportEmail: '',
    freeShippingThreshold: 1499,
    defaultShippingFee: 100,
    enableCod: false,
    packagingOptions: [],
  });
  const [settingsSaved, setSettingsSaved] = useState(false);

  // Fetch Dashboard Stats
  const fetchStats = async () => {
    try {
      const res = await fetch(apiUrl('/api/orders/stats/summary'), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats);
      }
    } catch (e) {
      console.error('Failed to load stats:', e);
    }
  };

  // Fetch Products
  const fetchProducts = async () => {
    setLoadingProducts(true);
    try {
      let url = '/api/products?limit=100';
      if (productTypeFilter === 'ready_made') url += '&type=ready_made';
      if (productTypeFilter === 'builder') url += '&type=builder';
      if (productSearch.trim()) url += `&search=${encodeURIComponent(productSearch.trim())}`;

      const res = await fetch(apiUrl(url));
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products || []);
      }
    } catch (e) {
      console.error('Failed to load products:', e);
    } finally {
      setLoadingProducts(false);
    }
  };

  // Fetch Orders
  const fetchOrders = async () => {
    setLoadingOrders(true);
    try {
      let url = '/api/orders?limit=100';
      if (orderStatusFilter !== 'All') url += `&status=${encodeURIComponent(orderStatusFilter)}`;
      if (orderSearch.trim()) url += `&search=${encodeURIComponent(orderSearch.trim())}`;

      const res = await fetch(apiUrl(url), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
      }
    } catch (e) {
      console.error('Failed to load orders:', e);
    } finally {
      setLoadingOrders(false);
    }
  };

  // Fetch Categories
  const fetchCategories = async () => {
    setLoadingCategories(true);
    try {
      const res = await fetch(apiUrl('/api/categories'));
      if (res.ok) {
        const data = await res.json();
        setCategories(data.categories || []);
      }
    } catch (e) {
      console.error('Failed to load categories:', e);
    } finally {
      setLoadingCategories(false);
    }
  };

  // Fetch Customisation Requests
  const fetchCustomRequests = async () => {
    setLoadingRequests(true);
    try {
      const res = await fetch(apiUrl('/api/custom-requests'), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setCustomRequests(data.requests || []);
      }
    } catch (e) {
      console.error('Failed to load custom requests:', e);
    } finally {
      setLoadingRequests(false);
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!categoryForm.name.trim()) return;
    try {
      const res = await fetch(apiUrl('/api/categories'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(categoryForm),
      });
      if (res.ok) {
        setCategoryForm({ name: '', group: 'Jewellery', description: '' });
        fetchCategories();
      } else {
        const err = await res.json();
        alert(err.message || 'Could not create category');
      }
    } catch {
      alert('Network error creating category');
    }
  };

  const handleDeleteCategory = async (catId) => {
    if (!window.confirm('Delete this category?')) return;
    try {
      const res = await fetch(apiUrl(`/api/categories/${catId}`), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) fetchCategories();
    } catch {
      alert('Failed to delete category');
    }
  };

  const handleUpdateRequestStatus = async (reqId, status) => {
    try {
      const res = await fetch(apiUrl(`/api/custom-requests/${reqId}`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        const data = await res.json();
        setCustomRequests((prev) =>
          prev.map((r) => (r._id === reqId ? data.request : r))
        );
      }
    } catch {
      alert('Failed to update request status');
    }
  };

  useEffect(() => {
    fetchStats();
    fetchCategories();
  }, [token]);

  useEffect(() => {
    if (activeTab === 'products') fetchProducts();
    if (activeTab === 'categories') fetchCategories();
    if (activeTab === 'orders') fetchOrders();
    if (activeTab === 'requests') fetchCustomRequests();
  }, [activeTab, productTypeFilter, productSearch, orderStatusFilter, orderSearch]);

  // Sync settings when loaded
  useEffect(() => {
    if (settings) {
      setSettingsForm({
        storeName: settings.storeName || 'Hampers & Hugs',
        whatsappNumber: settings.whatsappNumber || '',
        supportEmail: settings.supportEmail || 'hello@hampersandhugs.com',
        freeShippingThreshold: settings.freeShippingThreshold ?? 1499,
        defaultShippingFee: settings.defaultShippingFee ?? 100,
        enableCod: Boolean(settings.enableCod),
        packagingOptions: settings.packagingOptions || [],
      });
    }
  }, [settings]);

  // Open Product Modal
  const openNewProductModal = () => {
    setEditingProduct(null);
    setProductForm({
      name: '',
      description: '',
      price: 0,
      originalPrice: '',
      group: 'Gift Hampers',
      category: 'Birthday Hampers',
      isReadyMadeHamper: true,
      isBuilderItem: false,
      builderCategory: 'None',
      isPlaceholderPrice: true,
      supportsPersonalisation: false,
      personalisationNote: '',
      images: '',
      stock: 0,
      badge: 'New',
      itemsIncluded: '',
    });
    setShowProductModal(true);
  };

  const openEditProductModal = (prod) => {
    setEditingProduct(prod);
    setProductForm({
      name: prod.name,
      description: prod.description,
      price: prod.price ?? 0,
      originalPrice: prod.originalPrice || '',
      group: prod.group || 'Gift Hampers',
      category: prod.category,
      isReadyMadeHamper: prod.isReadyMadeHamper,
      isBuilderItem: prod.isBuilderItem,
      builderCategory: prod.builderCategory || 'None',
      isPlaceholderPrice: Boolean(prod.isPlaceholderPrice),
      supportsPersonalisation: Boolean(prod.supportsPersonalisation),
      personalisationNote: prod.personalisationNote || '',
      images: prod.images ? prod.images.join(', ') : '',
      stock: prod.stock,
      badge: prod.badge || '',
      itemsIncluded: prod.itemsIncluded ? prod.itemsIncluded.join(', ') : '',
    });
    setShowProductModal(true);
  };

  // Handle direct file upload from device
  const handleImageFileUpload = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    files.forEach((file) => {
      if (file.size > 5 * 1024 * 1024) {
        alert(`Photo "${file.name}" is larger than 5MB. Please choose an image under 5MB.`);
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64Url = reader.result;
        setProductForm((prev) => {
          const existing = prev.images ? prev.images.split(',').map((u) => u.trim()).filter(Boolean) : [];
          return {
            ...prev,
            images: [...existing, base64Url].join(', '),
          };
        });
      };
      reader.readAsDataURL(file);
    });
  };

  // Save Product (Create or Update)
  const handleSaveProduct = async (e) => {
    e.preventDefault();

    const imageArray = productForm.images
      .split(',')
      .map((url) => url.trim())
      .filter(Boolean);

    const itemsArray = productForm.itemsIncluded
      ? productForm.itemsIncluded.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

    const payload = {
      name: productForm.name,
      description: productForm.description,
      price: Number(productForm.price) || 0,
      originalPrice: productForm.originalPrice ? Number(productForm.originalPrice) : 0,
      group: productForm.group,
      category: productForm.category,
      isReadyMadeHamper: Boolean(productForm.isReadyMadeHamper),
      isBuilderItem: Boolean(productForm.isBuilderItem),
      builderCategory: productForm.builderCategory,
      isPlaceholderPrice: Boolean(productForm.isPlaceholderPrice),
      supportsPersonalisation: Boolean(productForm.supportsPersonalisation),
      personalisationNote: productForm.personalisationNote,
      images: imageArray,
      stock: Number(productForm.stock) || 0,
      badge: productForm.badge,
      itemsIncluded: itemsArray,
    };

    try {
      const url = editingProduct
        ? `/api/products/${editingProduct._id}`
        : '/api/products';
      const method = editingProduct ? 'PUT' : 'POST';

      const res = await fetch(apiUrl(url), {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setShowProductModal(false);
        fetchProducts();
      } else {
        const err = await res.json();
        alert(err.message || 'Error saving product');
      }
    } catch (err) {
      alert(err.message || 'Network error saving product');
    }
  };

  // Delete Product
  const handleDeleteProduct = async (prodId) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;

    try {
      const res = await fetch(apiUrl(`/api/products/${prodId}`), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        fetchProducts();
      }
    } catch (e) {
      alert('Failed to delete product');
    }
  };

  // Update Order / Payment Status
  const handleUpdateOrderStatus = async (orderId, newStatus, newPaymentStatus) => {
    try {
      const body = {};
      if (newStatus) body.orderStatus = newStatus;
      if (newPaymentStatus) body.paymentStatus = newPaymentStatus;

      const res = await fetch(apiUrl(`/api/orders/${orderId}/status`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        const data = await res.json();
        setOrders((prev) =>
          prev.map((o) => (o._id === orderId ? data.order : o))
        );
        if (selectedOrderDetails?._id === orderId) {
          setSelectedOrderDetails(data.order);
        }
        fetchStats();
      }
    } catch (e) {
      alert('Failed to update status');
    }
  };

  // Save Settings
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(apiUrl('/api/settings'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(settingsForm),
      });

      if (res.ok) {
        fetchConfig();
        setSettingsSaved(true);
        setTimeout(() => setSettingsSaved(false), 4000);
      }
    } catch (e) {
      alert('Failed to update settings');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fadeIn">
      
      {/* Top Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-blush-200 gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-burgundy-950">
              Admin Control Panel
            </h1>
            <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-burgundy-100 text-burgundy-900 border border-burgundy-200">
              {admin?.role || 'Administrator'}
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-1">
            Logged in as <strong className="text-burgundy-900">{admin?.username || 'admin'}</strong> ({admin?.email || 'admin@hampersandhugs.com'})
          </p>
        </div>

        <button
          onClick={logout}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold transition-colors self-start sm:self-auto"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Admin Tabs */}
      <div className="flex items-center gap-2 border-b border-blush-200 mb-8 overflow-x-auto no-scrollbar">
        {[
          { id: 'overview', label: 'Overview', icon: TrendingUp },
          { id: 'products', label: 'Products & Hampers', icon: Package },
          { id: 'categories', label: 'Categories', icon: Tag },
          { id: 'orders', label: 'Orders & Deliveries', icon: ShoppingBag },
          { id: 'requests', label: 'Custom Requests', icon: Inbox },
          { id: 'settings', label: 'Store Settings', icon: Settings },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 border-b-2 text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === tab.id
                  ? 'border-burgundy-900 text-burgundy-900 bg-blush-50/50'
                  : 'border-transparent text-stone-500 hover:text-stone-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ========================================================= */}
      {/* TAB 1: OVERVIEW & ANALYTICS */}
      {/* ========================================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-8 animate-fadeIn">
          {/* Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-3xl border border-blush-200 shadow-sm space-y-2">
              <span className="text-xs font-semibold text-stone-500 uppercase tracking-wider block">
                Total Revenue
              </span>
              <p className="font-serif text-3xl font-bold text-burgundy-950">
                {formatPrice(stats.totalRevenue)}
              </p>
              <span className="text-[11px] text-emerald-600 font-semibold block">
                From completed orders
              </span>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-blush-200 shadow-sm space-y-2">
              <span className="text-xs font-semibold text-stone-500 uppercase tracking-wider block">
                Total Orders Placed
              </span>
              <p className="font-serif text-3xl font-bold text-burgundy-950">
                {stats.totalOrders}
              </p>
              <span className="text-[11px] text-stone-500 block">
                Across ready-made & bespoke hampers
              </span>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-blush-200 shadow-sm space-y-2">
              <span className="text-xs font-semibold text-stone-500 uppercase tracking-wider block">
                Pending WhatsApp Orders
              </span>
              <p className="font-serif text-3xl font-bold text-amber-600">
                {stats.pendingOrders}
              </p>
              <span className="text-[11px] text-amber-700 font-semibold block">
                Awaiting customer WhatsApp dispatch
              </span>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-blush-200 shadow-sm space-y-2">
              <span className="text-xs font-semibold text-stone-500 uppercase tracking-wider block">
                In Transit & Delivered
              </span>
              <p className="font-serif text-3xl font-bold text-emerald-700">
                {stats.shippedOrders + stats.deliveredOrders}
              </p>
              <span className="text-[11px] text-emerald-600 font-semibold block">
                {stats.deliveredOrders} delivered successfully
              </span>
            </div>
          </div>

          {/* Quick Access Actions */}
          <div className="p-6 rounded-3xl bg-cream-50 border border-blush-200 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="font-serif font-bold text-base text-burgundy-900">
                Need to add a new hamper or update prices?
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Manage your catalog, stock tiers, and builder components directly.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setActiveTab('products');
                  openNewProductModal();
                }}
                className="px-5 py-2.5 rounded-xl bg-burgundy-900 text-white text-xs font-semibold hover:bg-burgundy-800 shadow-sm transition-colors flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
              <button
                onClick={() => setActiveTab('orders')}
                className="px-5 py-2.5 rounded-xl bg-white border border-blush-300 text-burgundy-900 text-xs font-semibold hover:bg-blush-50 transition-colors"
              >
                View Orders
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: PRODUCT MANAGEMENT */}
      {/* ========================================================= */}
      {activeTab === 'products' && (
        <div className="space-y-6 animate-fadeIn">
          
          {/* Controls Bar */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-blush-200 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setProductTypeFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  productTypeFilter === 'all'
                    ? 'bg-burgundy-900 text-white'
                    : 'bg-blush-50 text-stone-700 hover:bg-blush-100'
                }`}
              >
                All ({products.length})
              </button>
              <button
                onClick={() => setProductTypeFilter('ready_made')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  productTypeFilter === 'ready_made'
                    ? 'bg-burgundy-900 text-white'
                    : 'bg-blush-50 text-stone-700 hover:bg-blush-100'
                }`}
              >
                Ready-Made Hampers
              </button>
              <button
                onClick={() => setProductTypeFilter('builder')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  productTypeFilter === 'builder'
                    ? 'bg-burgundy-900 text-white'
                    : 'bg-blush-50 text-stone-700 hover:bg-blush-100'
                }`}
              >
                Builder Items
              </button>
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto">
              <div className="relative flex-grow md:w-64">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search products..."
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-blush-200 focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                />
              </div>

              <button
                onClick={openNewProductModal}
                className="px-4 py-2 rounded-xl bg-burgundy-900 text-white text-xs font-semibold hover:bg-burgundy-800 transition-colors shrink-0 flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>New Product</span>
              </button>
            </div>
          </div>

          {/* Products Table */}
          <div className="bg-white rounded-3xl border border-blush-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-cream-100/70 border-b border-blush-200 text-stone-700 uppercase font-bold tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3.5 px-4">Product</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Type</th>
                    <th className="py-3.5 px-4">Price</th>
                    <th className="py-3.5 px-4">Stock</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blush-100 text-stone-700">
                  {loadingProducts ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-stone-400">
                        Loading catalog...
                      </td>
                    </tr>
                  ) : products.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-stone-400">
                        No products found.
                      </td>
                    </tr>
                  ) : (
                    products.map((p) => (
                      <tr key={p._id} className="hover:bg-cream-50/50 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-blush-100">
                              <MediaPlaceholder
                                src={p.images?.[0] || ''}
                                alt={p.name}
                                icon="gift"
                                tone="blush"
                                aspectClass="w-full h-full"
                                compact
                              />
                            </div>
                            <div>
                              <p className="font-semibold text-stone-900 max-w-xs truncate">{p.name}</p>
                              {p.badge && (
                                <span className="text-[10px] text-blush-700 font-bold block">
                                  {p.badge}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-4 font-medium text-stone-800">
                          {p.category}
                        </td>

                        <td className="py-3 px-4">
                          {p.isReadyMadeHamper ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blush-100 text-burgundy-900">
                              Hamper
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-stone-100 text-stone-700">
                              {p.builderCategory || 'Item'}
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4 font-serif font-bold text-stone-900 text-sm">
                          {formatPrice(p.price, { isPlaceholder: p.isPlaceholderPrice || !p.price })}
                        </td>

                        <td className="py-3 px-4">
                          <span className={`font-semibold ${p.stock < 10 ? 'text-rose-600' : 'text-emerald-700'}`}>
                            {p.stock} units
                          </span>
                        </td>

                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => openEditProductModal(p)}
                              className="p-1.5 rounded-lg border border-blush-200 text-stone-700 hover:bg-blush-100 transition-colors"
                              title="Edit product"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(p._id)}
                              className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors"
                              title="Delete product"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2B: CATEGORY MANAGEMENT */}
      {/* ========================================================= */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fadeIn">
          <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-blush-200 shadow-sm h-fit space-y-4">
            <h2 className="font-serif font-bold text-lg text-burgundy-950">Add New Category</h2>
            <form onSubmit={handleCreateCategory} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-stone-700 block mb-1">Category Name *</label>
                <input
                  type="text"
                  required
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                  placeholder="e.g. Floral Pendants"
                  className="w-full px-3.5 py-2 rounded-xl border border-blush-200 focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                />
              </div>
              <div>
                <label className="font-semibold text-stone-700 block mb-1">Group *</label>
                <select
                  value={categoryForm.group}
                  onChange={(e) => setCategoryForm({ ...categoryForm, group: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-blush-200 bg-white focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                >
                  <option value="Jewellery">Jewellery</option>
                  <option value="Gift Hampers">Gift Hampers</option>
                  <option value="Gift Accessories">Gift Accessories</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-stone-700 block mb-1">Description</label>
                <input
                  type="text"
                  value={categoryForm.description}
                  onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                  placeholder="Optional short description"
                  className="w-full px-3.5 py-2 rounded-xl border border-blush-200 focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-burgundy-900 text-white font-semibold hover:bg-burgundy-800 transition-colors"
              >
                Create Category
              </button>
            </form>
          </div>

          <div className="lg:col-span-8 bg-white rounded-3xl border border-blush-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-blush-100 flex items-center justify-between">
              <h3 className="font-serif font-bold text-base text-burgundy-950">
                Categories ({categories.length})
              </h3>
            </div>
            <div className="divide-y divide-blush-100 text-xs">
              {loadingCategories ? (
                <p className="p-8 text-center text-stone-400">Loading categories...</p>
              ) : categories.length === 0 ? (
                <p className="p-8 text-center text-stone-400">
                  No custom database categories yet. Run <code className="bg-blush-50 px-1.5 py-0.5 rounded">npm run seed</code> or add one on the left.
                </p>
              ) : (
                categories.map((cat) => (
                  <div key={cat._id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold text-stone-900">{cat.name}</p>
                      <span className="text-[10px] uppercase tracking-wider text-softgold-700">
                        {cat.group}
                      </span>
                    </div>
                    <button
                      onClick={() => handleDeleteCategory(cat._id)}
                      className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                      title="Delete category"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3B: CUSTOMISATION & BULK REQUESTS */}
      {/* ========================================================= */}
      {activeTab === 'requests' && (
        <div className="bg-white rounded-3xl border border-blush-200 shadow-sm overflow-hidden animate-fadeIn">
          <div className="p-5 border-b border-blush-100">
            <h2 className="font-serif font-bold text-lg text-burgundy-950">
              Customisation &amp; Bulk Gifting Requests ({customRequests.length})
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Enquiries submitted through the Contact Us &amp; Bulk Gifting form.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-cream-100/70 border-b border-blush-200 text-stone-700 uppercase font-bold tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Enquiry Type</th>
                  <th className="py-3 px-4">Message</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blush-100 text-stone-700">
                {loadingRequests ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-stone-400">
                      Loading customisation requests...
                    </td>
                  </tr>
                ) : customRequests.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-stone-400">
                      No customisation requests received yet.
                    </td>
                  </tr>
                ) : (
                  customRequests.map((reqItem) => (
                    <tr key={reqItem._id}>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-stone-900">{reqItem.name}</p>
                        <p className="text-[11px] text-stone-500">{reqItem.phone}</p>
                        <p className="text-[10px] text-stone-400">{reqItem.email}</p>
                      </td>
                      <td className="py-3 px-4 font-medium">{reqItem.subject}</td>
                      <td className="py-3 px-4 max-w-sm">
                        <p className="line-clamp-3 text-stone-600">{reqItem.message}</p>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={reqItem.status || 'New'}
                          onChange={(e) => handleUpdateRequestStatus(reqItem._id, e.target.value)}
                          className="text-xs font-semibold px-2.5 py-1 rounded-xl border border-blush-200 bg-white"
                        >
                          <option value="New">New</option>
                          <option value="In Review">In Review</option>
                          <option value="Quoted">Quoted</option>
                          <option value="Confirmed">Confirmed</option>
                          <option value="Closed">Closed</option>
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: ORDER MANAGEMENT */}
      {/* ========================================================= */}
      {activeTab === 'orders' && (
        <div className="space-y-6 animate-fadeIn">
          
          {/* Controls Bar */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-blush-200 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              {['All', 'Pending', 'Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled'].map((st) => (
                <button
                  key={st}
                  onClick={() => setOrderStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                    orderStatusFilter === st
                      ? 'bg-burgundy-900 text-white'
                      : 'bg-blush-50 text-stone-700 hover:bg-blush-100'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search by order ID or phone..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-blush-200 focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
              />
            </div>
          </div>

          {/* Orders Table */}
          <div className="bg-white rounded-3xl border border-blush-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-cream-100/70 border-b border-blush-200 text-stone-700 uppercase font-bold tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3.5 px-4">Order ID & Date</th>
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4">Destination</th>
                    <th className="py-3.5 px-4">Items / Total</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blush-100 text-stone-700">
                  {loadingOrders ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-stone-400">
                        Loading orders...
                      </td>
                    </tr>
                  ) : orders.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-stone-400">
                        No orders found.
                      </td>
                    </tr>
                  ) : (
                    orders.map((o) => (
                      <tr key={o._id} className="hover:bg-cream-50/50 transition-colors">
                        <td className="py-3 px-4">
                          <span className="font-mono font-bold text-burgundy-900 block">
                            {o.orderId}
                          </span>
                          <span className="text-[10px] text-stone-400">
                            {new Date(o.createdAt).toLocaleDateString('en-IN', { dateStyle: 'short' })}
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          <p className="font-semibold text-stone-900">{o.customer?.name}</p>
                          <p className="text-[11px] text-stone-500">{o.customer?.phone}</p>
                        </td>

                        <td className="py-3 px-4 max-w-xs truncate">
                          <p className="truncate">{o.shippingAddress?.city}, {o.shippingAddress?.state}</p>
                          <span className="text-[10px] text-stone-400">{o.shippingAddress?.pincode}</span>
                        </td>

                        <td className="py-3 px-4">
                          <span className="font-serif font-bold text-stone-900 text-sm block">
                            {formatPrice(o.grandTotal)}
                          </span>
                          <span className="text-[10px] text-stone-500">
                            {o.items?.length || 0} {o.items?.length === 1 ? 'hamper' : 'hampers'}
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          <select
                            value={o.orderStatus}
                            onChange={(e) => handleUpdateOrderStatus(o._id, e.target.value)}
                            className="text-xs font-semibold px-2.5 py-1 rounded-xl border border-blush-200 bg-white focus:outline-none focus:ring-1 focus:ring-burgundy-800 cursor-pointer"
                          >
                            <option value="Pending">Pending</option>
                            <option value="Processing">Processing</option>
                            <option value="Packed">Packed</option>
                            <option value="Shipped">Shipped</option>
                            <option value="Delivered">Delivered</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        </td>

                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => setSelectedOrderDetails(o)}
                            className="px-3 py-1.5 rounded-xl border border-blush-300 text-burgundy-900 hover:bg-blush-100 font-semibold text-xs transition-colors"
                          >
                            View Details
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 4: STORE SETTINGS */}
      {/* ========================================================= */}
      {activeTab === 'settings' && (
        <div className="max-w-2xl bg-white rounded-3xl p-6 sm:p-8 border border-blush-200 shadow-soft animate-fadeIn space-y-6">
          <div className="border-b border-blush-100 pb-3">
            <h2 className="font-serif font-bold text-xl text-burgundy-950">
              Store Configuration
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Manage WhatsApp ordering destination, shipping charges, and store contact info.
            </p>
          </div>

          {settingsSaved && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Settings updated successfully!</span>
            </div>
          )}

          <form onSubmit={handleSaveSettings} className="space-y-4 text-xs">
            <div>
              <label className="font-semibold text-stone-700 block mb-1">
                Store Name
              </label>
              <input
                type="text"
                required
                value={settingsForm.storeName}
                onChange={(e) => setSettingsForm({ ...settingsForm, storeName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-blush-200 focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
              />
            </div>

            <div>
              <label className="font-semibold text-stone-700 block mb-1">
                Business WhatsApp Number (with country code, no + or spaces)
              </label>
              <input
                type="text"
                required
                value={settingsForm.whatsappNumber}
                onChange={(e) => setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value })}
                placeholder="e.g. 91XXXXXXXXXX"
                className="w-full px-3.5 py-2.5 rounded-xl border border-blush-200 focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
              />
              <span className="text-[10px] text-stone-400 mt-1 block">
                All customer orders and inquiry chats will be routed to this number.
              </span>
            </div>

            <div>
              <label className="font-semibold text-stone-700 block mb-1">
                Customer Support Email
              </label>
              <input
                type="email"
                required
                value={settingsForm.supportEmail}
                onChange={(e) => setSettingsForm({ ...settingsForm, supportEmail: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-blush-200 focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="font-semibold text-stone-700 block mb-1">
                  Free Shipping Threshold (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={settingsForm.freeShippingThreshold}
                  onChange={(e) => setSettingsForm({ ...settingsForm, freeShippingThreshold: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-blush-200 focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-stone-700 block mb-1">
                  Default Shipping Fee (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={settingsForm.defaultShippingFee}
                  onChange={(e) => setSettingsForm({ ...settingsForm, defaultShippingFee: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-blush-200 focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsForm.enableCod}
                  onChange={(e) => setSettingsForm({ ...settingsForm, enableCod: e.target.checked })}
                  className="w-4 h-4 text-burgundy-900 rounded border-blush-300 focus:ring-burgundy-800"
                />
                <span className="font-semibold text-stone-800">
                  Enable Cash on Delivery (COD) Checkout Option
                </span>
              </label>
            </div>

            {/* Packaging Options Management */}
            <div className="pt-4 border-t border-blush-100 space-y-3">
              <div>
                <h4 className="font-serif font-bold text-sm text-burgundy-950 flex items-center gap-2">
                  <Box className="w-4 h-4 text-burgundy-900" />
                  <span>Hamper Box & Packaging Options</span>
                </h4>
                <p className="text-[11px] text-stone-500">
                  Configure the packaging boxes presented to customers in Step 5 of the Hamper Builder.
                </p>
              </div>

              <div className="space-y-3">
                {settingsForm.packagingOptions?.map((opt, idx) => (
                  <div
                    key={opt.id || idx}
                    className="p-3 rounded-xl border border-blush-200 bg-cream-50/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                  >
                    <div className="flex-1 space-y-1">
                      <p className="font-bold text-xs text-burgundy-900">{opt.name}</p>
                      <p className="text-[11px] text-stone-500 leading-snug">{opt.description}</p>
                      {opt.isDefault && (
                        <span className="inline-block text-[10px] font-bold text-blush-800 bg-blush-100 px-2 py-0.5 rounded-full">
                          Default Box
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="text-[11px] font-semibold text-stone-600 whitespace-nowrap">
                        Price (₹):
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={opt.price}
                        onChange={(e) => {
                          const updated = [...settingsForm.packagingOptions];
                          updated[idx] = { ...opt, price: Number(e.target.value) };
                          setSettingsForm({ ...settingsForm, packagingOptions: updated });
                        }}
                        className="w-24 px-2.5 py-1.5 rounded-lg border border-blush-200 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-burgundy-800 font-semibold"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-burgundy-900 text-white font-bold text-xs hover:bg-burgundy-800 shadow-sm transition-colors mt-2"
            >
              <Save className="w-4 h-4" />
              <span>Save Configuration</span>
            </button>
          </form>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: ADD / EDIT PRODUCT */}
      {/* ========================================================= */}
      {showProductModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full border border-blush-200 shadow-2xl space-y-5 animate-scaleUp my-8">
            <div className="flex items-center justify-between border-b border-blush-100 pb-3">
              <h3 className="font-serif font-bold text-xl text-burgundy-950">
                {editingProduct ? 'Edit Product' : 'Add New Product or Hamper'}
              </h3>
              <button
                onClick={() => setShowProductModal(false)}
                className="text-stone-400 hover:text-stone-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-stone-700 block mb-1">Product Title *</label>
                <input
                  type="text"
                  required
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  placeholder="e.g. Royal Velvet Rose Gold Hamper"
                  className="w-full px-3.5 py-2 rounded-xl border border-blush-200 focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-stone-700 block mb-1">Price (₹) *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                    placeholder="999"
                    className="w-full px-3.5 py-2 rounded-xl border border-blush-200 focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-stone-700 block mb-1">Original Price (₹) for Strike-through</label>
                  <input
                    type="number"
                    min="0"
                    value={productForm.originalPrice}
                    onChange={(e) => setProductForm({ ...productForm, originalPrice: e.target.value })}
                    placeholder="1299"
                    className="w-full px-3.5 py-2 rounded-xl border border-blush-200 focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="font-semibold text-stone-700 block mb-1">Group *</label>
                  <select
                    value={productForm.group}
                    onChange={(e) => setProductForm({ ...productForm, group: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-blush-200 focus:ring-2 focus:ring-burgundy-800 focus:outline-none bg-white"
                  >
                    <option value="Jewellery">Jewellery</option>
                    <option value="Gift Hampers">Gift Hampers</option>
                    <option value="Gift Accessories">Gift Accessories</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-stone-700 block mb-1">Store Category *</label>
                  <select
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-blush-200 focus:ring-2 focus:ring-burgundy-800 focus:outline-none bg-white"
                  >
                    {[
                      ...new Set([
                        ...JEWELLERY_CATEGORIES,
                        ...HAMPER_CATEGORIES,
                        ...ACCESSORY_CATEGORIES,
                        ...categories.map((c) => c.name),
                      ]),
                    ].map((catName) => (
                      <option key={catName} value={catName}>
                        {catName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-stone-700 block mb-1">Builder Slot</label>
                  <select
                    value={productForm.builderCategory}
                    onChange={(e) => setProductForm({ ...productForm, builderCategory: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-blush-200 focus:ring-2 focus:ring-burgundy-800 focus:outline-none bg-white"
                  >
                    <option value="None">None (Ready-Made Only)</option>
                    <option value="Earrings">Earrings</option>
                    <option value="Rings">Rings</option>
                    <option value="Pendant necklaces">Pendant necklaces</option>
                    <option value="Bracelets">Bracelets</option>
                    <option value="Greeting cards">Greeting cards</option>
                    <option value="Other gifts">Other gifts</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-stone-700 block mb-1">Stock Quantity *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-blush-200 focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-stone-700 block mb-1">Badge (e.g. Bestseller, Special)</label>
                  <input
                    type="text"
                    value={productForm.badge}
                    onChange={(e) => setProductForm({ ...productForm, badge: e.target.value })}
                    placeholder="Bestseller"
                    className="w-full px-3.5 py-2 rounded-xl border border-blush-200 focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-5">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.isReadyMadeHamper}
                    onChange={(e) => setProductForm({ ...productForm, isReadyMadeHamper: e.target.checked })}
                    className="w-4 h-4 text-burgundy-900 rounded border-blush-300"
                  />
                  <span>Ready-Made Hamper</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.isBuilderItem}
                    onChange={(e) => setProductForm({ ...productForm, isBuilderItem: e.target.checked })}
                    className="w-4 h-4 text-burgundy-900 rounded border-blush-300"
                  />
                  <span>Available in Hamper Builder</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.isPlaceholderPrice}
                    onChange={(e) => setProductForm({ ...productForm, isPlaceholderPrice: e.target.checked })}
                    className="w-4 h-4 text-burgundy-900 rounded border-blush-300"
                  />
                  <span>Placeholder Price (Price TBA)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.supportsPersonalisation}
                    onChange={(e) => setProductForm({ ...productForm, supportsPersonalisation: e.target.checked })}
                    className="w-4 h-4 text-burgundy-900 rounded border-blush-300"
                  />
                  <span>Supports Personalisation</span>
                </label>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-stone-700 block">Product Photos (Optional until owner photos ready)</label>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-burgundy-50 text-burgundy-900 border border-burgundy-200 text-xs font-semibold cursor-pointer hover:bg-burgundy-100 transition-colors">
                    <span>Upload from Device</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={productForm.images}
                  onChange={(e) => setProductForm({ ...productForm, images: e.target.value })}
                  placeholder="Paste Cloudinary / Image URL (https://...) or leave blank for owner photo slot"
                  className="w-full px-3.5 py-2 rounded-xl border border-blush-200 focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                />
                {productForm.images && (
                  <div className="flex gap-2 overflow-x-auto py-1">
                    {productForm.images.split(',').map((u) => u.trim()).filter(Boolean).map((imgUrl, i) => (
                      <div key={i} className="relative w-14 h-14 rounded-lg overflow-hidden border border-blush-300 shrink-0 group">
                        <img src={imgUrl} alt="Preview" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => {
                            const arr = productForm.images.split(',').map((u) => u.trim()).filter(Boolean);
                            arr.splice(i, 1);
                            setProductForm({ ...productForm, images: arr.join(', ') });
                          }}
                          className="absolute inset-0 bg-black/60 text-white text-[10px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity font-bold"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="font-semibold text-stone-700 block mb-1">Description *</label>
                <textarea
                  rows={3}
                  required
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-blush-200 focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-stone-700 block mb-1">Items Included in Hamper (comma-separated)</label>
                <input
                  type="text"
                  value={productForm.itemsIncluded}
                  onChange={(e) => setProductForm({ ...productForm, itemsIncluded: e.target.value })}
                  placeholder="Rose Quartz Bracelet, Silk Scrunchie, Scented Candle"
                  className="w-full px-3.5 py-2 rounded-xl border border-blush-200 focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-blush-100">
                <button
                  type="button"
                  onClick={() => setShowProductModal(false)}
                  className="px-5 py-2.5 rounded-xl border border-blush-300 text-stone-700 hover:bg-blush-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-burgundy-900 text-white font-semibold hover:bg-burgundy-800 shadow-sm"
                >
                  {editingProduct ? 'Update Product' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* DRAWER / MODAL: ORDER DETAILS */}
      {/* ========================================================= */}
      {selectedOrderDetails && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full border border-blush-200 shadow-2xl space-y-5 animate-scaleUp my-8">
            <div className="flex items-center justify-between border-b border-blush-100 pb-3">
              <div>
                <span className="font-serif font-bold text-lg text-burgundy-950 block">
                  Order #{selectedOrderDetails.orderId}
                </span>
                <span className="text-[11px] text-stone-400">
                  Placed on {new Date(selectedOrderDetails.createdAt).toLocaleString('en-IN')}
                </span>
              </div>
              <button
                onClick={() => setSelectedOrderDetails(null)}
                className="text-stone-400 hover:text-stone-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Customer & Address Details */}
            <div className="grid grid-cols-2 gap-4 text-xs bg-cream-50 p-4 rounded-2xl border border-blush-100">
              <div>
                <span className="font-semibold text-burgundy-900 block mb-1">Customer:</span>
                <p className="font-bold text-stone-900">{selectedOrderDetails.customer?.name}</p>
                <p>Phone: {selectedOrderDetails.customer?.phone}</p>
                {selectedOrderDetails.customer?.email && <p>Email: {selectedOrderDetails.customer.email}</p>}
              </div>

              <div>
                <span className="font-semibold text-burgundy-900 block mb-1">Shipping To:</span>
                <p>{selectedOrderDetails.shippingAddress?.street}</p>
                <p>{selectedOrderDetails.shippingAddress?.city}, {selectedOrderDetails.shippingAddress?.state} - {selectedOrderDetails.shippingAddress?.pincode}</p>
              </div>

              {selectedOrderDetails.isGift && selectedOrderDetails.giftRecipient && (
                <div className="col-span-2 pt-2 border-t border-blush-200">
                  <span className="font-semibold text-burgundy-900 block mb-0.5">🎁 Gift Recipient:</span>
                  <p className="font-bold">{selectedOrderDetails.giftRecipient.name} ({selectedOrderDetails.giftRecipient.phone})</p>
                  {selectedOrderDetails.giftRecipient.giftMessage && (
                    <p className="italic text-stone-600 mt-1 font-serif">
                      "{selectedOrderDetails.giftRecipient.giftMessage}"
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Items */}
            <div className="space-y-2 text-xs">
              <span className="font-semibold text-burgundy-900 block">Ordered Items:</span>
              <div className="divide-y divide-blush-100 border-y border-blush-100 max-h-48 overflow-y-auto">
                {selectedOrderDetails.items?.map((it, idx) => (
                  <div key={idx} className="py-2.5 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-stone-900">{it.name} (x{it.quantity})</p>
                      {it.customHamperDetails?.giftBox && (
                        <p className="text-[10px] text-stone-500">
                          Box: {it.customHamperDetails.giftBox.name} • Ribbon: {it.customHamperDetails.ribbon?.name}
                        </p>
                      )}
                    </div>
                    <span className="font-serif font-bold text-burgundy-950">
                      {formatPrice(it.price * it.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Payment Details & Verification */}
            <div className="p-4 rounded-2xl bg-blush-50/70 border border-blush-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <span className="font-semibold text-burgundy-900 uppercase tracking-wider text-[10px] block">
                  Payment Method
                </span>
                <span className="font-bold text-stone-900 uppercase">
                  {selectedOrderDetails.paymentMethod || 'whatsapp'}
                </span>
                {selectedOrderDetails.utrNumber && (
                  <p className="text-[11px] text-stone-600 mt-0.5">
                    UTR / Ref: <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-blush-200">{selectedOrderDetails.utrNumber}</code>
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-stone-600">Payment Status:</span>
                <select
                  value={selectedOrderDetails.paymentStatus || 'pending'}
                  onChange={(e) => handleUpdateOrderStatus(selectedOrderDetails._id, null, e.target.value)}
                  className="text-xs font-semibold px-2.5 py-1.5 rounded-xl border border-blush-300 bg-white focus:outline-none focus:ring-1 focus:ring-burgundy-800 cursor-pointer"
                >
                  <option value="pending">Pending</option>
                  <option value="verified">Verified</option>
                  <option value="failed">Failed</option>
                </select>
              </div>
            </div>

            {/* Price Total */}
            <div className="flex justify-between items-baseline font-bold text-sm text-burgundy-950 pt-2 border-t border-blush-100">
              <span>Total Paid / Payable:</span>
              <span className="font-serif text-xl">{formatPrice(selectedOrderDetails.grandTotal)}</span>
            </div>

            {/* Direct WhatsApp Customer Contact Button */}
            <div className="pt-2">
              <a
                href={`https://wa.me/${selectedOrderDetails.customer?.phone?.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hi ${selectedOrderDetails.customer?.name}! 🌸 Regarding your Hampers & Hugs order #${selectedOrderDetails.orderId}:`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-sm transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Message Customer on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useState, useEffect, useMemo } from 'react';
import {
  ShoppingBag,
  Search,
  ShieldCheck,
  Store,
  Clock,
  CheckCircle2,
  X,
  Plus,
  Minus,
  Trash2,
  Flame,
  CreditCard,
  Banknote,
  MapPin,
  Package,
  BarChart3,
  LogIn,
  LogOut,
  ChevronRight,
  AlertCircle,
  Sparkles,
  Check,
  Sun,
  Moon,
  Printer,
  Share2,
  Heart,
  Star,
  Bell,
  PartyPopper,
  Gift,
  Eye,
  EyeOff,
  ArrowLeft,
  Truck,
  PauseCircle,
  PlayCircle,
  Upload,
  Users,
  ChefHat,
  Ban,
  Award,
  Database,
  Lock,
  Calendar,
  FileSpreadsheet,
  FileText,
  History
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';
import {
  signUpCustomer,
  signInUser,
  signOutUser,
  getCurrentUserProfile,
  placeCodOrder,
  fetchOrders,
  updateOrderStatus,
  subscribeToOrders
} from './services/bakeryApi';

// ==========================================
// CONSTANTS, AREAS, COUPONS & HELPERS
// ==========================================

const CATEGORIES = [
  'All',
  'Cakes',
  'Pastries',
  'Chocolates & Sweets',
  'Snacks',
  'Party & Celebrations'
];

const FLAVORS = ['Chocolate', 'Pineapple', 'Butterscotch', 'Red Velvet'];
const WEIGHTS = ['500g', '1kg', '1.5kg', '2kg'];
const WEIGHT_MULT = { '500g': 1, '1kg': 1.9, '1.5kg': 2.75, '2kg': 3.5 };

const PICKUP_SLOTS = [
  'ASAP (25-35 mins)',
  '10:00 AM - 12:00 PM',
  '12:00 PM - 2:00 PM',
  '2:00 PM - 4:00 PM',
  '4:00 PM - 6:00 PM',
  '6:00 PM - 8:00 PM'
];

const MATHURA_AREAS = [
  { id: 'pickup', label: 'Store Pickup (Township)', pincode: '281006', fee: 0, eta: '25-30 mins' },
  { id: 'township', label: 'Township, Mathura', pincode: '281006', fee: 20, eta: '30-45 mins' },
  { id: 'krishna-nagar', label: 'Krishna Nagar, Mathura', pincode: '281004', fee: 35, eta: '45-60 mins' },
  { id: 'holi-gate', label: 'Holi Gate, Mathura', pincode: '281001', fee: 40, eta: '50-65 mins' },
  { id: 'vrindavan', label: 'Vrindavan, Mathura', pincode: '281121', fee: 70, eta: '60-80 mins' }
];

const COUPONS = {
  FIRST10: {
    code: 'FIRST10',
    type: 'percent',
    value: 10,
    minSubtotal: 300,
    firstOrderOnly: true,
    label: '10% off (1st order only, min ₹300)'
  },
  SWEET50: {
    code: 'SWEET50',
    type: 'flat',
    value: 50,
    minSubtotal: 500,
    firstOrderOnly: false,
    label: 'Flat ₹50 off (min ₹500)'
  }
};

const ROLE_PERMISSIONS = {
  owner: {
    label: 'Owner (Full Access)',
    tabs: ['live', 'kds', 'queue', 'pos', 'batch', 'customers', 'refunds', 'reports', 'specs']
  },
  manager: {
    label: 'Manager',
    tabs: ['live', 'kds', 'queue', 'batch', 'customers', 'refunds']
  },
  cashier: {
    label: 'Cashier',
    tabs: ['live', 'kds', 'pos']
  }
};

const STATUS_FLOW = ['Pending', 'Preparing', 'Ready', 'Completed'];

const todayISO = () => new Date().toISOString().split('T')[0];

const daysAgoISO = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
};

const generateUniqueOrderId = () => {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const suffix = chars[Math.floor(Math.random() * chars.length)];
  return `AVB-${ymd}-${rand}${suffix}`;
};

const validateImageFile = (file) => {
  if (!file) return { ok: false, error: 'No file selected.' };
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    return { ok: false, error: 'Only JPEG, PNG, or WebP images are allowed.' };
  }
  const maxBytes = 2 * 1024 * 1024;
  if (file.size > maxBytes) {
    return { ok: false, error: 'Image must be 2MB or smaller.' };
  }
  return { ok: true };
};

const loadStorage = (key, fallback) => {
  try {
    const s = localStorage.getItem(key);
    return s ? JSON.parse(s) : fallback;
  } catch {
    return fallback;
  }
};

const playOrderChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.58);
  } catch {
    // Autoplay blocked
  }
};

const formatElapsed = (isoString) => {
  const mins = Math.max(0, Math.floor((Date.now() - new Date(isoString).getTime()) / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m ago`;
};

const downloadCSV = (filename, rows) => {
  const csv = rows
    .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

// ==========================================
// SEED DATA
// ==========================================

const INITIAL_PRODUCTS = [
  {
    id: 'p1',
    name: 'Chocolate Truffle Cake',
    category: 'Cakes',
    price: 550,
    eggless: true,
    hasWeight: true,
    stock: 20,
    morningBatch: 20,
    hidden: false,
    rating: 4.9,
    emoji: '🎂',
    gradient: 'from-amber-900 via-stone-800 to-amber-950',
    description: 'Rich Belgian-style dark cocoa ganache layered with moist, cloud-soft chocolate sponge.',
    ingredients: 'Dark Belgian Cocoa, Fresh Dairy Cream, Refined Flour, Butter, Cane Sugar, Pure Vanilla.'
  },
  {
    id: 'p2',
    name: 'Black Forest Cake',
    category: 'Cakes',
    price: 480,
    eggless: true,
    hasWeight: true,
    stock: 4,
    morningBatch: 15,
    hidden: false,
    rating: 4.8,
    emoji: '🍒',
    gradient: 'from-rose-950 via-stone-800 to-amber-950',
    description: 'Classic whipped cream, juicy cherry compote, and dark chocolate curls.',
    ingredients: 'Fresh Whipped Cream, Red Cherries, Cocoa Sponge, Dark Chocolate Shavings.'
  },
  {
    id: 'p3',
    name: 'Butterscotch Crunch Cake',
    category: 'Cakes',
    price: 500,
    eggless: true,
    hasWeight: true,
    stock: 10,
    morningBatch: 12,
    hidden: false,
    rating: 4.7,
    emoji: '🍯',
    gradient: 'from-amber-700 via-yellow-800 to-amber-900',
    description: 'Crunchy caramelized cashew praline folded into silky butterscotch cream.',
    ingredients: 'Caramel Sauce, Cashew Praline, Vanilla Sponge, Fresh Cream.'
  },
  {
    id: 'p4',
    name: 'Pineapple Pastry',
    category: 'Pastries',
    price: 60,
    eggless: true,
    hasWeight: false,
    stock: 30,
    morningBatch: 30,
    hidden: false,
    rating: 4.8,
    emoji: '🍍',
    gradient: 'from-yellow-600 via-amber-700 to-orange-800',
    description: 'Light vanilla sponge topped with juicy pineapple chunks and airy fresh cream.',
    ingredients: 'Pineapple Compote, Fresh Cream, Soft Vanilla Sponge.'
  },
  {
    id: 'p5',
    name: 'Red Velvet Pastry',
    category: 'Pastries',
    price: 90,
    eggless: true,
    hasWeight: false,
    stock: 18,
    morningBatch: 20,
    hidden: false,
    rating: 4.9,
    emoji: '❤️',
    gradient: 'from-red-900 via-rose-800 to-amber-950',
    description: 'Velvety crimson sponge finished with smooth cream cheese frosting.',
    ingredients: 'Cream Cheese, Cocoa Hint, Beetroot Tint, Vanilla Sponge.'
  },
  {
    id: 'p6',
    name: 'Assorted Chocolate Box',
    category: 'Chocolates & Sweets',
    price: 350,
    eggless: true,
    hasWeight: false,
    stock: 14,
    morningBatch: 15,
    hidden: false,
    rating: 4.9,
    emoji: '🍫',
    gradient: 'from-amber-950 via-orange-950 to-stone-900',
    description: 'Handcrafted gift box of 12 hazelnut, almond, and roasted truffle pralines.',
    ingredients: 'Roasted Almonds, Hazelnut Paste, Dark & Milk Couverture Chocolate.'
  },
  {
    id: 'p7',
    name: 'Mathura Style Veg Puff',
    category: 'Snacks',
    price: 30,
    eggless: true,
    hasWeight: false,
    stock: 45,
    morningBatch: 50,
    hidden: false,
    rating: 4.9,
    emoji: '🥐',
    gradient: 'from-orange-700 via-amber-800 to-stone-800',
    description: 'Flaky golden puff pastry stuffed with spiced Mathura-style aloo masala.',
    ingredients: 'Puff Pastry Dough, Spiced Potato Masala, Green Peas, Butter.'
  },
  {
    id: 'p8',
    name: 'Classic Cream Roll',
    category: 'Snacks',
    price: 25,
    eggless: true,
    hasWeight: false,
    stock: 0,
    morningBatch: 40,
    hidden: false,
    rating: 4.6,
    emoji: '🥖',
    gradient: 'from-amber-600 via-orange-700 to-amber-900',
    description: 'Crisp baked horn pastry filled with airy, sweet vanilla buttercream.',
    ingredients: 'Baked Flaky Cone, Vanilla Buttercream, Sugar.'
  },
  {
    id: 'pt1',
    name: 'Birthday Balloon Kit (50 pcs)',
    category: 'Party & Celebrations',
    price: 249,
    eggless: true,
    hasWeight: false,
    stock: 16,
    morningBatch: 20,
    hidden: false,
    rating: 4.8,
    emoji: '🎈',
    gradient: 'from-pink-700 via-amber-600 to-purple-800',
    description: 'Metallic gold, rose & white balloons with arch strip and glue dots.',
    ingredients: 'Biodegradable Latex Balloons, Arch Tape, Glue Dots.'
  },
  {
    id: 'pt2',
    name: 'Magic Relighting Candles',
    category: 'Party & Celebrations',
    price: 60,
    eggless: true,
    hasWeight: false,
    stock: 25,
    morningBatch: 30,
    hidden: false,
    rating: 4.7,
    emoji: '🕯️',
    gradient: 'from-amber-600 via-orange-600 to-rose-700',
    description: 'Pack of 10 fun trick birthday candles that relight after blowing out.',
    ingredients: 'Safe Paraffin Wax, Spark Wick.'
  },
  {
    id: 'pt3',
    name: 'Sparkler Fountain Candles',
    category: 'Party & Celebrations',
    price: 90,
    eggless: true,
    hasWeight: false,
    stock: 22,
    morningBatch: 25,
    hidden: false,
    rating: 4.9,
    emoji: '✨',
    gradient: 'from-amber-500 via-yellow-600 to-stone-900',
    description: 'Smokeless golden cake fountain sparklers (pack of 2) for grand reveals.',
    ingredients: 'Low-Smoke Food-Safe Base Spike.'
  },
  {
    id: 'pt4',
    name: 'Happy Birthday Foil Banner',
    category: 'Party & Celebrations',
    price: 150,
    eggless: true,
    hasWeight: false,
    stock: 12,
    morningBatch: 15,
    hidden: false,
    rating: 4.8,
    emoji: '🎊',
    gradient: 'from-yellow-600 via-amber-700 to-stone-900',
    description: 'Premium metallic gold foil letter banner with hanging ribbon & straw.',
    ingredients: 'Reusable Foil Mylar, Satin Ribbon.'
  }
];

const INITIAL_CUSTOMERS = [
  {
    id: 'cust-rohan',
    name: 'Rohan Sharma',
    phone: '9876543210',
    loyaltyPoints: 45,
    addresses: [
      { id: 'addr-1', label: 'Home', areaId: 'township', detail: 'House 14, Near Refinery Gate, Township' },
      { id: 'addr-2', label: 'Office', areaId: 'krishna-nagar', detail: 'Plot 8, Krishna Nagar Market' }
    ]
  },
  {
    id: 'cust-priya',
    name: 'Priya Verma',
    phone: '9897123456',
    loyaltyPoints: 18,
    addresses: [
      { id: 'addr-3', label: 'Home', areaId: 'krishna-nagar', detail: 'Sector B, Krishna Nagar, Mathura' }
    ]
  }
];

const INITIAL_REVIEWS = [
  { id: 'r1', productId: 'p1', user: 'Rohan Sharma', rating: 5, comment: 'Rich chocolate ganache and super fresh sponge! Everyone at the party loved it.', date: '2 days ago', verified: true },
  { id: 'r2', productId: 'p2', user: 'Priya Verma', rating: 5, comment: 'Classic taste and pure eggless. Cherry filling is fresh, not overly sweet.', date: '1 week ago', verified: true }
];

const INITIAL_ORDERS = [
  {
    id: 'AVB-20270101-4821K',
    customerId: 'cust-rohan',
    customerName: 'Rohan Sharma',
    customerPhone: '9876543210',
    type: 'Pickup',
    areaId: 'pickup',
    areaLabel: 'Store Pickup (Township)',
    address: 'Store Pickup - Township, Mathura',
    scheduledDate: todayISO(),
    slot: '4:00 PM - 6:00 PM',
    items: [
      { id: 'p1', name: 'Chocolate Truffle Cake', weight: '1kg', flavor: 'Chocolate', eggType: 'Eggless', message: 'Happy Birthday Aman', price: 1045, originalPrice: 1045, qty: 1 }
    ],
    subtotal: 1045,
    comboDiscount: 0,
    couponCode: '',
    discount: 0,
    loyaltyRedeemed: 0,
    deliveryFee: 0,
    tax: 52,
    total: 1097,
    paymentMethod: 'Online (UPI)',
    utr: '436812904412',
    paymentStatus: 'Paid',
    isPriority: true,
    status: 'Preparing',
    refundStatus: null,
    cancelReason: '',
    createdAt: new Date(Date.now() - 18 * 60000).toISOString()
  },
  {
    id: 'AVB-20261229-3109M',
    customerId: 'cust-rohan',
    customerName: 'Rohan Sharma',
    customerPhone: '9876543210',
    type: 'Delivery',
    areaId: 'township',
    areaLabel: 'Township, Mathura',
    address: 'House 14, Near Refinery Gate, Township',
    scheduledDate: '2026-12-29',
    slot: '6:00 PM - 8:00 PM',
    items: [
      { id: 'p1', name: 'Chocolate Truffle Cake', weight: '500g', flavor: 'Chocolate', eggType: 'Eggless', message: '', price: 550, originalPrice: 550, qty: 1 },
      { id: 'pt1', name: 'Birthday Balloon Kit (50 pcs)', weight: 'Regular', price: 249, originalPrice: 249, qty: 1 }
    ],
    subtotal: 799,
    comboDiscount: 0,
    couponCode: '',
    discount: 0,
    loyaltyRedeemed: 0,
    deliveryFee: 20,
    tax: 40,
    total: 859,
    paymentMethod: 'Online (UPI)',
    utr: '436119201122',
    paymentStatus: 'Paid',
    isPriority: true,
    status: 'Completed',
    refundStatus: null,
    cancelReason: '',
    createdAt: daysAgoISO(3)
  },
  {
    id: 'AVB-20270101-7712R',
    customerId: 'cust-priya',
    customerName: 'Priya Verma',
    customerPhone: '9897123456',
    type: 'Delivery',
    areaId: 'krishna-nagar',
    areaLabel: 'Krishna Nagar, Mathura',
    address: 'Sector B, Krishna Nagar, Mathura',
    scheduledDate: todayISO(),
    slot: 'ASAP (25-35 mins)',
    items: [
      { id: 'p2', name: 'Black Forest Cake', weight: '500g', flavor: 'Chocolate', eggType: 'Eggless', message: '', price: 480, originalPrice: 480, qty: 1 },
      { id: 'pt3', name: 'Sparkler Fountain Candles', weight: 'Regular', price: 90, originalPrice: 90, qty: 1 }
    ],
    subtotal: 570,
    comboDiscount: 0,
    couponCode: '',
    discount: 0,
    loyaltyRedeemed: 0,
    deliveryFee: 35,
    tax: 29,
    total: 634,
    paymentMethod: 'Pay at Pickup / COD',
    utr: '',
    paymentStatus: 'Unpaid',
    isPriority: false,
    status: 'Pending',
    refundStatus: null,
    cancelReason: '',
    createdAt: new Date(Date.now() - 8 * 60000).toISOString()
  }
];

const INITIAL_OFFLINE_SALES = [
  { id: 'OFF-201', itemName: 'Mathura Style Veg Puff', qty: 10, price: 30, total: 300, paymentMode: 'Cash', customerName: 'Walk-in', createdAt: daysAgoISO(0) },
  { id: 'OFF-202', itemName: 'Pineapple Pastry', qty: 6, price: 60, total: 360, paymentMode: 'Shop UPI', customerName: 'Gupta Ji', createdAt: daysAgoISO(2) }
];

const INITIAL_EXPENSES = [
  { id: 'EXP-1', category: 'Ingredients (Flour/Cream/Cocoa)', amount: 1450, note: 'Fresh whipping cream & Amul butter', createdAt: daysAgoISO(1) },
  { id: 'EXP-2', category: 'LPG / Electricity', amount: 850, note: 'Commercial oven gas refill', createdAt: daysAgoISO(4) },
  { id: 'EXP-3', category: 'Staff / Helper', amount: 2200, note: 'Weekly helper payout', createdAt: daysAgoISO(12) }
];

// ==========================================
// MAIN APP
// ==========================================

export default function App() {
  const [authSession, setAuthSession] = useState(null);
  const [liveOrders, setLiveOrders] = useState([]);
  const [redirectAfterLogin, setRedirectAfterLogin] = useState('storefront');

  const isLoggedIn = Boolean(authSession?.user);
  const isStaffUser = ['owner', 'manager', 'cashier'].includes(authSession?.profile?.role);

  const [darkMode, setDarkMode] = useState(() => loadStorage('av3_dark', false));
  const [storePaused, setStorePaused] = useState(() => loadStorage('av3_paused', false));
  const [products, setProducts] = useState(() => loadStorage('av3_products', INITIAL_PRODUCTS));
  const [customers, setCustomers] = useState(() => loadStorage('av3_customers', INITIAL_CUSTOMERS));
  const [reviews, setReviews] = useState(() => loadStorage('av3_reviews', INITIAL_REVIEWS));
  const [orders, setOrders] = useState(() => loadStorage('av3_orders', INITIAL_ORDERS));
  const [offlineSales, setOfflineSales] = useState(() => loadStorage('av3_offline', INITIAL_OFFLINE_SALES));
  const [expenses, setExpenses] = useState(() => loadStorage('av3_expenses', INITIAL_EXPENSES));
  const [cart, setCart] = useState(() => loadStorage('av3_cart', []));
  const [favorites, setFavorites] = useState(() => loadStorage('av3_favs', ['p1']));
  const [recentlyViewed, setRecentlyViewed] = useState(() => loadStorage('av3_recent', []));
  const [soundEnabled, setSoundEnabled] = useState(() => loadStorage('av3_sound', true));

  const [activeView, setActiveView] = useState('storefront');
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [directCheckoutItems, setDirectCheckoutItems] = useState(null);
  const [lastPlacedOrder, setLastPlacedOrder] = useState(null);
  const [ownerTab, setOwnerTab] = useState('live');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [addedBtnIds, setAddedBtnIds] = useState({});
  const [cartPop, setCartPop] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => { localStorage.setItem('av3_dark', JSON.stringify(darkMode)); }, [darkMode]);
  useEffect(() => { localStorage.setItem('av3_paused', JSON.stringify(storePaused)); }, [storePaused]);
  useEffect(() => { localStorage.setItem('av3_products', JSON.stringify(products)); }, [products]);
  useEffect(() => { localStorage.setItem('av3_customers', JSON.stringify(customers)); }, [customers]);
  useEffect(() => { localStorage.setItem('av3_reviews', JSON.stringify(reviews)); }, [reviews]);
  useEffect(() => { localStorage.setItem('av3_orders', JSON.stringify(orders)); }, [orders]);
  useEffect(() => { localStorage.setItem('av3_offline', JSON.stringify(offlineSales)); }, [offlineSales]);
  useEffect(() => { localStorage.setItem('av3_expenses', JSON.stringify(expenses)); }, [expenses]);
  useEffect(() => { localStorage.setItem('av3_cart', JSON.stringify(cart)); }, [cart]);
  useEffect(() => { localStorage.setItem('av3_favs', JSON.stringify(favorites)); }, [favorites]);
  useEffect(() => { localStorage.setItem('av3_recent', JSON.stringify(recentlyViewed)); }, [recentlyViewed]);
  useEffect(() => { localStorage.setItem('av3_sound', JSON.stringify(soundEnabled)); }, [soundEnabled]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => setToast(null), 3500);
  };

  const refreshAuthAndOrders = async () => {
    try {
      const current = await getCurrentUserProfile();
      setAuthSession(current);
      if (current) {
        const data = await fetchOrders();
        setLiveOrders(data);
      } else {
        setLiveOrders([]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    refreshAuthAndOrders();
  }, []);

  useEffect(() => {
    if (!authSession) return;
    const unsub = subscribeToOrders({
      onNewOrder: (newOrder) => {
        setLiveOrders((prev) => [newOrder, ...prev]);
        if (soundEnabled) playOrderChime();
        showToast(`New live order: ${newOrder.order_code || 'Order'}`, 'celebrate');
      },
      onOrderUpdated: (updated) => {
        setLiveOrders((prev) => prev.map((o) => (o.id === updated.id ? { ...o, ...updated } : o)));
      }
    });
    return unsub;
  }, [authSession, soundEnabled]);

  const activeCustomer = useMemo(() => {
    if (!authSession?.profile) return null;
    const existing = customers.find((c) => c.phone === authSession.profile.phone);
    return {
      id: authSession.user.id,
      name: authSession.profile.full_name || 'Customer',
      phone: authSession.profile.phone || '',
      loyaltyPoints: existing?.loyaltyPoints || 0,
      addresses: existing?.addresses || []
    };
  }, [authSession, customers]);

  const navigate = (view, productId = null) => {
    if (view === 'checkout' && !isLoggedIn) {
      setRedirectAfterLogin('checkout');
      showToast('Please login first to place an order', 'error');
      setActiveView('login');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (view !== 'checkout') setDirectCheckoutItems(null);
    if (productId) {
      setSelectedProductId(productId);
      setRecentlyViewed((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 6));
    }
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRealLogout = async () => {
    await signOutUser();
    setAuthSession(null);
    setLiveOrders([]);
    navigate('storefront');
    showToast('Logged out successfully');
  };

  const buildCartItem = (product, options = {}) => {
    const qty = options.qty || 1;
    const isPreOrder = options.isPreOrder || product.stock <= 0 || storePaused;
    const weight = options.weight || (product.hasWeight ? '500g' : 'Regular');
    const flavor = options.flavor || '';
    const eggType = options.eggType || 'Eggless';
    const message = (options.message || '').trim();
    const photoPreview = options.photoPreview || '';
    const mult = product.hasWeight ? (WEIGHT_MULT[weight] || 1) : 1;
    const originalPrice = Math.round(product.price * mult);
    const price = options.overridePrice != null ? options.overridePrice : originalPrice;
    const comboGroup = options.comboGroup || null;
    const cartKey = `${product.id}_${weight}_${flavor}_${eggType}_${message}_${isPreOrder ? 'PRE' : 'NOW'}_${comboGroup || 'STD'}_${photoPreview ? 'IMG' : ''}`;
    return {
      cartKey,
      id: product.id,
      name: product.name,
      emoji: product.emoji,
      imageUrl: product.imageUrl || '',
      weight,
      flavor,
      eggType,
      message,
      photoPreview,
      isPreOrder,
      comboGroup,
      originalPrice,
      price,
      qty
    };
  };

  const addToCart = (product, options = {}) => {
    const newItem = buildCartItem(product, options);
    if (!newItem.isPreOrder) {
      const existingQty = cart
        .filter((i) => i.id === product.id && !i.isPreOrder)
        .reduce((s, i) => s + i.qty, 0);
      if (existingQty + newItem.qty > product.stock) {
        showToast(`Only ${product.stock} left in stock for today.`, 'error');
        return false;
      }
    }

    setCart((prev) => {
      const existing = prev.find((i) => i.cartKey === newItem.cartKey);
      if (existing) {
        return prev.map((i) => (i.cartKey === newItem.cartKey ? { ...i, qty: i.qty + newItem.qty } : i));
      }
      return [...prev, newItem];
    });

    setAddedBtnIds((prev) => ({ ...prev, [product.id]: true }));
    setTimeout(() => setAddedBtnIds((prev) => ({ ...prev, [product.id]: false })), 1100);
    setCartPop(true);
    setTimeout(() => setCartPop(false), 360);
    showToast(`${newItem.isPreOrder ? 'Pre-Order added:' : 'Added'} ${product.name} (${newItem.weight})`);
    return true;
  };

  const updateCartQty = (cartKey, delta) => {
    setCart((prev) =>
      prev
        .map((i) => {
          if (i.cartKey !== cartKey) return i;
          const nextQty = i.qty + delta;
          if (delta > 0 && !i.isPreOrder) {
            const prod = products.find((p) => p.id === i.id);
            const totalOther = prev
              .filter((x) => x.id === i.id && x.cartKey !== cartKey && !x.isPreOrder)
              .reduce((s, x) => s + x.qty, 0);
            if (prod && totalOther + nextQty > prod.stock) {
              showToast(`Max available stock reached (${prod.stock}).`, 'error');
              return i;
            }
          }
          return { ...i, qty: nextQty };
        })
        .filter((i) => i.qty > 0)
    );
  };

  const handleBuyNow = (product, options, extras = []) => {
    const primary = buildCartItem(product, options);
    const extraItems = extras.map((ex) => buildCartItem(ex, { qty: 1 }));
    setDirectCheckoutItems([primary, ...extraItems]);
    if (!isLoggedIn) {
      setRedirectAfterLogin('checkout');
      showToast('Please login first to place your order', 'error');
      setActiveView('login');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setActiveView('checkout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const deductStock = (items) => {
    setProducts((prev) =>
      prev.map((prod) => {
        const used = items
          .filter((it) => it.id === prod.id && !it.isPreOrder)
          .reduce((s, it) => s + it.qty, 0);
        if (used > 0) return { ...prod, stock: Math.max(0, prod.stock - used) };
        return prod;
      })
    );
  };

  const restoreStock = (items) => {
    setProducts((prev) =>
      prev.map((prod) => {
        const back = items
          .filter((it) => it.id === prod.id && !it.isPreOrder)
          .reduce((s, it) => s + it.qty, 0);
        if (back > 0) return { ...prod, stock: prod.stock + back };
        return prod;
      })
    );
  };

  const handlePlaceOrder = async (details, itemsToOrder) => {
    if (!isLoggedIn) {
      setRedirectAfterLogin('checkout');
      showToast('Please login first to place your order', 'error');
      setActiveView('login');
      return;
    }

    for (const item of itemsToOrder) {
      if (!item.isPreOrder) {
        const prod = products.find((p) => p.id === item.id);
        const totalReq = itemsToOrder
          .filter((x) => x.id === item.id && !x.isPreOrder)
          .reduce((s, x) => s + x.qty, 0);
        if (!prod || prod.stock < totalReq) {
          showToast(`Stock changed! Only ${prod?.stock ?? 0} ${item.name} left.`, 'error');
          return;
        }
      }
    }

    try {
      const dbOrder = await placeCodOrder({
        customerId: authSession.user.id,
        customerName: details.name,
        customerPhone: details.phone,
        fulfillmentType: details.type === 'Pickup' ? 'pickup' : 'delivery',
        deliveryArea: details.type === 'Pickup' ? null : details.areaLabel,
        deliveryAddress: details.type === 'Pickup' ? 'Store Pickup - Township, Mathura' : details.address,
        scheduledDate: details.scheduledDate,
        scheduledSlot: details.slot,
        subtotal: details.subtotal,
        comboDiscount: details.comboDiscount,
        couponCode: details.couponCode || null,
        couponDiscount: details.discount,
        deliveryFee: details.deliveryFee,
        totalAmount: details.grandTotal,
        items: itemsToOrder.map((it) => ({
          name: it.name,
          variant: it.weight,
          flavor: it.flavor,
          isEggless: it.eggType !== 'With Egg',
          cakeMessage: it.message,
          qty: it.qty,
          price: it.price
        }))
      });

      const orderId = dbOrder?.order_code || generateUniqueOrderId();
      const newOrder = {
        id: orderId,
        customerId: authSession.user.id,
        customerName: details.name,
        customerPhone: details.phone,
        type: details.type,
        areaId: details.areaId,
        areaLabel: details.areaLabel,
        address: details.type === 'Pickup' ? 'Store Pickup - Township, Mathura' : details.address,
        scheduledDate: details.scheduledDate,
        slot: details.slot,
        items: itemsToOrder,
        subtotal: details.subtotal,
        comboDiscount: details.comboDiscount,
        couponCode: details.couponCode,
        discount: details.discount,
        loyaltyRedeemed: details.loyaltyRedeemed,
        deliveryFee: details.deliveryFee,
        tax: details.tax,
        total: details.grandTotal,
        paymentMethod: 'Pay at Pickup / COD',
        utr: '',
        paymentStatus: 'Unpaid',
        isPriority: false,
        status: 'Pending',
        refundStatus: null,
        cancelReason: '',
        createdAt: new Date().toISOString()
      };

      deductStock(itemsToOrder);
      setOrders((prev) => [newOrder, ...prev]);
      await refreshAuthAndOrders();

      if (directCheckoutItems) {
        setDirectCheckoutItems(null);
      } else {
        setCart([]);
      }

      setLastPlacedOrder(newOrder);
      showToast(`Order ${orderId} placed!`, 'celebrate');
      setActiveView('order-success');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      showToast(err.message || 'Could not place order. Check Supabase permissions.', 'error');
    }
  };

  const isVerifiedBuyer = (productId) => {
    if (!activeCustomer) return false;
    return orders.some(
      (o) =>
        (o.customerId === activeCustomer.id || o.customerPhone === activeCustomer.phone) &&
        o.status === 'Completed' &&
        o.items.some((i) => i.id === productId)
    );
  };

  const handleAddReview = (productId, rating, comment) => {
    if (!isVerifiedBuyer(productId)) {
      showToast('Only customers with a completed order for this item can review.', 'error');
      return;
    }
    const newRev = {
      id: `rev-${Date.now()}`,
      productId,
      user: activeCustomer.name,
      rating,
      comment,
      date: 'Just now',
      verified: true
    };
    setReviews((prev) => [newRev, ...prev]);
    showToast('Verified review published!');
  };

  const handleAddAddress = (addr) => {
    if (!activeCustomer) return;
    setCustomers((prev) => {
      const exists = prev.some((c) => c.phone === activeCustomer.phone);
      if (exists) {
        return prev.map((c) =>
          c.phone === activeCustomer.phone
            ? { ...c, addresses: [...c.addresses, { id: `addr-${Date.now()}`, ...addr }] }
            : c
        );
      }
      return [...prev, { ...activeCustomer, addresses: [{ id: `addr-${Date.now()}`, ...addr }] }];
    });
    showToast('New address saved to profile.');
  };

  const cartCount = useMemo(() => cart.reduce((s, i) => s + i.qty, 0), [cart]);
  const cartSubtotal = useMemo(() => cart.reduce((s, i) => s + i.price * i.qty, 0), [cart]);
  const checkoutItems = directCheckoutItems || cart;
  const selectedProduct = products.find((p) => p.id === selectedProductId) || products[0];

  const themeBg = darkMode ? 'bg-[#140F0C] text-[#F5EDE4]' : 'bg-[#FAF6F1] text-[#2C1A12]';
  const glassCard = darkMode
    ? 'bg-[#221914]/85 border-amber-200/10 text-[#F5EDE4]'
    : 'bg-white/85 border-amber-900/10 text-[#2C1A12]';
  const mutedText = darkMode ? 'text-amber-100/65' : 'text-amber-900/70';

  return (
    <div className={`min-h-screen transition-colors duration-300 ${themeBg}`}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        .font-serif-display { font-family: 'Playfair Display', Georgia, serif; }
        body { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; }
        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .page-enter { animation: fadeSlideUp 0.3s ease both; }
        @keyframes softPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.55); }
          50% { box-shadow: 0 0 0 8px rgba(245, 158, 11, 0); }
        }
        .priority-pulse { animation: softPulse 2s infinite; }
        @keyframes springPop {
          0% { transform: scale(1); }
          45% { transform: scale(1.25); }
          100% { transform: scale(1); }
        }
        .cart-pop { animation: springPop 0.35s ease; }
        @media print {
          body * { visibility: hidden; }
          #printable-receipt, #printable-receipt * { visibility: visible; }
          #printable-receipt { position: absolute; left: 0; top: 0; width: 100%; background: #fff !important; color: #000 !important; padding: 16px; }
        }
      `}</style>

      {/* Ambient Glow */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
        <div className={`absolute -top-24 -left-24 w-96 h-96 rounded-full blur-3xl ${darkMode ? 'bg-amber-700/15' : 'bg-amber-300/25'}`} />
        <div className={`absolute top-1/3 -right-24 w-96 h-96 rounded-full blur-3xl ${darkMode ? 'bg-orange-800/15' : 'bg-orange-200/30'}`} />
      </div>

      {/* Store Paused Banner */}
      {storePaused && (
        <div className="bg-gradient-to-r from-red-700 via-amber-700 to-red-700 text-white text-center px-4 py-2 text-xs sm:text-sm font-bold flex items-center justify-center gap-2">
          <PauseCircle className="w-4 h-4 shrink-0" />
          Shop Closed — Accepting Pre-Orders for Tomorrow Morning
        </div>
      )}

      {/* HEADER */}
      <header className={`sticky top-0 z-40 backdrop-blur-xl border-b ${darkMode ? 'bg-[#1B130F]/85 border-amber-200/10' : 'bg-white/80 border-amber-900/10'} shadow-sm`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          <button onClick={() => navigate('storefront')} className="flex items-center gap-2.5 text-left group">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#4A2C1D] to-[#9A6332] flex items-center justify-center text-xl shadow-md group-hover:scale-105 transition">
              🍰
            </div>
            <div className="leading-tight">
              <div className="font-serif-display font-bold text-sm sm:text-base tracking-tight">A V Bakery & Confectionary</div>
              <div className={`text-[11px] flex items-center gap-1 font-medium ${mutedText}`}>
                <MapPin className="w-3 h-3" /> Township, Mathura
              </div>
            </div>
          </button>

          <nav className={`hidden lg:flex items-center p-1 rounded-2xl border ${darkMode ? 'bg-black/25 border-amber-200/10' : 'bg-amber-950/5 border-amber-900/10'}`}>
            {[
              { id: 'storefront', label: 'Storefront', icon: Store },
              { id: 'party', label: 'Party', icon: PartyPopper },
              { id: 'combos', label: 'Combo Box', icon: Gift },
              { id: 'my-orders', label: 'My Orders', icon: Package },
              { id: 'owner', label: 'Staff Portal', icon: ShieldCheck }
            ].map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id || (item.id === 'storefront' && activeView === 'product');
              return (
                <button
                  key={item.id}
                  onClick={() => navigate(item.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                    active
                      ? item.id === 'owner'
                        ? 'bg-gradient-to-r from-[#3A2216] to-[#7A4B2A] text-amber-50 shadow-sm'
                        : darkMode
                          ? 'bg-amber-500/20 text-amber-100'
                          : 'bg-white text-[#2C1A12] shadow-sm'
                      : `${mutedText} hover:text-amber-600`
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" /> {item.label}
                </button>
              );
            })}
          </nav>

          {/* Header Right Actions: Dark Mode -> Login/Logout -> Cart */}
          <div className="flex items-center gap-2">
            {isLoggedIn && (
              <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500/15 text-amber-600 text-[11px] font-bold">
                <Award className="w-3.5 h-3.5" /> {authSession.profile?.full_name?.split(' ')[0]}
              </span>
            )}
            <button
              onClick={() => setDarkMode((d) => !d)}
              className={`p-2 rounded-xl border transition ${darkMode ? 'bg-amber-950/60 border-amber-200/15 text-amber-300' : 'bg-white border-amber-900/10 text-amber-800'}`}
              title="Toggle Theme"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={() => (isLoggedIn ? handleRealLogout() : navigate('login'))}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs sm:text-sm font-bold transition ${darkMode ? 'bg-amber-950/60 border-amber-200/15 text-amber-100 hover:bg-amber-900/50' : 'bg-white border-amber-900/10 text-amber-900 hover:bg-amber-50'}`}
              title={isLoggedIn ? `Logout (${authSession.profile?.full_name})` : 'Login / Sign Up'}
            >
              {isLoggedIn ? (
                <>
                  <LogOut className="w-4 h-4" />
                  <span className="hidden sm:inline">Logout</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span className="hidden sm:inline">Login</span>
                </>
              )}
            </button>
            <button
              onClick={() => setIsCartOpen(true)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white text-xs sm:text-sm font-bold shadow-md transition active:scale-95 ${cartPop ? 'cart-pop' : ''}`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Cart</span>
              {cartCount > 0 && (
                <span className="px-1.5 py-0.5 text-[11px] font-extrabold bg-white text-amber-900 rounded-full leading-none">{cartCount}</span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        <div className={`flex lg:hidden overflow-x-auto border-t px-2 py-1.5 gap-1 ${darkMode ? 'border-amber-200/10 bg-black/20' : 'border-amber-900/10 bg-white/60'}`}>
          {[
            { id: 'storefront', label: 'Store' },
            { id: 'party', label: 'Party' },
            { id: 'combos', label: 'Combos' },
            { id: 'my-orders', label: 'Orders' },
            { id: 'owner', label: 'Staff' }
          ].map((nav) => (
            <button
              key={nav.id}
              onClick={() => navigate(nav.id)}
              className={`whitespace-nowrap flex-1 px-3 py-1.5 rounded-xl text-xs font-bold transition ${activeView === nav.id ? 'bg-amber-700 text-white' : mutedText}`}
            >
              {nav.label}
            </button>
          ))}
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 pb-20">
        {activeView === 'login' && (
          <div className="page-enter">
            <AuthPage
              onAuthSuccess={async () => {
                await refreshAuthAndOrders();
                const target = redirectAfterLogin || 'storefront';
                setRedirectAfterLogin('storefront');
                setActiveView(target);
                showToast('Welcome! You are logged in.');
              }}
              onBack={() => navigate('storefront')}
              darkMode={darkMode}
              glassCard={glassCard}
              mutedText={mutedText}
            />
          </div>
        )}

        {activeView === 'storefront' && (
          <div className="page-enter">
            <StorefrontView
              products={products.filter((p) => !p.hidden)}
              recentlyViewed={recentlyViewed.map((id) => products.find((p) => p.id === id)).filter(Boolean)}
              selectedCategory={selectedCategory}
              setSelectedCategory={setSelectedCategory}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              favorites={favorites}
              toggleFavorite={(id) =>
                setFavorites((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
              }
              addedBtnIds={addedBtnIds}
              storePaused={storePaused}
              onOpenProduct={(id) => navigate('product', id)}
              onQuickAdd={(prod) => addToCart(prod, { isPreOrder: storePaused || prod.stock <= 0 })}
              onGoCombos={() => navigate('combos')}
              darkMode={darkMode}
              glassCard={glassCard}
              mutedText={mutedText}
            />
          </div>
        )}

        {activeView === 'party' && (
          <div className="page-enter">
            <PartyView
              products={products.filter((p) => p.category === 'Party & Celebrations' && !p.hidden)}
              addedBtnIds={addedBtnIds}
              onOpenProduct={(id) => navigate('product', id)}
              onQuickAdd={(prod) => addToCart(prod, { isPreOrder: storePaused || prod.stock <= 0 })}
              glassCard={glassCard}
              mutedText={mutedText}
            />
          </div>
        )}

        {activeView === 'combos' && (
          <div className="page-enter">
            <ComboBoxBuilderView
              products={products.filter((p) => !p.hidden)}
              onAddBundle={(bundleItems) => {
                const comboGroup = `COMBO-${Date.now()}`;
                bundleItems.forEach((it) => {
                  addToCart(it.product, {
                    qty: it.qty,
                    overridePrice: it.discountedPrice,
                    comboGroup
                  });
                });
                setIsCartOpen(true);
              }}
              glassCard={glassCard}
              mutedText={mutedText}
            />
          </div>
        )}

        {activeView === 'product' && selectedProduct && (
          <div className="page-enter">
            <ProductDetailPage
              product={selectedProduct}
              partyItems={products.filter((p) => p.category === 'Party & Celebrations' && !p.hidden)}
              reviews={reviews.filter((r) => r.productId === selectedProduct.id)}
              verifiedBuyer={isVerifiedBuyer(selectedProduct.id)}
              customer={activeCustomer}
              storePaused={storePaused}
              onBack={() => navigate('storefront')}
              onAddToCart={addToCart}
              onBuyNow={handleBuyNow}
              onSubmitReview={(rating, comment) => handleAddReview(selectedProduct.id, rating, comment)}
              showToast={showToast}
              darkMode={darkMode}
              glassCard={glassCard}
              mutedText={mutedText}
            />
          </div>
        )}

        {activeView === 'checkout' && (
          <div className="page-enter">
            <CheckoutPage
              items={checkoutItems}
              isDirectBuy={Boolean(directCheckoutItems)}
              customer={activeCustomer}
              orders={orders}
              onAddAddress={handleAddAddress}
              onBack={() => navigate('storefront')}
              onPlaceOrder={(details) => handlePlaceOrder(details, checkoutItems)}
              showToast={showToast}
              darkMode={darkMode}
              glassCard={glassCard}
              mutedText={mutedText}
            />
          </div>
        )}

        {activeView === 'order-success' && lastPlacedOrder && (
          <div className="page-enter">
            <OrderSuccessPage
              order={lastPlacedOrder}
              onTrack={() => navigate('my-orders')}
              onContinue={() => navigate('storefront')}
              glassCard={glassCard}
              mutedText={mutedText}
            />
          </div>
        )}

        {activeView === 'my-orders' && (
          <div className="page-enter">
            <MyOrdersPage
              authSession={authSession}
              liveOrders={liveOrders}
              onGoLogin={() => {
                setRedirectAfterLogin('my-orders');
                navigate('login');
              }}
              onLogout={handleRealLogout}
              onReorder={(order) => {
                const list = order.order_items || order.items || [];
                list.forEach((it) => {
                  const found = products.find((p) => p.name === (it.product_name || it.name));
                  if (found) addToCart(found, { qty: it.quantity || it.qty || 1 });
                });
                setIsCartOpen(true);
              }}
              glassCard={glassCard}
              mutedText={mutedText}
            />
          </div>
        )}

        {activeView === 'owner' && (
          <div className="page-enter">
            <OwnerPortalView
              authSession={authSession}
              isStaffUser={isStaffUser}
              liveOrders={liveOrders}
              onRefreshLiveOrders={refreshAuthAndOrders}
              onGoLogin={() => {
                setRedirectAfterLogin('owner');
                navigate('login');
              }}
              onLogout={handleRealLogout}
              ownerTab={ownerTab}
              setOwnerTab={setOwnerTab}
              storePaused={storePaused}
              setStorePaused={setStorePaused}
              orders={orders}
              setOrders={setOrders}
              customers={customers}
              offlineSales={offlineSales}
              setOfflineSales={setOfflineSales}
              expenses={expenses}
              setExpenses={setExpenses}
              products={products}
              setProducts={setProducts}
              deductStock={deductStock}
              restoreStock={restoreStock}
              soundEnabled={soundEnabled}
              setSoundEnabled={setSoundEnabled}
              showToast={showToast}
              darkMode={darkMode}
              glassCard={glassCard}
              mutedText={mutedText}
            />
          </div>
        )}
      </main>

      <footer className={`border-t py-6 px-4 text-center text-xs ${darkMode ? 'border-amber-200/10 bg-black/20 text-amber-100/60' : 'border-amber-900/10 bg-white/60 text-amber-900/70'}`}>
        <p className="font-semibold">A V Bakery & Confectionary • Township, Mathura (UP 281006)</p>
        <p className="mt-1">100% Pure Eggless Options • Open Daily 8:00 AM – 10:00 PM • +91 98765 43210</p>
      </footer>

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        subtotal={cartSubtotal}
        updateQty={updateCartQty}
        onCheckout={() => {
          setIsCartOpen(false);
          setDirectCheckoutItems(null);
          navigate('checkout');
        }}
        darkMode={darkMode}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 page-enter">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-2xl border backdrop-blur-xl text-sm font-semibold ${
              toast.type === 'error'
                ? 'bg-red-900/95 text-white border-red-400/40'
                : toast.type === 'celebrate'
                  ? 'bg-gradient-to-r from-amber-600 to-emerald-700 text-white border-amber-300/60'
                  : 'bg-[#2C1A12]/95 text-amber-50 border-amber-400/30'
            }`}
          >
            {toast.type === 'error' ? <AlertCircle className="w-4 h-4 text-red-300" /> : <CheckCircle2 className="w-4 h-4 text-amber-300" />}
            {toast.message}
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// DEDICATED SUPABASE AUTH PAGE (LOGIN / SIGN UP)
// ==========================================

function AuthPage({ onAuthSuccess, onBack, darkMode, glassCard, mutedText }) {
  const [mode, setMode] = useState('login');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      if (mode === 'signup') {
        await signUpCustomer({ fullName, phone, email, password });
      } else {
        await signInUser({ email, password });
      }
      await onAuthSuccess();
    } catch (err) {
      setErrorMsg(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto my-8 space-y-4">
      <button onClick={onBack} className={`inline-flex items-center gap-1.5 text-sm font-bold hover:text-amber-600 ${mutedText}`}>
        <ArrowLeft className="w-4 h-4" /> Back to Storefront
      </button>

      <div className={`rounded-3xl border p-8 shadow-xl space-y-5 ${glassCard}`}>
        <div className="text-center space-y-1">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-[#2C1A12] to-[#7A4B2A] flex items-center justify-center text-amber-100 mb-2">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="font-serif-display text-2xl font-bold">
            {mode === 'login' ? 'Sign In' : 'Create Customer Account'}
          </h1>
          <p className={`text-xs ${mutedText}`}>
            {mode === 'login'
              ? 'Login with your customer or shop owner account.'
              : 'Sign up to place orders and track them live.'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => { setMode('login'); setErrorMsg(''); }}
            className={`py-2 rounded-xl text-xs font-bold border ${mode === 'login' ? 'bg-amber-600 text-white border-amber-600' : 'border-amber-500/20'}`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => { setMode('signup'); setErrorMsg(''); }}
            className={`py-2 rounded-xl text-xs font-bold border ${mode === 'signup' ? 'bg-amber-600 text-white border-amber-600' : 'border-amber-500/20'}`}
          >
            New Sign Up
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-500 text-xs font-bold">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'signup' && (
            <>
              <input
                type="text"
                required
                placeholder="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`}
              />
              <input
                type="tel"
                required
                maxLength={10}
                placeholder="10-digit Mobile Number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`}
              />
            </>
          )}
          <input
            type="email"
            required
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`}
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Password (min 6 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`}
          />
          <button
            disabled={loading}
            type="submit"
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-bold text-sm shadow-lg"
          >
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// STOREFRONT & PARTY VIEWS
// ==========================================

function ProductCard({ product, isFav, isAdded, storePaused, onToggleFav, onOpen, onQuickAdd, darkMode, glassCard, mutedText }) {
  const soldOut = product.stock <= 0;
  return (
    <div className={`group backdrop-blur-xl rounded-3xl border overflow-hidden shadow-sm hover:shadow-xl transition duration-300 flex flex-col ${glassCard}`}>
      <div onClick={() => onOpen(product.id)} className={`cursor-pointer relative h-44 bg-gradient-to-br ${product.gradient} flex items-center justify-center overflow-hidden`}>
        {product.imageUrl ? (
          <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
        ) : (
          <span className="text-6xl group-hover:scale-110 transition duration-300 select-none">{product.emoji}</span>
        )}
        <button
          onClick={(e) => { e.stopPropagation(); onToggleFav(product.id); }}
          className="absolute top-3 left-3 w-8 h-8 rounded-full bg-black/35 backdrop-blur-md flex items-center justify-center text-white"
        >
          <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-400 text-rose-400' : ''}`} />
        </button>
        <div className="absolute top-3 right-3">
          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold shadow ${soldOut ? 'bg-red-600 text-white' : product.stock <= 5 ? 'bg-orange-500 text-white priority-pulse' : 'bg-white/95 text-emerald-800'}`}>
            {soldOut ? 'Sold Out' : `${product.stock} left`}
          </span>
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-bold text-amber-600 uppercase tracking-wider">{product.category}</span>
          <span className="flex items-center gap-0.5 font-bold text-amber-500"><Star className="w-3 h-3 fill-amber-400" /> {product.rating}</span>
        </div>
        <button onClick={() => onOpen(product.id)} className="text-left font-bold text-base mt-1 hover:text-amber-600 transition">{product.name}</button>
        <p className={`text-xs mt-1 line-clamp-2 flex-1 ${mutedText}`}>{product.description}</p>

        <div className={`flex items-center justify-between mt-4 pt-3 border-t ${darkMode ? 'border-amber-200/10' : 'border-amber-900/10'}`}>
          <div>
            <span className="text-lg font-extrabold">₹{product.price}</span>
            {product.hasWeight && <span className={`text-[10px] block ${mutedText}`}>500g onwards</span>}
          </div>
          <div className="flex gap-1.5">
            <button onClick={() => onOpen(product.id)} className={`px-2.5 py-2 rounded-xl text-[11px] font-bold border ${darkMode ? 'border-amber-200/20' : 'border-amber-900/15'}`}>Details</button>
            <button
              onClick={() => onQuickAdd(product)}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1 transition active:scale-95 ${
                isAdded ? 'bg-emerald-600 text-white' : soldOut || storePaused ? 'bg-indigo-600 text-white' : 'bg-gradient-to-r from-amber-600 to-amber-700 text-white shadow'
              }`}
            >
              {isAdded ? <><Check className="w-3.5 h-3.5" /> Added</> : soldOut || storePaused ? 'Pre-Order' : <><Plus className="w-3.5 h-3.5" /> Add</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function StorefrontView({
  products, recentlyViewed, selectedCategory, setSelectedCategory, searchQuery, setSearchQuery,
  favorites, toggleFavorite, addedBtnIds, storePaused, onOpenProduct, onQuickAdd, onGoCombos,
  darkMode, glassCard, mutedText
}) {
  const filtered = products.filter((p) => {
    const matchCat = selectedCategory === 'All' || p.category === selectedCategory;
    const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#2C1A12] via-[#4A2C1D] to-[#7A4B2A] text-amber-50 p-6 sm:p-10 shadow-xl border border-amber-500/20">
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/30 text-amber-200 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" /> Fresh Daily • Eggless Options • Mathura Area Delivery from ₹20
          </div>
          <h1 className="font-serif-display text-3xl sm:text-5xl font-bold tracking-tight leading-tight">
            Fresh Artisan Cakes & Celebrations Delivered Fast.
          </h1>
          <p className="text-amber-100/80 text-sm sm:text-base">
            Earn 1 Loyalty Point per ₹100 spent, schedule advance birthday deliveries, upload photo-cake references, and enjoy verified customer reviews.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <a href="#catalog" className="px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 text-[#2C1A12] font-bold text-sm shadow-lg">Browse Menu</a>
            <button onClick={onGoCombos} className="px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/25 text-white font-bold text-sm">🎁 Combo Box (10% Off)</button>
          </div>
        </div>
        <div className="hidden lg:block absolute right-10 top-1/2 -translate-y-1/2 text-[140px] select-none">🎂</div>
      </section>

      <div id="catalog" className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`whitespace-nowrap px-4 py-2 rounded-2xl text-xs sm:text-sm font-semibold border transition ${
                selectedCategory === cat ? 'bg-gradient-to-r from-[#2C1A12] to-[#5C3A21] text-amber-50 border-transparent shadow' : glassCard
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-45" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search cakes, puffs, balloons..."
            className={`w-full pl-10 pr-4 py-2.5 rounded-2xl border text-sm ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {filtered.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            isFav={favorites.includes(product.id)}
            isAdded={addedBtnIds[product.id]}
            storePaused={storePaused}
            onToggleFav={toggleFavorite}
            onOpen={onOpenProduct}
            onQuickAdd={onQuickAdd}
            darkMode={darkMode}
            glassCard={glassCard}
            mutedText={mutedText}
          />
        ))}
      </div>

      {recentlyViewed.length > 0 && (
        <section className={`rounded-3xl border p-5 space-y-3 ${glassCard}`}>
          <h3 className="font-bold text-sm flex items-center gap-2"><History className="w-4 h-4 text-amber-600" /> Recently Viewed</h3>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {recentlyViewed.map((p) => (
              <button key={p.id} onClick={() => onOpenProduct(p.id)} className={`shrink-0 flex items-center gap-2.5 px-3 py-2 rounded-2xl border text-left hover:border-amber-500 transition ${darkMode ? 'bg-black/25 border-amber-200/10' : 'bg-amber-50/50 border-amber-900/10'}`}>
                <span className="text-2xl">{p.emoji}</span>
                <div className="text-xs"><div className="font-bold">{p.name}</div><div className={mutedText}>₹{p.price}</div></div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function PartyView({ products, addedBtnIds, onOpenProduct, onQuickAdd, glassCard, mutedText }) {
  return (
    <div className="space-y-6">
      <div className="rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-purple-900 via-pink-800 to-amber-700 text-white shadow-xl">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold bg-white/15 px-3 py-1 rounded-full mb-2"><PartyPopper className="w-4 h-4" /> Celebration Essentials</div>
        <h1 className="font-serif-display text-3xl font-bold">Party & Celebrations Store</h1>
        <p className="text-sm text-white/85 mt-1">Balloons, magic candles, sparklers & foil banners delivered with your cake.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} isFav={false} isAdded={addedBtnIds[product.id]} storePaused={false} onToggleFav={() => {}} onOpen={onOpenProduct} onQuickAdd={onQuickAdd} darkMode={false} glassCard={glassCard} mutedText={mutedText} />
        ))}
      </div>
    </div>
  );
}

// ==========================================
// PRODUCT DETAIL PAGE
// ==========================================

function ProductDetailPage({
  product, partyItems, reviews, verifiedBuyer, customer, storePaused,
  onBack, onAddToCart, onBuyNow, onSubmitReview, showToast, darkMode, glassCard, mutedText
}) {
  const [weight, setWeight] = useState(product.hasWeight ? '500g' : 'Regular');
  const [flavor, setFlavor] = useState(FLAVORS[0]);
  const [eggType, setEggType] = useState('Eggless');
  const [message, setMessage] = useState('');
  const [photoPreview, setPhotoPreview] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [qty, setQty] = useState(1);
  const [selectedAreaId, setSelectedAreaId] = useState('township');
  const [bundledIds, setBundledIds] = useState([]);
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState('');

  const soldOut = product.stock <= 0 || storePaused;
  const mult = product.hasWeight ? (WEIGHT_MULT[weight] || 1) : 1;
  const unitPrice = Math.round(product.price * mult);
  const area = MATHURA_AREAS.find((a) => a.id === selectedAreaId) || MATHURA_AREAS[1];
  const bundleList = partyItems.slice(0, 3);

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    setUploadError('');
    if (!file) return;
    const check = validateImageFile(file);
    if (!check.ok) {
      setUploadError(check.error);
      showToast(check.error, 'error');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(String(reader.result));
    reader.readAsDataURL(file);
  };

  const buildOpts = () => ({
    weight,
    flavor: product.hasWeight ? flavor : '',
    eggType,
    message,
    photoPreview,
    qty,
    isPreOrder: soldOut
  });

  const handleAction = (isBuyNow) => {
    const extras = bundledIds.map((id) => partyItems.find((p) => p.id === id)).filter(Boolean);
    if (isBuyNow) {
      onBuyNow(product, buildOpts(), extras);
    } else {
      const ok = onAddToCart(product, buildOpts());
      if (ok) extras.forEach((p) => onAddToCart(p, { qty: 1 }));
    }
  };

  return (
    <div className="space-y-8">
      <button onClick={onBack} className={`inline-flex items-center gap-1.5 text-sm font-bold hover:text-amber-600 ${mutedText}`}>
        <ArrowLeft className="w-4 h-4" /> Back to Storefront
      </button>

      <div className={`rounded-3xl border p-6 sm:p-8 shadow-sm grid grid-cols-1 lg:grid-cols-2 gap-8 ${glassCard}`}>
        <div className="space-y-3">
          <div className={`relative h-80 sm:h-96 rounded-3xl bg-gradient-to-br ${product.gradient} flex items-center justify-center overflow-hidden shadow-lg`}>
            {photoPreview ? (
              <img src={photoPreview} alt="Reference preview" className="w-full h-full object-cover" />
            ) : product.imageUrl ? (
              <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
            ) : (
              <span className="text-[120px]">{product.emoji}</span>
            )}
            <div className="absolute top-4 left-4 flex gap-2">
              <span className="px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-bold">● Fresh</span>
              {product.eggless && <span className="px-3 py-1 rounded-full bg-white text-emerald-800 text-xs font-bold">EGGLESS</span>}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <div className="text-xs font-bold text-amber-600 uppercase tracking-wider">{product.category}</div>
            <h1 className="font-serif-display text-3xl font-bold mt-1">{product.name}</h1>
            <div className="flex flex-wrap items-center gap-3 mt-2 text-xs font-bold">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-600 text-white">{product.rating} <Star className="w-3 h-3 fill-white" /></span>
              <span className={mutedText}>{reviews.length} verified reviews</span>
              <span className={soldOut ? 'text-red-500' : 'text-amber-600'}>{soldOut ? 'Sold Out Today (Pre-Order Open)' : `${product.stock} in stock today`}</span>
            </div>
          </div>

          <div className="text-3xl font-extrabold">₹{unitPrice * qty} <span className={`text-xs font-medium ${mutedText}`}>(₹{unitPrice} each)</span></div>

          {product.hasWeight && (
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold opacity-80">Weight</label>
                <div className="grid grid-cols-4 gap-2 mt-1">
                  {WEIGHTS.map((w) => (
                    <button key={w} onClick={() => setWeight(w)} className={`py-2 rounded-xl text-xs font-bold border ${weight === w ? 'bg-amber-700 text-white border-amber-700' : 'border-amber-500/25'}`}>{w}</button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold opacity-80">Egg Type</label>
                  <div className="grid grid-cols-2 gap-1.5 mt-1">
                    {['Eggless', 'With Egg'].map((e) => (
                      <button key={e} onClick={() => setEggType(e)} className={`py-2 rounded-xl text-[11px] font-bold border ${eggType === e ? 'bg-emerald-700 text-white border-emerald-700' : 'border-amber-500/25'}`}>{e}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold opacity-80">Flavor</label>
                  <select value={flavor} onChange={(e) => setFlavor(e.target.value)} className={`mt-1 w-full px-3 py-2 rounded-xl border text-xs ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`}>
                    {FLAVORS.map((f) => <option key={f}>{f}</option>)}
                  </select>
                </div>
              </div>
              <input value={message} onChange={(e) => setMessage(e.target.value)} placeholder='Message on Cake (e.g. "Happy Birthday Priya")' maxLength={40} className={`w-full px-3 py-2.5 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`} />
              <div>
                <label className="text-xs font-bold opacity-80 flex items-center gap-1.5"><Upload className="w-3.5 h-3.5 text-amber-600" /> Photo-Cake Reference (JPEG/PNG/WebP, max 2MB)</label>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoUpload} className="mt-1 block w-full text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:bg-amber-600 file:text-white file:font-bold" />
                {uploadError && <p className="text-xs text-red-500 font-bold mt-1">{uploadError}</p>}
              </div>
            </div>
          )}

          <div className={`p-3 rounded-2xl border space-y-2 ${darkMode ? 'bg-black/20 border-amber-200/10' : 'bg-amber-50/70 border-amber-900/10'}`}>
            <select value={selectedAreaId} onChange={(e) => setSelectedAreaId(e.target.value)} className={`w-full px-3 py-1.5 rounded-xl border text-xs font-semibold ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`}>
              {MATHURA_AREAS.map((a) => <option key={a.id} value={a.id}>{a.label} ({a.pincode}) — ₹{a.fee}</option>)}
            </select>
            <div className="text-[11px] font-semibold flex items-center gap-1.5 text-emerald-600">
              <Truck className="w-3.5 h-3.5" /> {area.label}: {area.eta} • Delivery ₹{area.fee}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 border border-amber-500/25 rounded-xl px-3 py-2">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))}><Minus className="w-4 h-4" /></button>
              <span className="font-bold text-sm w-6 text-center">{qty}</span>
              <button onClick={() => setQty((q) => q + 1)}><Plus className="w-4 h-4" /></button>
            </div>
            <button onClick={() => handleAction(false)} className="flex-1 py-3 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm shadow">
              {soldOut ? 'Pre-Order' : 'Add to Cart'}
            </button>
            <button onClick={() => handleAction(true)} className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-[#2C1A12] to-[#5C3A21] text-amber-50 font-bold text-sm shadow">
              Buy Now
            </button>
          </div>
        </div>
      </div>

      <section className={`rounded-3xl border p-6 space-y-3 ${glassCard}`}>
        <h2 className="font-bold text-base flex items-center gap-2"><PartyPopper className="w-4 h-4 text-amber-600" /> Add Party Essentials</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {bundleList.map((item) => {
            const checked = bundledIds.includes(item.id);
            return (
              <label key={item.id} className={`cursor-pointer flex items-center gap-3 p-3 rounded-2xl border-2 transition ${checked ? 'border-amber-500 bg-amber-500/10' : 'border-amber-500/15'}`}>
                <input type="checkbox" checked={checked} onChange={() => setBundledIds((prev) => prev.includes(item.id) ? prev.filter((x) => x !== item.id) : [...prev, item.id])} className="accent-amber-600 w-4 h-4" />
                <span className="text-2xl">{item.emoji}</span>
                <div className="text-xs"><div className="font-bold">{item.name}</div><div className={mutedText}>+₹{item.price}</div></div>
              </label>
            );
          })}
        </div>
      </section>

      <div className={`rounded-3xl border p-6 space-y-4 ${glassCard}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-base">Customer Reviews ({reviews.length})</h3>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-600 text-[11px] font-bold">
            <ShieldCheck className="w-3.5 h-3.5" /> Verified Buyers Only
          </span>
        </div>

        {verifiedBuyer ? (
          <form onSubmit={(e) => { e.preventDefault(); if (!newComment.trim()) return; onSubmitReview(newRating, newComment.trim()); setNewComment(''); }} className="flex flex-col sm:flex-row gap-2">
            <select value={newRating} onChange={(e) => setNewRating(Number(e.target.value))} className={`px-3 py-2 rounded-xl border text-xs font-bold ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`}>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
            </select>
            <input value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="Write your verified review..." className={`flex-1 px-3 py-2 rounded-xl border text-xs ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`} />
            <button type="submit" className="px-4 py-2 rounded-xl bg-amber-700 text-white text-xs font-bold">Submit Review</button>
          </form>
        ) : (
          <div className={`p-3 rounded-2xl border text-xs flex items-center gap-2 ${darkMode ? 'bg-black/25 border-amber-200/10 text-amber-200' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
            <Lock className="w-4 h-4 shrink-0" />
            {customer
              ? 'Only customers who have a Completed order for this product can submit a review.'
              : 'Log in with an account that completed an order for this item to write a review.'}
          </div>
        )}

        <div className="space-y-3">
          {reviews.length === 0 ? (
            <p className={`text-xs ${mutedText}`}>No verified reviews yet.</p>
          ) : (
            reviews.map((r) => (
              <div key={r.id} className={`p-3.5 rounded-2xl border text-xs space-y-1 ${darkMode ? 'bg-black/20 border-amber-200/10' : 'bg-amber-50/40 border-amber-900/10'}`}>
                <div className="flex items-center justify-between">
                  <span className="font-bold flex items-center gap-1.5">{r.user} <span className="px-1.5 py-0.5 rounded bg-emerald-600/15 text-emerald-600 text-[10px]">Verified</span></span>
                  <span className="text-amber-500 font-bold">{'★'.repeat(r.rating)} <span className={mutedText}>• {r.date}</span></span>
                </div>
                <p className={mutedText}>{r.comment}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// ==========================================
// COMBO BOX BUILDER
// ==========================================

function ComboBoxBuilderView({ products, onAddBundle, glassCard, mutedText }) {
  const cakes = products.filter((p) => p.category === 'Cakes');
  const pastries = products.filter((p) => p.category === 'Pastries');
  const parties = products.filter((p) => p.category === 'Party & Celebrations');

  const [cakeId, setCakeId] = useState(cakes[0]?.id);
  const [pastryId, setPastryId] = useState(pastries[0]?.id);
  const [partyId, setPartyId] = useState(parties[0]?.id);

  const cake = cakes.find((c) => c.id === cakeId) || cakes[0];
  const pastry = pastries.find((p) => p.id === pastryId) || pastries[0];
  const party = parties.find((p) => p.id === partyId) || parties[0];

  const rawTotal = (cake?.price || 0) + (pastry?.price || 0) * 4 + (party?.price || 0);
  const discount = Math.round(rawTotal * 0.1);
  const finalTotal = rawTotal - discount;

  return (
    <div className="space-y-6">
      <div className="rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-[#2C1A12] via-amber-900 to-amber-700 text-amber-50 shadow-xl">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold bg-amber-400/20 px-3 py-1 rounded-full mb-2"><Gift className="w-4 h-4" /> Automatic 10% Combo Savings</div>
        <h1 className="font-serif-display text-3xl font-bold">Build Your Party Combo Box</h1>
        <p className="text-sm text-amber-100/80 mt-1">Exact original price vs. 10% discount breakdown is preserved on your invoice & KOT.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className={`rounded-3xl border p-5 space-y-2.5 ${glassCard}`}>
          <div className="font-bold text-sm">1. Choose Cake</div>
          {cakes.map((c) => (
            <button key={c.id} onClick={() => setCakeId(c.id)} className={`w-full text-left p-3 rounded-2xl border-2 flex justify-between text-xs font-bold ${cakeId === c.id ? 'border-amber-500 bg-amber-500/10' : 'border-amber-500/15'}`}>
              <span>{c.emoji} {c.name}</span><span>₹{c.price}</span>
            </button>
          ))}
        </div>
        <div className={`rounded-3xl border p-5 space-y-2.5 ${glassCard}`}>
          <div className="font-bold text-sm">2. Choose 4 Pastries</div>
          {pastries.map((p) => (
            <button key={p.id} onClick={() => setPastryId(p.id)} className={`w-full text-left p-3 rounded-2xl border-2 flex justify-between text-xs font-bold ${pastryId === p.id ? 'border-amber-500 bg-amber-500/10' : 'border-amber-500/15'}`}>
              <span>{p.emoji} 4× {p.name}</span><span>₹{p.price * 4}</span>
            </button>
          ))}
        </div>
        <div className={`rounded-3xl border p-5 space-y-2.5 ${glassCard}`}>
          <div className="font-bold text-sm">3. Choose Party Kit</div>
          {parties.slice(0, 4).map((pt) => (
            <button key={pt.id} onClick={() => setPartyId(pt.id)} className={`w-full text-left p-3 rounded-2xl border-2 flex justify-between text-xs font-bold ${partyId === pt.id ? 'border-amber-500 bg-amber-500/10' : 'border-amber-500/15'}`}>
              <span>{pt.emoji} {pt.name}</span><span>₹{pt.price}</span>
            </button>
          ))}
        </div>
      </div>

      <div className={`rounded-3xl border p-6 flex flex-col sm:flex-row items-center justify-between gap-4 ${glassCard}`}>
        <div>
          <div className={`text-xs line-through ${mutedText}`}>Regular Total: ₹{rawTotal}</div>
          <div className="text-2xl font-extrabold">Combo Total: ₹{finalTotal} <span className="text-xs text-emerald-600 font-bold">(Save ₹{discount}!)</span></div>
        </div>
        <button
          onClick={() => onAddBundle([
            { product: cake, qty: 1, discountedPrice: Math.round(cake.price * 0.9) },
            { product: pastry, qty: 4, discountedPrice: Math.round(pastry.price * 0.9) },
            { product: party, qty: 1, discountedPrice: Math.round(party.price * 0.9) }
          ])}
          className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-amber-600 to-emerald-600 text-white font-bold text-sm shadow-lg"
        >
          Add Complete Party Box to Cart
        </button>
      </div>
    </div>
  );
}

// ==========================================
// CART DRAWER + CHECKOUT + ORDER SUCCESS
// ==========================================

function CartDrawer({ isOpen, onClose, cart, subtotal, updateQty, onCheckout, darkMode }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-black/45 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative w-full max-w-md h-full shadow-2xl flex flex-col border-l ${darkMode ? 'bg-[#1B130F] border-amber-200/10 text-[#F5EDE4]' : 'bg-[#FAF6F1] border-amber-900/10 text-[#2C1A12]'}`}>
        <div className="p-5 border-b border-amber-500/15 flex items-center justify-between">
          <h2 className="font-bold text-lg flex items-center gap-2"><ShoppingBag className="w-5 h-5 text-amber-600" /> Your Basket</h2>
          <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-amber-500/15"><X className="w-5 h-5" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {cart.length === 0 ? (
            <div className="text-center py-20 opacity-60"><div className="text-5xl mb-2">🧺</div>Basket is empty</div>
          ) : (
            cart.map((item) => (
              <div key={item.cartKey} className={`flex items-start gap-3 p-3 rounded-2xl border ${darkMode ? 'bg-black/25 border-amber-200/10' : 'bg-white border-amber-900/10'}`}>
                <div className="w-12 h-12 rounded-xl bg-amber-500/15 flex items-center justify-center text-2xl shrink-0">{item.emoji}</div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm truncate">{item.name}</div>
                  <div className="text-[11px] opacity-70">{item.weight} {item.comboGroup ? '• COMBO -10%' : ''} {item.isPreOrder ? '• PRE-ORDER' : ''}</div>
                  <div className="font-extrabold text-xs mt-1">
                    ₹{item.price * item.qty}
                    {item.originalPrice > item.price && <span className="ml-1.5 line-through opacity-50 font-normal">₹{item.originalPrice * item.qty}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-1 border border-amber-500/20 rounded-xl p-1">
                  <button onClick={() => updateQty(item.cartKey, -1)} className="w-6 h-6 flex items-center justify-center"><Minus className="w-3 h-3" /></button>
                  <span className="text-xs font-bold w-4 text-center">{item.qty}</span>
                  <button onClick={() => updateQty(item.cartKey, 1)} className="w-6 h-6 flex items-center justify-center"><Plus className="w-3 h-3" /></button>
                </div>
              </div>
            ))
          )}
        </div>
        {cart.length > 0 && (
          <div className="p-5 border-t border-amber-500/15 space-y-3">
            <div className="flex justify-between font-extrabold"><span>Subtotal</span><span>₹{subtotal}</span></div>
            <button onClick={onCheckout} className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#2C1A12] to-[#5C3A21] text-amber-50 font-bold text-sm shadow-lg">
              Proceed to Checkout <ChevronRight className="w-4 h-4 inline" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function CheckoutPage({ items, isDirectBuy, customer, orders, onAddAddress, onBack, onPlaceOrder, showToast, darkMode, glassCard, mutedText }) {
  const [name, setName] = useState(customer?.name || '');
  const [phone, setPhone] = useState(customer?.phone || '');
  const [type, setType] = useState('Delivery');
  const [areaId, setAreaId] = useState(customer?.addresses?.[0]?.areaId || 'township');
  const [address, setAddress] = useState(customer?.addresses?.[0]?.detail || '');
  const [newAddrLabel, setNewAddrLabel] = useState('');
  const [scheduledDate, setScheduledDate] = useState(todayISO());
  const [slot, setSlot] = useState(PICKUP_SLOTS[0]);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponMsg, setCouponMsg] = useState('');
  const [redeemPoints, setRedeemPoints] = useState(false);
  const [err, setErr] = useState('');

  const subtotal = useMemo(() => items.reduce((s, i) => s + i.price * i.qty, 0), [items]);
  const originalSubtotal = useMemo(() => items.reduce((s, i) => s + (i.originalPrice || i.price) * i.qty, 0), [items]);
  const comboDiscount = Math.max(0, originalSubtotal - subtotal);

  const areaObj = MATHURA_AREAS.find((a) => a.id === (type === 'Pickup' ? 'pickup' : areaId)) || MATHURA_AREAS[1];
  const deliveryFee = type === 'Pickup' ? 0 : areaObj.fee;

  const applyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    const rule = COUPONS[code];
    if (!rule) {
      setAppliedCoupon(null);
      setCouponMsg('Invalid coupon code. Try FIRST10 or SWEET50.');
      return;
    }
    if (subtotal < rule.minSubtotal) {
      setAppliedCoupon(null);
      setCouponMsg(`${code} requires minimum order of ₹${rule.minSubtotal}.`);
      return;
    }
    if (rule.firstOrderOnly) {
      const cleanPhone = phone.replace(/\D/g, '');
      const hasPrev = orders.some(
        (o) =>
          (customer && o.customerId === customer.id) ||
          (cleanPhone.length === 10 && o.customerPhone === cleanPhone)
      );
      if (hasPrev) {
        setAppliedCoupon(null);
        setCouponMsg('FIRST10 is valid for first-time customers only.');
        return;
      }
    }
    setAppliedCoupon(rule);
    setCouponMsg(`Applied ${code}: ${rule.label}`);
    showToast(`Coupon ${code} applied!`);
  };

  const discount = appliedCoupon
    ? appliedCoupon.type === 'percent'
      ? Math.round((subtotal * appliedCoupon.value) / 100)
      : appliedCoupon.value
    : 0;

  const availablePoints = customer?.loyaltyPoints || 0;
  const loyaltyRedeemed = redeemPoints ? Math.min(availablePoints, Math.floor(subtotal * 0.2)) : 0;
  const taxable = Math.max(0, subtotal - discount - loyaltyRedeemed);
  const tax = Math.round(taxable * 0.05);
  const grandTotal = taxable + deliveryFee + tax;

  if (items.length === 0) {
    return (
      <div className={`text-center py-20 rounded-3xl border ${glassCard}`}>
        <p className="font-bold text-lg mb-3">No items ready for checkout.</p>
        <button onClick={onBack} className="px-5 py-2.5 rounded-xl bg-amber-700 text-white text-sm font-bold">Back to Menu</button>
      </div>
    );
  }

  const submit = (e) => {
    e.preventDefault();
    if (!name.trim()) return setErr('Enter your full name.');
    if (phone.replace(/\D/g, '').length !== 10) return setErr('Enter a valid 10-digit Indian phone number.');
    if (type === 'Delivery' && !address.trim()) return setErr('Enter delivery address.');
    onPlaceOrder({
      name: name.trim(),
      phone: phone.replace(/\D/g, ''),
      type,
      areaId: areaObj.id,
      areaLabel: areaObj.label,
      address: `${address.trim()}, ${areaObj.label}`,
      scheduledDate,
      slot,
      couponCode: appliedCoupon?.code || '',
      subtotal,
      comboDiscount,
      discount,
      loyaltyRedeemed,
      deliveryFee,
      tax,
      grandTotal,
      paymentMethod: 'Pay at Pickup / COD',
      utr: ''
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <button onClick={onBack} className={`inline-flex items-center gap-1.5 text-sm font-bold ${mutedText}`}><ArrowLeft className="w-4 h-4" /> Continue Shopping</button>
        {isDirectBuy && <span className="px-3 py-1 rounded-full bg-indigo-500/15 text-indigo-500 text-xs font-bold">Direct Buy Now Checkout</span>}
      </div>

      <form onSubmit={submit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          {err && <div className="p-3 rounded-xl bg-red-100 text-red-800 text-xs font-bold">{err}</div>}

          <div className={`rounded-3xl border p-6 space-y-3 ${glassCard}`}>
            <h2 className="font-bold text-base">1. Contact & Delivery Area</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full Name" className={`px-3 py-2.5 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`} />
              <input value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={10} placeholder="10-digit Mobile (+91)" className={`px-3 py-2.5 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setType('Delivery')} className={`py-2.5 rounded-xl text-xs font-bold border ${type === 'Delivery' ? 'bg-[#2C1A12] text-amber-50' : 'border-amber-500/20'}`}>Home Delivery</button>
              <button type="button" onClick={() => setType('Pickup')} className={`py-2.5 rounded-xl text-xs font-bold border ${type === 'Pickup' ? 'bg-[#2C1A12] text-amber-50' : 'border-amber-500/20'}`}>Store Pickup (₹0)</button>
            </div>

            {type === 'Delivery' && (
              <div className="space-y-2.5">
                {customer?.addresses?.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {customer.addresses.map((a) => (
                      <button
                        type="button"
                        key={a.id}
                        onClick={() => { setAreaId(a.areaId); setAddress(a.detail); }}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border ${address === a.detail ? 'border-amber-500 bg-amber-500/15' : 'border-amber-500/20'}`}
                      >
                        📍 {a.label}
                      </button>
                    ))}
                  </div>
                )}
                <div className="grid sm:grid-cols-2 gap-2">
                  <select value={areaId} onChange={(e) => setAreaId(e.target.value)} className={`px-3 py-2.5 rounded-xl border text-xs font-semibold ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`}>
                    {MATHURA_AREAS.filter((a) => a.id !== 'pickup').map((a) => (
                      <option key={a.id} value={a.id}>{a.label} — ₹{a.fee}</option>
                    ))}
                  </select>
                  <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="House no. / Landmark" className={`px-3 py-2.5 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`} />
                </div>
                {customer && (
                  <div className="flex gap-2">
                    <input value={newAddrLabel} onChange={(e) => setNewAddrLabel(e.target.value)} placeholder="Save label (e.g. Mom's House)" className={`flex-1 px-3 py-1.5 rounded-xl border text-xs ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`} />
                    <button type="button" onClick={() => { if (!newAddrLabel.trim() || !address.trim()) return; onAddAddress({ label: newAddrLabel.trim(), areaId, detail: address.trim() }); setNewAddrLabel(''); }} className="px-3 py-1.5 rounded-xl bg-amber-600/20 text-amber-600 text-xs font-bold">Save Address</button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className={`rounded-3xl border p-6 space-y-3 ${glassCard}`}>
            <h2 className="font-bold text-base flex items-center gap-1.5"><Calendar className="w-4 h-4 text-amber-600" /> 2. Schedule Date & Coupon</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <input type="date" min={todayISO()} value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} className={`px-3 py-2.5 rounded-xl border text-xs font-semibold ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`} />
              <select value={slot} onChange={(e) => setSlot(e.target.value)} className={`px-3 py-2.5 rounded-xl border text-xs font-semibold ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`}>
                {PICKUP_SLOTS.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="flex gap-2">
              <input value={couponInput} onChange={(e) => setCouponInput(e.target.value)} placeholder="FIRST10 (min ₹300, 1st order) or SWEET50 (min ₹500)" className={`flex-1 px-3 py-2 rounded-xl border text-xs uppercase ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`} />
              <button type="button" onClick={applyCoupon} className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold">Apply</button>
            </div>
            {couponMsg && <p className={`text-[11px] font-bold ${appliedCoupon ? 'text-emerald-600' : 'text-red-500'}`}>{couponMsg}</p>}
            {availablePoints > 0 && (
              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer pt-1">
                <input type="checkbox" checked={redeemPoints} onChange={(e) => setRedeemPoints(e.target.checked)} className="accent-amber-600 w-4 h-4" />
                Redeem {Math.min(availablePoints, Math.floor(subtotal * 0.2))} Loyalty Points (₹1 each)
              </label>
            )}
          </div>

          <div className={`rounded-3xl border p-6 space-y-2 ${glassCard}`}>
            <h2 className="font-bold text-base">3. Payment Method</h2>
            <div className="p-4 rounded-2xl border-2 border-amber-500 bg-amber-500/10 flex justify-between items-center font-bold text-sm">
              <span><Banknote className="w-4 h-4 inline mr-1.5" /> Pay at Pickup / Cash on Delivery (COD)</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-600 text-white">LIVE</span>
            </div>
          </div>
        </div>

        <div className={`rounded-3xl border p-6 space-y-4 h-fit lg:sticky lg:top-24 ${glassCard}`}>
          <h3 className="font-bold text-base">Order Summary</h3>
          <div className="space-y-2 text-xs">
            {items.map((i) => (
              <div key={i.cartKey} className="flex justify-between gap-2">
                <span>{i.qty}× {i.name} {i.comboGroup ? <span className="text-emerald-600 font-bold">(Combo)</span> : ''}</span>
                <span className="font-bold shrink-0">₹{i.price * i.qty}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-amber-500/20 pt-3 text-xs space-y-1">
            {comboDiscount > 0 && <div className="flex justify-between text-emerald-600 font-bold"><span>Combo Savings (10%)</span><span>-₹{comboDiscount}</span></div>}
            <div className="flex justify-between"><span>Subtotal</span><span>₹{subtotal}</span></div>
            {discount > 0 && <div className="flex justify-between text-emerald-600 font-bold"><span>Coupon ({appliedCoupon.code})</span><span>-₹{discount}</span></div>}
            {loyaltyRedeemed > 0 && <div className="flex justify-between text-amber-600 font-bold"><span>Loyalty Points</span><span>-₹{loyaltyRedeemed}</span></div>}
            <div className="flex justify-between"><span>Delivery ({areaObj.label})</span><span>₹{deliveryFee}</span></div>
            <div className="flex justify-between"><span>GST (5%)</span><span>₹{tax}</span></div>
            <div className="flex justify-between text-base font-extrabold pt-2"><span>Total</span><span>₹{grandTotal}</span></div>
          </div>
          <button type="submit" className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-600 to-amber-700 text-white font-bold text-sm shadow-lg">
            Place COD Order • ₹{grandTotal}
          </button>
        </div>
      </form>
    </div>
  );
}

function OrderSuccessPage({ order, onTrack, onContinue, glassCard, mutedText }) {
  const waText = encodeURIComponent(
    `*A V Bakery & Confectionary*\nOrder ID: ${order.id}\nDate/Slot: ${order.scheduledDate} (${order.slot})\nArea: ${order.areaLabel}\nTotal: ₹${order.total}\nItems: ${order.items.map((i) => `${i.qty}x ${i.name}`).join(', ')}`
  );

  return (
    <div className="max-w-xl mx-auto space-y-6 text-center">
      <div className="rounded-3xl p-8 bg-gradient-to-br from-emerald-700 via-amber-700 to-[#2C1A12] text-white shadow-2xl">
        <div className="w-16 h-16 mx-auto rounded-full bg-white text-emerald-700 flex items-center justify-center mb-3 shadow-lg">
          <CheckCircle2 className="w-10 h-10" />
        </div>
        <h1 className="font-serif-display text-3xl font-bold">Order Confirmed!</h1>
        <p className="text-sm text-white/90 mt-1 font-mono">{order.id}</p>
      </div>

      <div id="printable-receipt" className={`rounded-3xl border p-6 text-left font-mono text-xs space-y-2 ${glassCard}`}>
        <div className="text-center font-bold border-b border-dashed border-amber-500/30 pb-2">A V BAKERY & CONFECTIONARY — TAX INVOICE / KOT</div>
        <div><strong>Order ID:</strong> {order.id}</div>
        <div><strong>Customer:</strong> {order.customerName} ({order.customerPhone})</div>
        <div><strong>Schedule:</strong> {order.scheduledDate} • {order.slot}</div>
        <div><strong>Area:</strong> {order.areaLabel}</div>
        <div className="border-y border-dashed border-amber-500/30 py-2 space-y-2">
          {order.items.map((i, idx) => (
            <div key={idx}>
              <div className="flex justify-between font-bold">
                <span>{i.qty}× {i.name} ({i.weight}) {i.comboGroup ? '[COMBO]' : ''}</span>
                <span>₹{i.price * i.qty}</span>
              </div>
              {i.originalPrice > i.price && <div className="text-emerald-600 pl-3">Original: ₹{i.originalPrice * i.qty} (Saved ₹{(i.originalPrice - i.price) * i.qty})</div>}
              {i.message && <div className="text-amber-600 pl-3">Message: "{i.message}"</div>}
            </div>
          ))}
        </div>
        <div className="flex justify-between"><span>Delivery Fee:</span><span>₹{order.deliveryFee}</span></div>
        <div className="flex justify-between"><span>GST (5%):</span><span>₹{order.tax}</span></div>
        <div className="text-right font-bold text-sm pt-1">TOTAL: ₹{order.total}</div>
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        <button onClick={() => window.print()} className="px-4 py-2.5 rounded-xl bg-stone-900 text-white text-xs font-bold flex items-center gap-1.5"><Printer className="w-4 h-4" /> Print PDF / KOT</button>
        <a href={`https://wa.me/91${order.customerPhone}?text=${waText}`} target="_blank" rel="noreferrer" className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5"><Share2 className="w-4 h-4" /> WhatsApp Alert</a>
        <button onClick={onTrack} className="px-4 py-2.5 rounded-xl bg-amber-600 text-white text-xs font-bold">View My Orders</button>
        <button onClick={onContinue} className={`px-4 py-2.5 rounded-xl border text-xs font-bold ${mutedText}`}>Back to Store</button>
      </div>
    </div>
  );
}

// ==========================================
// MY ORDERS PAGE (REAL SUPABASE ORDERS, NO DEMO LOGIN)
// ==========================================

function MyOrdersPage({ authSession, liveOrders, onGoLogin, onLogout, onReorder, glassCard, mutedText }) {
  if (!authSession?.user) {
    return (
      <div className={`max-w-md mx-auto my-10 rounded-3xl border p-8 text-center space-y-4 shadow-xl ${glassCard}`}>
        <Lock className="w-10 h-10 mx-auto text-amber-600" />
        <h1 className="font-serif-display text-2xl font-bold">My Orders</h1>
        <p className={`text-xs ${mutedText}`}>Please log in to view your orders and live delivery status.</p>
        <button onClick={onGoLogin} className="w-full py-3 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm shadow">
          Login / Sign Up
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className={`rounded-3xl border p-6 flex flex-wrap items-center justify-between gap-3 ${glassCard}`}>
        <div>
          <h1 className="font-serif-display text-2xl font-bold">My Live Orders</h1>
          <p className={`text-xs ${mutedText}`}>
            Signed in as <strong>{authSession.profile?.full_name}</strong> ({authSession.profile?.phone})
          </p>
        </div>
        <button onClick={onLogout} className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold flex items-center gap-1.5">
          <LogOut className="w-3.5 h-3.5" /> Logout
        </button>
      </div>

      {liveOrders.length === 0 ? (
        <div className={`text-center py-12 rounded-3xl border ${glassCard}`}>
          <Package className="w-8 h-8 mx-auto opacity-40 mb-2" />
          <p className="text-sm font-bold">No orders yet</p>
          <p className={`text-xs mt-1 ${mutedText}`}>Your placed orders will appear here automatically in real time.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {liveOrders.map((order) => (
            <div key={order.id} className={`rounded-3xl border p-5 space-y-3 ${glassCard}`}>
              <div className="flex flex-wrap justify-between items-center gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-extrabold text-sm">{order.order_code || order.id}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 text-[10px] font-extrabold uppercase">
                    {order.status}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => onReorder(order)} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-[11px] font-bold">
                    Reorder
                  </button>
                  <span className="font-extrabold">₹{order.total_amount}</span>
                </div>
              </div>
              <div className={`text-xs ${mutedText}`}>
                {order.fulfillment_type} • {order.scheduled_date} {order.scheduled_slot ? `(${order.scheduled_slot})` : ''}
              </div>
              {order.order_items?.length > 0 && (
                <div className="text-xs border-t border-amber-500/15 pt-2 space-y-1">
                  {order.order_items.map((it, idx) => (
                    <div key={idx}>• {it.quantity}× {it.product_name} {it.variant ? `(${it.variant})` : ''} — ₹{it.unit_price * it.quantity}</div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ==========================================
// OWNER / STAFF PORTAL (STRICTLY LOCKED TO OWNER ACCOUNT)
// ==========================================

function OwnerPortalView({
  authSession, isStaffUser, liveOrders, onRefreshLiveOrders, onGoLogin, onLogout,
  ownerTab, setOwnerTab, storePaused, setStorePaused,
  orders, setOrders, customers, offlineSales, setOfflineSales, expenses, setExpenses,
  products, setProducts, deductStock, restoreStock, soundEnabled, setSoundEnabled, showToast,
  darkMode, glassCard, mutedText
}) {
  const [reportRange, setReportRange] = useState('monthly');
  const [cancelOrderId, setCancelOrderId] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [restoreOnCancel, setRestoreOnCancel] = useState(true);
  const [expandedCustId, setExpandedCustId] = useState(null);

  const [batchDraft, setBatchDraft] = useState({});
  const [newName, setNewName] = useState('');
  const [newCat, setNewCat] = useState('Cakes');
  const [newPrice, setNewPrice] = useState('');
  const [newBatch, setNewBatch] = useState('20');
  const [posProdId, setPosProdId] = useState(products[0]?.id || '');
  const [posQty, setPosQty] = useState(1);
  const [expCat, setExpCat] = useState('Ingredients (Flour/Cream/Cocoa)');
  const [expAmt, setExpAmt] = useState('');
  const [expNote, setExpNote] = useState('');

  if (!authSession?.user) {
    return (
      <div className={`max-w-md mx-auto my-10 rounded-3xl border shadow-xl p-8 text-center space-y-5 ${glassCard}`}>
        <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-[#2C1A12] to-[#7A4B2A] flex items-center justify-center text-amber-100">
          <ShieldCheck className="w-8 h-8" />
        </div>
        <h1 className="font-serif-display text-2xl font-bold">Owner Portal</h1>
        <p className={`text-xs ${mutedText}`}>
          Restricted access. Please log in with the authorized shop owner account to view and manage live orders.
        </p>
        <button onClick={onGoLogin} className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold text-sm shadow">
          Login as Owner
        </button>
      </div>
    );
  }

  if (!isStaffUser) {
    return (
      <div className={`max-w-md mx-auto my-10 rounded-3xl border shadow-xl p-8 text-center space-y-4 ${glassCard}`}>
        <Ban className="w-12 h-12 mx-auto text-rose-500" />
        <h1 className="font-serif-display text-2xl font-bold">Access Denied</h1>
        <p className={`text-xs ${mutedText}`}>
          You are logged in as <strong>{authSession.profile?.full_name}</strong> ({authSession.profile?.role}).
          Only the shop owner account can access the Staff Portal.
        </p>
        <button onClick={onLogout} className="w-full py-3 rounded-2xl bg-rose-600 text-white font-bold text-sm">
          Logout & Switch Account
        </button>
      </div>
    );
  }

  const userRole = authSession.profile?.role || 'owner';
  const allowedTabs = ROLE_PERMISSIONS[userRole]?.tabs || ['live'];
  const isOwner = userRole === 'owner';

  const rangeDays = reportRange === 'daily' ? 1 : reportRange === 'weekly' ? 7 : 30;
  const cutoff = Date.now() - rangeDays * 86400000;
  const rangeOrders = orders.filter((o) => o.status !== 'Cancelled' && new Date(o.createdAt).getTime() >= cutoff);
  const rangeOffline = offlineSales.filter((o) => new Date(o.createdAt).getTime() >= cutoff);
  const rangeExpenses = expenses.filter((e) => new Date(e.createdAt).getTime() >= cutoff);

  const totalOnline = rangeOrders.reduce((s, o) => s + o.total, 0);
  const totalOffline = rangeOffline.reduce((s, x) => s + x.total, 0);
  const totalExpenses = rangeExpenses.reduce((s, x) => s + x.amount, 0);
  const netProfit = totalOnline + totalOffline - totalExpenses;

  const lowStockItems = products.filter((p) => p.stock <= 5);

  const handleLiveStatusChange = async (orderId, newStatus) => {
    try {
      const reason = newStatus === 'cancelled' ? 'Rejected by shop owner' : null;
      await updateOrderStatus(orderId, newStatus, reason);
      await onRefreshLiveOrders();
      showToast(`Order updated to ${newStatus}`);
    } catch (err) {
      showToast(err.message || 'Failed to update status', 'error');
    }
  };

  const handleConfirmCancel = () => {
    const target = orders.find((o) => o.id === cancelOrderId);
    if (!target || !cancelReason.trim()) return;
    if (restoreOnCancel) restoreStock(target.items);
    setOrders((prev) =>
      prev.map((o) =>
        o.id === cancelOrderId
          ? {
              ...o,
              status: 'Cancelled',
              cancelReason: cancelReason.trim(),
              refundStatus: o.paymentStatus === 'Paid' ? 'Refund Processed' : 'No Refund Required'
            }
          : o
      )
    );
    showToast(`Order ${cancelOrderId} cancelled${restoreOnCancel ? ' & stock restored.' : '.'}`);
    setCancelOrderId(null);
    setCancelReason('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-[#2C1A12] to-[#5C3A21] text-amber-50 p-6 rounded-3xl shadow-lg">
        <div>
          <div className="text-[11px] font-bold text-amber-300 uppercase">{ROLE_PERMISSIONS[userRole]?.label || userRole}</div>
          <h1 className="font-serif-display text-2xl font-bold">Bakery Command Center</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {isOwner && (
            <button onClick={() => setStorePaused((s) => !s)} className={`px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 ${storePaused ? 'bg-emerald-500 text-white' : 'bg-red-600 text-white'}`}>
              {storePaused ? <><PlayCircle className="w-4 h-4" /> Resume Store</> : <><PauseCircle className="w-4 h-4" /> Pause Store</>}
            </button>
          )}
          <button onClick={() => { playOrderChime(); showToast('Test Priority chime played!'); }} className="px-3 py-2 rounded-xl bg-amber-500 text-[#2C1A12] text-xs font-bold flex items-center gap-1"><Bell className="w-4 h-4" /> Chime</button>
          <button onClick={onLogout} className="px-3 py-2 rounded-xl bg-white/15 text-xs font-bold flex items-center gap-1"><LogOut className="w-3.5 h-3.5" /> Logout</button>
        </div>
      </div>

      {lowStockItems.length > 0 && (
        <div className="p-3 rounded-2xl bg-orange-500/15 border border-orange-500/30 text-xs font-bold flex flex-wrap items-center gap-2 text-orange-600">
          <AlertCircle className="w-4 h-4 shrink-0" />
          Low / Out-of-Stock Alerts: {lowStockItems.map((i) => `${i.name} (${i.stock})`).join(' • ')}
        </div>
      )}

      <div className={`flex flex-wrap gap-1.5 p-1.5 rounded-2xl border ${glassCard}`}>
        {[
          { id: 'live', label: `Live Orders (${liveOrders.length})`, icon: Flame },
          { id: 'kds', label: 'Kitchen Display (KDS)', icon: ChefHat },
          { id: 'queue', label: 'Local Demo Orders', icon: Package },
          { id: 'pos', label: 'Offline POS', icon: Banknote },
          { id: 'batch', label: 'Inventory & Batch', icon: Store },
          { id: 'customers', label: 'Customers', icon: Users },
          { id: 'refunds', label: 'Cancellations & Refunds', icon: Ban },
          { id: 'reports', label: 'Profit & Expenses', icon: BarChart3 },
          { id: 'specs', label: 'Backend & Deploy Specs', icon: Database }
        ].filter((t) => allowedTabs.includes(t.id)).map((t) => {
          const Icon = t.icon;
          return (
            <button key={t.id} onClick={() => setOwnerTab(t.id)} className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${ownerTab === t.id ? 'bg-[#2C1A12] text-amber-50 shadow' : mutedText}`}>
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* LIVE SUPABASE ORDERS TAB */}
      {ownerTab === 'live' && (
        <div className="space-y-3">
          {liveOrders.length === 0 ? (
            <div className={`p-8 text-center rounded-3xl border text-xs ${mutedText} ${glassCard}`}>
              No live customer orders yet. Place a COD order from a customer account to see it appear here instantly!
            </div>
          ) : (
            liveOrders.map((order) => (
              <div key={order.id} className={`rounded-3xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${glassCard}`}>
                <div className="space-y-1">
                  <div className="font-mono font-extrabold text-sm">
                    {order.order_code || order.id} — ₹{order.total_amount} ({order.fulfillment_type})
                  </div>
                  <div className={`text-xs ${mutedText}`}>
                    {order.customer_name} • {order.customer_phone} • Status: <strong className="uppercase text-amber-600">{order.status}</strong>
                  </div>
                  {order.order_items?.length > 0 && (
                    <div className="text-xs pt-1">
                      {order.order_items.map((it, idx) => (
                        <span key={idx} className="mr-3">• {it.quantity}× {it.product_name}</span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {order.status === 'pending' && (
                    <>
                      <button onClick={() => handleLiveStatusChange(order.id, 'preparing')} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">Accept</button>
                      <button onClick={() => handleLiveStatusChange(order.id, 'cancelled')} className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold">Reject</button>
                    </>
                  )}
                  {order.status === 'preparing' && (
                    <button onClick={() => handleLiveStatusChange(order.id, 'ready')} className="px-3 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-bold">Mark Ready</button>
                  )}
                  {order.status === 'ready' && (
                    <button onClick={() => handleLiveStatusChange(order.id, 'completed')} className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold">Complete</button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* KDS TAB */}
      {ownerTab === 'kds' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {orders.filter((o) => o.status !== 'Completed' && o.status !== 'Cancelled')
            .sort((a, b) => (b.isPriority ? 1 : 0) - (a.isPriority ? 1 : 0))
            .map((o) => {
              const nextStatus = o.status === 'Pending' ? 'Preparing' : o.status === 'Preparing' ? 'Ready' : 'Completed';
              return (
                <div key={o.id} className={`rounded-3xl border-2 p-5 space-y-3 flex flex-col justify-between ${o.isPriority ? 'border-amber-400 bg-amber-500/10 priority-pulse' : glassCard}`}>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-mono font-extrabold text-sm">{o.id}</span>
                      <span className="text-[11px] font-bold flex items-center gap-1 text-amber-600"><Clock className="w-3.5 h-3.5" /> {formatElapsed(o.createdAt)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {o.isPriority && <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-extrabold">PRIORITY #1</span>}
                      <span className="px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-500 text-[10px] font-bold">{o.status}</span>
                    </div>
                    <div className="text-xs font-bold">{o.customerName} • {o.slot}</div>
                    <ul className="text-xs space-y-1 border-t border-amber-500/20 pt-2">
                      {o.items.map((it, idx) => (
                        <li key={idx} className="font-semibold">• {it.qty}× {it.name} ({it.weight}) {it.message ? <span className="text-amber-600">["{it.message}"]</span> : ''}</li>
                      ))}
                    </ul>
                  </div>
                  <button
                    onClick={() => {
                      setOrders((prev) => prev.map((x) => x.id === o.id ? { ...x, status: nextStatus } : x));
                      showToast(`${o.id} moved to ${nextStatus}`);
                    }}
                    className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow"
                  >
                    Mark as {nextStatus} →
                  </button>
                </div>
              );
            })}
        </div>
      )}

      {/* ORDERS QUEUE */}
      {ownerTab === 'queue' && (
        <div className="grid gap-3">
          {[...orders].sort((a, b) => (b.isPriority ? 1 : 0) - (a.isPriority ? 1 : 0)).map((o) => (
            <div key={o.id} className={`rounded-2xl p-4 border flex flex-col lg:flex-row justify-between gap-3 ${glassCard}`}>
              <div>
                <div className="font-extrabold text-sm flex flex-wrap items-center gap-2">
                  <span className="font-mono">{o.id}</span>
                  <span>{o.customerName} • ₹{o.total}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600">{o.status}</span>
                </div>
                <div className={`text-xs mt-1 ${mutedText}`}>{o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')} • {o.areaLabel}</div>
              </div>
              {o.status !== 'Cancelled' && (
                <div className="flex flex-wrap gap-1.5 items-center">
                  {['Preparing', 'Ready', 'Completed'].map((st) => (
                    <button key={st} onClick={() => { setOrders((prev) => prev.map((x) => x.id === o.id ? { ...x, status: st } : x)); showToast(`${o.id} → ${st}`); }} className="px-3 py-1.5 rounded-xl bg-amber-700 text-white text-xs font-bold">{st}</button>
                  ))}
                  <button onClick={() => setCancelOrderId(o.id)} className="px-3 py-1.5 rounded-xl bg-red-600/15 text-red-600 text-xs font-bold">Cancel / Refund</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {cancelOrderId && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-3xl border p-6 space-y-4 ${glassCard}`}>
            <h3 className="font-bold text-lg">Cancel & Refund {cancelOrderId}</h3>
            <input value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Reason (e.g. Customer requested cancel / Out of ingredient)" className={`w-full px-3 py-2.5 rounded-xl border text-xs ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`} />
            <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input type="checkbox" checked={restoreOnCancel} onChange={(e) => setRestoreOnCancel(e.target.checked)} className="accent-emerald-600 w-4 h-4" />
              Automatically restore item stock to inventory
            </label>
            <div className="flex justify-end gap-2">
              <button onClick={() => setCancelOrderId(null)} className="px-4 py-2 rounded-xl border text-xs font-bold">Close</button>
              <button onClick={handleConfirmCancel} className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold">Confirm Cancellation</button>
            </div>
          </div>
        </div>
      )}

      {ownerTab === 'refunds' && (
        <div className="space-y-3">
          {orders.filter((o) => o.status === 'Cancelled').length === 0 ? (
            <div className={`p-8 text-center rounded-3xl border text-xs ${mutedText} ${glassCard}`}>No cancelled or refunded orders recorded yet.</div>
          ) : (
            orders.filter((o) => o.status === 'Cancelled').map((o) => (
              <div key={o.id} className={`rounded-2xl border p-4 text-xs space-y-1 ${glassCard}`}>
                <div className="flex justify-between font-bold"><span className="font-mono">{o.id} • {o.customerName}</span><span className="text-red-500">{o.refundStatus} (₹{o.total})</span></div>
                <div className={mutedText}>Reason: {o.cancelReason}</div>
              </div>
            ))
          )}
        </div>
      )}

      {ownerTab === 'customers' && (
        <div className="grid gap-3">
          {customers.map((c) => {
            const custOrders = orders.filter((o) => o.customerId === c.id || o.customerPhone === c.phone);
            const spend = custOrders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + o.total, 0);
            const expanded = expandedCustId === c.id;
            return (
              <div key={c.id} className={`rounded-2xl border p-4 space-y-2 ${glassCard}`}>
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <div className="font-bold text-sm flex items-center gap-2">
                      {c.name}
                      {custOrders.length >= 2 && <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 text-[10px] font-extrabold">Repeat Customer</span>}
                    </div>
                    <div className={`text-xs ${mutedText}`}>{c.phone} • {custOrders.length} orders • Total Spend: ₹{spend} • {c.loyaltyPoints} pts</div>
                  </div>
                  <button onClick={() => setExpandedCustId(expanded ? null : c.id)} className="px-3 py-1.5 rounded-xl border text-xs font-bold">
                    {expanded ? 'Hide History' : 'View History'}
                  </button>
                </div>
                {expanded && (
                  <div className="border-t border-amber-500/15 pt-2 space-y-1 text-xs">
                    {custOrders.length === 0 ? <p className={mutedText}>No orders yet.</p> : custOrders.map((co) => (
                      <div key={co.id} className="flex justify-between"><span className="font-mono">{co.id} ({co.status})</span><span className="font-bold">₹{co.total}</span></div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {ownerTab === 'pos' && (
        <div className={`rounded-3xl border p-6 space-y-4 max-w-md ${glassCard}`}>
          <h3 className="font-bold">Offline Counter Sale (Auto-Deducts Stock)</h3>
          <select value={posProdId} onChange={(e) => setPosProdId(e.target.value)} className={`w-full px-3 py-2.5 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`}>
            {products.map((p) => <option key={p.id} value={p.id}>{p.name} (Stock: {p.stock}) — ₹{p.price}</option>)}
          </select>
          <input type="number" min="1" value={posQty} onChange={(e) => setPosQty(Number(e.target.value))} className={`w-full px-3 py-2 rounded-xl border text-sm ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`} />
          <button
            onClick={() => {
              const p = products.find((x) => x.id === posProdId);
              if (!p || posQty <= 0) return;
              if (posQty > p.stock) return showToast(`Only ${p.stock} left in stock.`, 'error');
              deductStock([{ id: p.id, qty: posQty, isPreOrder: false }]);
              setOfflineSales((prev) => [{ id: `OFF-${Date.now().toString().slice(-3)}`, itemName: p.name, qty: posQty, price: p.price, total: p.price * posQty, paymentMode: 'Cash', customerName: 'Walk-in', createdAt: new Date().toISOString() }, ...prev]);
              showToast(`Sold ${posQty}× ${p.name}. Stock updated.`);
            }}
            className="w-full py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm"
          >
            Record Walk-In Sale
          </button>
        </div>
      )}

      {ownerTab === 'batch' && (
        <div className="space-y-4">
          <div className={`rounded-3xl border p-5 flex flex-wrap justify-between items-center gap-3 ${glassCard}`}>
            <div><h3 className="font-bold">Morning Batch Manager</h3><p className={`text-xs ${mutedText}`}>Set today's fresh quantities and reset live stock.</p></div>
            <button onClick={() => {
              setProducts((prev) => prev.map((p) => {
                const v = batchDraft[p.id] != null ? Number(batchDraft[p.id]) : p.morningBatch;
                return { ...p, stock: Math.max(0, v), morningBatch: Math.max(0, v) };
              }));
              showToast('Morning batch applied!');
            }} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">Apply Morning Batch</button>
          </div>
          <form onSubmit={(e) => {
            e.preventDefault();
            if (!newName.trim() || !newPrice) return;
            setProducts((prev) => [{
              id: `p-${Date.now()}`, name: newName.trim(), category: newCat, price: Number(newPrice),
              eggless: true, hasWeight: newCat === 'Cakes', stock: Number(newBatch), morningBatch: Number(newBatch),
              hidden: false, rating: 5.0, emoji: newCat === 'Party & Celebrations' ? '🎉' : '🎂',
              gradient: 'from-amber-800 via-stone-800 to-amber-950', description: 'Freshly added item.'
            }, ...prev]);
            setNewName(''); setNewPrice('');
            showToast('New item added.');
          }} className={`rounded-3xl border p-4 grid grid-cols-1 sm:grid-cols-5 gap-2 ${glassCard}`}>
            <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Item Name" className={`px-3 py-2 rounded-xl border text-xs ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`} />
            <select value={newCat} onChange={(e) => setNewCat(e.target.value)} className={`px-2 py-2 rounded-xl border text-xs ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`}>
              {CATEGORIES.filter((c) => c !== 'All').map((c) => <option key={c}>{c}</option>)}
            </select>
            <input type="number" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} placeholder="Price ₹" className={`px-2 py-2 rounded-xl border text-xs ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`} />
            <input type="number" value={newBatch} onChange={(e) => setNewBatch(e.target.value)} placeholder="Batch Qty" className={`px-2 py-2 rounded-xl border text-xs ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`} />
            <button type="submit" className="py-2 rounded-xl bg-[#2C1A12] text-amber-50 text-xs font-bold">+ Add Item</button>
          </form>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {products.map((p) => (
              <div key={p.id} className={`rounded-2xl border p-4 space-y-2.5 ${glassCard} ${p.hidden ? 'opacity-60' : ''}`}>
                <div className="flex justify-between">
                  <div><div className="font-bold text-sm">{p.emoji} {p.name}</div><div className={`text-[11px] ${mutedText}`}>₹{p.price}</div></div>
                  <div className="flex gap-1">
                    <button onClick={() => setProducts((prev) => prev.map((x) => x.id === p.id ? { ...x, hidden: !x.hidden } : x))} className="p-1.5 rounded-lg border">{p.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}</button>
                    <button onClick={() => setProducts((prev) => prev.filter((x) => x.id !== p.id))} className="p-1.5 rounded-lg bg-red-500/15 text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => setProducts((prev) => prev.map((x) => x.id === p.id ? { ...x, stock: Math.max(0, x.stock - 1) } : x))} className="w-7 h-7 rounded-lg bg-amber-500/20 font-bold">-</button>
                    <span className="font-extrabold w-6 text-center">{p.stock}</span>
                    <button onClick={() => setProducts((prev) => prev.map((x) => x.id === p.id ? { ...x, stock: x.stock + 1 } : x))} className="w-7 h-7 rounded-lg bg-emerald-500/20 font-bold">+</button>
                  </div>
                  <input type="number" placeholder={`Batch: ${p.morningBatch}`} value={batchDraft[p.id] ?? ''} onChange={(e) => setBatchDraft((d) => ({ ...d, [p.id]: e.target.value }))} className={`w-24 px-2 py-1 rounded-lg border text-[11px] ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {ownerTab === 'reports' && (
        <div className="space-y-5">
          <div className="flex flex-wrap justify-between items-center gap-2">
            <div className="flex gap-1.5">
              {['daily', 'weekly', 'monthly'].map((r) => (
                <button key={r} onClick={() => setReportRange(r)} className={`px-3.5 py-1.5 rounded-xl text-xs font-bold capitalize border ${reportRange === r ? 'bg-[#2C1A12] text-amber-50' : glassCard}`}>{r}</button>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => downloadCSV(`AV-Bakery-${reportRange}-Report.csv`, [
                  ['Metric', 'Amount (INR)'],
                  ['Online Orders', totalOnline],
                  ['Offline POS', totalOffline],
                  ['Expenses', totalExpenses],
                  ['Net Profit', netProfit]
                ])}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> Export CSV/Excel
              </button>
              <button onClick={() => window.print()} className="px-3 py-1.5 rounded-xl bg-stone-900 text-white text-xs font-bold flex items-center gap-1">
                <FileText className="w-3.5 h-3.5" /> Print PDF
              </button>
            </div>
          </div>

          <div id="printable-receipt" className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className={`rounded-2xl p-4 border ${glassCard}`}><div className={`text-[11px] ${mutedText}`}>Online Sales</div><div className="text-xl font-extrabold">₹{totalOnline}</div></div>
              <div className={`rounded-2xl p-4 border ${glassCard}`}><div className={`text-[11px] ${mutedText}`}>Offline POS</div><div className="text-xl font-extrabold">₹{totalOffline}</div></div>
              <div className={`rounded-2xl p-4 border ${glassCard}`}><div className={`text-[11px] ${mutedText}`}>Expenses</div><div className="text-xl font-extrabold text-rose-500">₹{totalExpenses}</div></div>
              <div className={`rounded-2xl p-4 border ${glassCard}`}><div className={`text-[11px] ${mutedText}`}>Net Profit</div><div className="text-xl font-extrabold text-emerald-600">₹{netProfit}</div></div>
            </div>

            <div className={`rounded-3xl border p-5 h-64 ${glassCard}`}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={[
                  { name: 'Online', Amount: totalOnline },
                  { name: 'Offline POS', Amount: totalOffline },
                  { name: 'Expenses', Amount: totalExpenses },
                  { name: 'Net Profit', Amount: netProfit }
                ]}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Amount" fill="#D97706" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className={`rounded-3xl border p-5 flex flex-wrap gap-2 ${glassCard}`}>
            <select value={expCat} onChange={(e) => setExpCat(e.target.value)} className={`px-3 py-2 rounded-xl border text-xs ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`}>
              <option>Ingredients (Flour/Cream/Cocoa)</option><option>LPG / Electricity</option><option>Packaging & Boxes</option><option>Staff / Helper</option>
            </select>
            <input type="number" value={expAmt} onChange={(e) => setExpAmt(e.target.value)} placeholder="Amount ₹" className={`w-28 px-3 py-2 rounded-xl border text-xs ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`} />
            <input value={expNote} onChange={(e) => setExpNote(e.target.value)} placeholder="Note (optional)" className={`flex-1 px-3 py-2 rounded-xl border text-xs ${darkMode ? 'bg-black/30 border-amber-200/15' : 'bg-white border-amber-900/15'}`} />
            <button onClick={() => { if (!expAmt) return; setExpenses((prev) => [{ id: `EXP-${Date.now()}`, category: expCat, amount: Number(expAmt), note: expNote || 'Logged by owner', createdAt: new Date().toISOString() }, ...prev]); setExpAmt(''); setExpNote(''); showToast('Expense logged.'); }} className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold">Add Expense</button>
          </div>
        </div>
      )}

      {ownerTab === 'specs' && (
        <div className={`rounded-3xl border p-6 space-y-4 text-xs leading-relaxed ${glassCard}`}>
          <h3 className="font-bold text-base flex items-center gap-2"><Database className="w-5 h-5 text-amber-600" /> Production Backend Architecture (Supabase + Razorpay)</h3>
          <p className={mutedText}>Live orders, authentication, and owner role permissions are connected via Supabase PostgreSQL + Realtime.</p>
        </div>
      )}
    </div>
  );
}
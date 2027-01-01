import React, { useEffect, useState } from 'react';
import {
  signUpCustomer,
  signInUser,
  signOutUser,
  getCurrentUserProfile,
  placeCodOrder,
  fetchOrders,
  updateOrderStatus,
  subscribeToOrders,
} from '../services/bakeryApi';

export default function LiveSupabasePanel({ cart = [], onClearCart }) {
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup'
  const [sessionInfo, setSessionInfo] = useState(null);
  const [orders, setOrders] = useState([]);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // Auth fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Quick Checkout fields
  const [fulfillment, setFulfillment] = useState('pickup'); // 'pickup' | 'delivery'
  const [area, setArea] = useState('Township, Mathura');
  const [address, setAddress] = useState('');

  const isStaff = ['owner', 'manager', 'cashier'].includes(sessionInfo?.profile?.role);

  const loadSessionAndOrders = async () => {
    try {
      const current = await getCurrentUserProfile();
      setSessionInfo(current);
      if (current) {
        const list = await fetchOrders();
        setOrders(list);
      } else {
        setOrders([]);
      }
    } catch (e) {
      setErrorMsg(e.message);
    }
  };

  useEffect(() => {
    loadSessionAndOrders();
  }, []);

  // Live Realtime updates (no refresh needed!)
  useEffect(() => {
    if (!sessionInfo) return;
    const unsubscribe = subscribeToOrders({
      onNewOrder: (newOrder) => {
        setOrders((prev) => [newOrder, ...prev]);
        setStatusMsg(`New order received: ${newOrder.order_code || 'Order'}`);
      },
      onOrderUpdated: (updated) => {
        setOrders((prev) =>
          prev.map((o) => (o.id === updated.id ? { ...o, ...updated } : o))
        );
      },
    });
    return unsubscribe;
  }, [sessionInfo]);

  const handleAuth = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    setLoading(true);
    try {
      if (authMode === 'signup') {
        await signUpCustomer({ fullName, phone, email, password });
        setStatusMsg('Account created & logged in!');
      } else {
        await signInUser({ email, password });
        setStatusMsg('Logged in successfully!');
      }
      await loadSessionAndOrders();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOutUser();
    setSessionInfo(null);
    setOrders([]);
    setStatusMsg('Logged out.');
  };

  const handlePlaceTestOrder = async () => {
    setErrorMsg('');
    setStatusMsg('');
    setLoading(true);
    try {
      const itemsToOrder =
        cart.length > 0
          ? cart
          : [{ name: 'Chocolate Truffle Cake (500g)', qty: 1, price: 550 }];

      const subtotal = itemsToOrder.reduce(
        (sum, i) => sum + (i.price || 550) * (i.qty || 1),
        0
      );
      const deliveryFee = fulfillment === 'delivery' ? 20 : 0;

      const order = await placeCodOrder({
        customerId: sessionInfo.user.id,
        customerName: sessionInfo.profile.full_name,
        customerPhone: sessionInfo.profile.phone,
        fulfillmentType: fulfillment,
        deliveryArea: fulfillment === 'delivery' ? area : null,
        deliveryAddress: fulfillment === 'delivery' ? address : 'Counter Pickup',
        scheduledDate: new Date().toISOString().slice(0, 10),
        scheduledSlot: 'Next Available',
        subtotal,
        deliveryFee,
        totalAmount: subtotal + deliveryFee,
        items: itemsToOrder,
      });

      setStatusMsg(`Order placed! ID: ${order.order_code}`);
      if (onClearCart) onClearCart();
      await loadSessionAndOrders();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (orderId, newStatus) => {
    setErrorMsg('');
    try {
      const reason = newStatus === 'cancelled' ? 'Rejected by shop owner' : null;
      await updateOrderStatus(orderId, newStatus, reason);
      setStatusMsg(`Order updated to: ${newStatus}`);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  return (
    <div className="max-w-3xl mx-auto my-8 p-6 rounded-2xl bg-white/90 border border-amber-200 shadow-lg text-slate-900">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold">Live Supabase Orders (COD / Pickup)</h2>
        {sessionInfo && (
          <button
            onClick={handleLogout}
            className="text-sm px-3 py-1 rounded-lg bg-slate-200 hover:bg-slate-300"
          >
            Log out ({sessionInfo.profile?.role})
          </button>
        )}
      </div>

      {statusMsg && (
        <div className="mb-3 p-3 rounded-lg bg-emerald-50 text-emerald-800 text-sm border border-emerald-200">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="mb-3 p-3 rounded-lg bg-rose-50 text-rose-800 text-sm border border-rose-200">
          {errorMsg}
        </div>
      )}

      {!sessionInfo ? (
        <form onSubmit={handleAuth} className="space-y-3">
          <div className="flex gap-2 mb-2">
            <button
              type="button"
              onClick={() => setAuthMode('login')}
              className={`px-3 py-1 rounded-lg text-sm font-medium ${
                authMode === 'login' ? 'bg-amber-600 text-white' : 'bg-slate-100'
              }`}
            >
              Login (Customer / Owner)
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('signup')}
              className={`px-3 py-1 rounded-lg text-sm font-medium ${
                authMode === 'signup' ? 'bg-amber-600 text-white' : 'bg-slate-100'
              }`}
            >
              New Customer Sign Up
            </button>
          </div>

          {authMode === 'signup' && (
            <>
              <input
                type="text"
                placeholder="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full px-3 py-2 border rounded-lg"
              />
              <input
                type="tel"
                placeholder="Phone Number (10 digits)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                className="w-full px-3 py-2 border rounded-lg"
              />
            </>
          )}

          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full px-3 py-2 border rounded-lg"
          />
          <input
            type="password"
            placeholder="Password (min 6 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full px-3 py-2 border rounded-lg"
          />

          <button
            disabled={loading}
            type="submit"
            className="w-full py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold"
          >
            {loading ? 'Please wait...' : authMode === 'signup' ? 'Create Account' : 'Sign In'}
          </button>
        </form>
      ) : (
        <div className="space-y-5">
          {/* Customer Quick Order Box */}
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
            <div className="font-semibold">
              Logged in as: {sessionInfo.profile?.full_name} ({sessionInfo.profile?.role})
            </div>
            <div className="flex gap-2">
              <select
                value={fulfillment}
                onChange={(e) => setFulfillment(e.target.value)}
                className="px-3 py-2 border rounded-lg bg-white text-sm"
              >
                <option value="pickup">Counter Pickup (₹0)</option>
                <option value="delivery">Cash on Delivery (+₹20)</option>
              </select>
              {fulfillment === 'delivery' && (
                <input
                  type="text"
                  placeholder="Delivery address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="flex-1 px-3 py-2 border rounded-lg bg-white text-sm"
                />
              )}
            </div>
            <button
              onClick={handlePlaceTestOrder}
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm"
            >
              {loading
                ? 'Placing Order...'
                : cart.length > 0
                ? `Place Real COD Order (${cart.length} item${cart.length > 1 ? 's' : ''})`
                : 'Place Real Test Order (₹550)'}
            </button>
          </div>

          {/* Live Orders List */}
          <div>
            <h3 className="font-bold mb-2">
              {isStaff ? 'Live Owner Order Queue' : 'My Live Orders'} ({orders.length})
            </h3>
            {orders.length === 0 ? (
              <p className="text-sm text-slate-500">No orders yet.</p>
            ) : (
              <div className="space-y-2">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="p-3 rounded-xl border bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                  >
                    <div>
                      <div className="font-semibold text-sm">
                        {order.order_code} — ₹{order.total_amount} ({order.fulfillment_type})
                      </div>
                      <div className="text-xs text-slate-600">
                        {order.customer_name} • {order.customer_phone} • Status:{' '}
                        <span className="font-semibold uppercase">{order.status}</span>
                      </div>
                    </div>

                    {isStaff && (
                      <div className="flex gap-1 flex-wrap">
                        {order.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleStatusChange(order.id, 'preparing')}
                              className="px-2 py-1 text-xs rounded bg-emerald-600 text-white"
                            >
                              Accept
                            </button>
                            <button
                              onClick={() => handleStatusChange(order.id, 'cancelled')}
                              className="px-2 py-1 text-xs rounded bg-rose-600 text-white"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {order.status === 'preparing' && (
                          <button
                            onClick={() => handleStatusChange(order.id, 'ready')}
                            className="px-2 py-1 text-xs rounded bg-amber-600 text-white"
                          >
                            Mark Ready
                          </button>
                        )}
                        {order.status === 'ready' && (
                          <button
                            onClick={() => handleStatusChange(order.id, 'completed')}
                            className="px-2 py-1 text-xs rounded bg-slate-800 text-white"
                          >
                            Complete
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
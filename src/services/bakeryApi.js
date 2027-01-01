import { supabase } from '../supabaseClient';

// 1. CUSTOMER SIGN UP (Email + Password + Profile)
export async function signUpCustomer({ fullName, phone, email, password }) {
  const { data: authData, error: authErr } = await supabase.auth.signUp({
    email,
    password,
  });
  if (authErr) throw authErr;

  const user = authData.user;
  if (!user) throw new Error('Account created, but no user returned.');

  const { error: profErr } = await supabase.from('profiles').insert({
    id: user.id,
    full_name: fullName,
    phone,
    role: 'customer',
  });
  if (profErr) throw profErr;

  return { user, role: 'customer', fullName, phone };
}

// 2. LOGIN (Works for BOTH Customers and Shop Owner/Manager/Cashier)
export async function signInUser({ email, password }) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw error;

  const { data: profile, error: profErr } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', data.user.id)
    .single();
  if (profErr) throw profErr;

  return { user: data.user, profile };
}

// 3. LOG OUT
export async function signOutUser() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

// 4. GET CURRENT LOGGED-IN USER + PROFILE
export async function getCurrentUserProfile() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', session.user.id)
    .single();

  return { user: session.user, profile };
}

// 5. PLACE A REAL COD / PICKUP ORDER
export async function placeCodOrder({
  customerId,
  customerName,
  customerPhone,
  fulfillmentType, // 'delivery' | 'pickup'
  deliveryArea,
  deliveryAddress,
  scheduledDate,
  scheduledSlot,
  subtotal,
  comboDiscount = 0,
  couponCode = null,
  couponDiscount = 0,
  deliveryFee = 0,
  totalAmount,
  items, // [{ product_name, variant, flavor, is_eggless, cake_message, quantity, unit_price }]
}) {
  const { data: order, error: orderErr } = await supabase
    .from('orders')
    .insert({
      customer_id: customerId,
      customer_name: customerName,
      customer_phone: customerPhone,
      source: 'online',
      fulfillment_type: fulfillmentType,
      delivery_area: deliveryArea || null,
      delivery_address: deliveryAddress || null,
      scheduled_date: scheduledDate,
      scheduled_slot: scheduledSlot || null,
      subtotal,
      combo_discount: comboDiscount,
      coupon_code: couponCode,
      coupon_discount: couponDiscount,
      delivery_fee: deliveryFee,
      total_amount: totalAmount,
      payment_method: 'cod_pickup',
      payment_status: 'unpaid',
      priority_level: 2, // Standard COD/Pickup queue
      status: 'pending',
    })
    .select()
    .single();

  if (orderErr) throw orderErr;

  if (items?.length) {
    const lineItems = items.map((item) => ({
      order_id: order.id,
      product_id: null, // Uses product_name for now until products table is synced
      product_name: item.name || item.product_name,
      variant: item.variant || null,
      flavor: item.flavor || null,
      is_eggless: item.isEggless ?? true,
      cake_message: item.cakeMessage || null,
      quantity: item.qty || item.quantity || 1,
      unit_price: item.price || item.unit_price,
    }));

    const { error: itemsErr } = await supabase.from('order_items').insert(lineItems);
    if (itemsErr) throw itemsErr;
  }

  return order;
}

// 6. FETCH ORDERS (Customers see ONLY theirs; Staff see ALL)
export async function fetchOrders() {
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

// 7. OWNER: ACCEPT OR REJECT / UPDATE ORDER STATUS
export async function updateOrderStatus(orderId, newStatus, cancelReason = null) {
  const updatePayload = { status: newStatus };
  if (newStatus === 'cancelled' && cancelReason) {
    updatePayload.cancel_reason = cancelReason;
  }

  const { data, error } = await supabase
    .from('orders')
    .update(updatePayload)
    .eq('id', orderId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// 8. LIVE REALTIME SUBSCRIPTION (Instant updates without refreshing!)
export function subscribeToOrders({ onNewOrder, onOrderUpdated }) {
  const channel = supabase
    .channel('av-bakery-live-orders')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'orders' },
      (payload) => onNewOrder?.(payload.new)
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'orders' },
      (payload) => onOrderUpdated?.(payload.new)
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
import React, { useEffect, useMemo, useState } from 'react';
import {
  Sprout, ShoppingBasket, Leaf, LogIn, LogOut, Plus, Search,
  MapPin, PackageCheck, Tractor, ArrowRight, Menu, X, BrainCircuit,
  Users, Trash2, RefreshCw, ShieldCheck, UserRound, Store,
  ClipboardList, Activity, Phone, MessageCircle, Wallet, Clock,
  CheckCircle
} from 'lucide-react';
import { api, setSession, clearSession, getUser } from './api';

const money = n =>
  `Rs. ${Number(n || 0).toLocaleString('en-LK', {
    maximumFractionDigits: 2
  })}`;

function App() {
  const [user, setUser] = useState(getUser());
  const [page, setPage] = useState('market');
  const [listings, setListings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [q, setQ] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [mobileMenu, setMobileMenu] = useState(false);

  const [auth, setAuth] = useState({
    name: '', email: '', password: '', phone: '',
    location: '', role: 'farmer'
  });

  const [form, setForm] = useState({
    title: '', crop: '', description: '', quantity_kg: '',
    price_per_kg: '', location: '', image_url: ''
  });

  const [orderQty, setOrderQty] = useState({});
  const [price, setPrice] = useState({
    crop: '', quantity_kg: '100', base_price_lkr: ''
  });

  const [suggestion, setSuggestion] = useState(null);

  const [adminSummary, setAdminSummary] = useState(null);
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminOrders, setAdminOrders] = useState([]);
  const [adminPayments, setAdminPayments] = useState([]);

  const [adminActivityLogs, setAdminActivityLogs] = useState([]);
  const [adminActivityLoading, setAdminActivityLoading] = useState(false);

  const [adminLoading, setAdminLoading] = useState(false);
  const [adminOrdersLoading, setAdminOrdersLoading] = useState(false);

  const flash = message => {
    setNotice(message);
    setTimeout(() => setNotice(''), 4500);
  };

  // Marketplace
  async function loadMarket() {
    try {
      const d = await api(`/listings?q=${encodeURIComponent(q)}`);
      setListings(d.listings || []);
    } catch (e) {
      flash(e.message);
    }
  }

  // Buyer and Farmer private information
  async function loadPrivate() {
    if (!user) return;

    try {
      if (user.role === 'admin') {
        setOrders([]);
        return;
      }

      const [l, o] = await Promise.all([
        user.role === 'farmer'
          ? api('/listings/mine')
          : Promise.resolve({ listings: [] }),
        api('/orders/mine')
      ]);

      if (user.role === 'farmer') {
        setListings(l.listings || []);
      }

      setOrders(o.orders || []);
    } catch (e) {
      flash(e.message);
    }
  }

  // Admin dashboard
  async function loadAdmin() {
    if (!user || user.role !== 'admin') return;

    setAdminLoading(true);

    try {
      const [summary, users] = await Promise.all([
        api('/admin/summary'),
        api('/admin/users')
      ]);

      setAdminSummary(summary);
      setAdminUsers(users.users || []);
    } catch (e) {
      flash(e.message);
    } finally {
      setAdminLoading(false);
    }
  }

  // Admin orders and payment history
  async function loadAdminOrders() {
    if (!user || user.role !== 'admin') return;

    setAdminOrdersLoading(true);

    try {
      const [orderData, paymentData] = await Promise.all([
        api('/admin/orders'),
        api('/admin/payments')
      ]);

      setAdminOrders(orderData.orders || []);
      setAdminPayments(paymentData.payments || []);
    } catch (e) {
      flash(e.message);
    } finally {
      setAdminOrdersLoading(false);
    }
  }

  // Admin Activity Logs
  async function loadAdminActivityLogs() {
    if (!user || user.role !== 'admin') return;

    setAdminActivityLoading(true);

    try {
      const d = await api('/admin/activity-logs');
      setAdminActivityLogs(d.logs || []);
    } catch (e) {
      flash(e.message);
    } finally {
      setAdminActivityLoading(false);
    }
  }

  // WhatsApp helpers
  function whatsappNumber(phone) {
    let number = String(phone || '').replace(/\D/g, '');

    if (number.startsWith('0')) {
      number = '94' + number.slice(1);
    }

    return number;
  }

  function sendWhatsApp(phone, message) {
    const number = whatsappNumber(phone);

    if (!number || number.length < 10) {
      flash('Valid phone number is not available.');
      return;
    }

    window.open(
      `https://wa.me/${number}?text=${encodeURIComponent(message)}`,
      '_blank'
    );
  }

  function messageBuyer(o) {
    const fee = Number(
      o.buyer_maintenance_fee || Number(o.total_price) * 0.05
    );

    const message =
      `HARVESTLINK - Order #${o.id}\n\n` +
      `Hello ${o.buyer_name},\n\n` +
      `Crop: ${o.crop || o.listing_title}\n` +
      `Quantity: ${o.quantity_kg} kg\n` +
      `Order value: ${money(o.total_price)}\n` +
      `App Maintenance Fee (5%): ${money(fee)}\n\n` +
      `Please transfer the App Maintenance Fee separately to the HARVESTLINK Admin account.\n` +
      `Please contact Admin for bank account details.\n\n` +
      `Thank you for using HARVESTLINK!`;

    sendWhatsApp(o.buyer_phone, message);
  }

  function messageFarmer(o) {
    const fee = Number(
      o.farmer_maintenance_fee || Number(o.total_price) * 0.05
    );

    const message =
      `HARVESTLINK - Order #${o.id}\n\n` +
      `Hello ${o.farmer_name},\n\n` +
      `New order details:\n` +
      `Crop: ${o.crop || o.listing_title}\n` +
      `Buyer: ${o.buyer_name}\n` +
      `Quantity: ${o.quantity_kg} kg\n` +
      `Order value: ${money(o.total_price)}\n` +
      `App Maintenance Fee (5%): ${money(fee)}\n\n` +
      `Please collect the full order payment from the Buyer.\n` +
      `Please transfer your App Maintenance Fee separately to the HARVESTLINK Admin account.\n` +
      `Contact Admin for bank account details.\n\nThank you!`;

    sendWhatsApp(o.farmer_phone, message);
  }

  function messageFarmerAfterPayment(o) {
    const fee = Number(
      o.farmer_maintenance_fee || Number(o.total_price) * 0.05
    );

    const message =
      `HARVESTLINK - Order #${o.id}\n\n` +
      `Hello ${o.farmer_name},\n\n` +
      `The Buyer payment has been confirmed as received.\n` +
      `Order value: ${money(o.total_price)}\n` +
      `Your App Maintenance Fee (5%): ${money(fee)}\n\n` +
      `Please transfer your maintenance fee separately to the HARVESTLINK Admin account.\n` +
      `Please contact Admin for bank account details.\n\nThank you!`;

    sendWhatsApp(o.farmer_phone, message);
  }

  // Buyer reports direct payment to Farmer
  async function reportBuyerPayment(id) {
    if (!window.confirm(
      'Have you transferred the full order amount directly to the Farmer?'
    )) return;

    setBusy(true);

    try {
      const result = await api(`/orders/${id}/report-payment`, {
        method: 'POST',
        body: JSON.stringify({
          note: 'Buyer reported direct payment to farmer.'
        })
      });

      flash(result.message || 'Payment reported successfully.');
      await loadPrivate();
    } catch (e) {
      flash(e.message);
    } finally {
      setBusy(false);
    }
  }

  // Farmer confirms receipt of direct Buyer payment
  async function confirmBuyerPayment(id) {
    if (!window.confirm(
      'Have you actually received the full order payment from the Buyer?'
    )) return;

    setBusy(true);

    try {
      const result = await api(
        `/orders/${id}/confirm-buyer-payment`,
        { method: 'POST' }
      );

      flash(result.message || 'Buyer payment confirmed.');
      await loadPrivate();
    } catch (e) {
      flash(e.message);
    } finally {
      setBusy(false);
    }
  }

  // Admin verifies maintenance fee
  async function markMaintenancePaid(id, party) {
    if (!window.confirm(
      `Have you checked the bank transfer and received the ${party} App Maintenance Fee? Mark as PAID?`
    )) return;

    setBusy(true);

    try {
      const result = await api(
        `/admin/orders/${id}/maintenance/${party}`,
        { method: 'PATCH' }
      );

      flash(result.message || 'Payment verified.');
      await Promise.all([loadAdminOrders(), loadAdmin()]);
    } catch (e) {
      flash(e.message);
    } finally {
      setBusy(false);
    }
  }

  // Cancel an order
  async function cancelOrder(id) {
    const reason = window.prompt(
      'Enter the reason for cancelling this order:'
    );

    if (reason === null) return;

    if (!reason.trim()) {
      flash('Please enter a cancellation reason.');
      return;
    }

    if (!window.confirm('Are you sure you want to cancel this order?')) {
      return;
    }

    setBusy(true);

    try {
      const result = await api(`/orders/${id}/cancel`, {
        method: 'PATCH',
        body: JSON.stringify({ reason: reason.trim() })
      });

      flash(result.message || 'Order cancelled successfully.');

      await Promise.all([
        loadPrivate(),
        loadMarket(),
        user?.role === 'admin'
          ? loadAdminOrders()
          : Promise.resolve()
      ]);
    } catch (e) {
      flash(e.message);
    } finally {
      setBusy(false);
    }
  }

  // Cancel a listing
  async function cancelListing(id) {
    const reason = window.prompt(
      'Enter the reason for cancelling this listing:'
    );

    if (reason === null) return;

    if (!reason.trim()) {
      flash('Please enter a cancellation reason.');
      return;
    }

    if (!window.confirm('Are you sure you want to cancel this listing?')) {
      return;
    }

    setBusy(true);

    try {
      const result = await api(`/listings/${id}/cancel`, {
        method: 'PATCH',
        body: JSON.stringify({ reason: reason.trim() })
      });

      flash(result.message || 'Listing cancelled successfully.');

      await Promise.all([loadPrivate(), loadMarket()]);
    } catch (e) {
      flash(e.message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    loadMarket();
  }, []);

  useEffect(() => {
    if (!user) return;

    loadPrivate();

    if (user.role === 'admin') {
      loadAdmin();
      loadAdminOrders();
    } else {
      setAdminSummary(null);
      setAdminUsers([]);
      setAdminOrders([]);
      setAdminPayments([]);
      setAdminActivityLogs([]);
    }
  }, [user]);

  useEffect(() => {
    if (user?.role === 'admin' && page === 'dashboard') {
      loadAdmin();
    }

    if (user?.role === 'admin' && page === 'orders') {
      loadAdminOrders();
    }

    if (user?.role === 'admin' && page === 'activity-logs') {
      loadAdminActivityLogs();
    }
  }, [page]);

  // Login and Register
  async function submitAuth(e) {
    e.preventDefault();
    setBusy(true);

    try {
      const d = await api(`/auth/${authMode}`, {
        method: 'POST',
        body: JSON.stringify(auth)
      });

      setSession(d);
      setUser(d.user);
      setShowAuth(false);
      setPage('dashboard');
      flash(`Welcome, ${d.user.name}!`);
    } catch (e) {
      flash(e.message);
    } finally {
      setBusy(false);
    }
  }

  // Create listing
  async function createListing(e) {
    e.preventDefault();
    setBusy(true);

    try {
      await api('/listings', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          quantity_kg: Number(form.quantity_kg),
          price_per_kg: Number(form.price_per_kg)
        })
      });

      setForm({
        title: '', crop: '', description: '', quantity_kg: '',
        price_per_kg: '', location: '', image_url: ''
      });

      flash('Your harvest is now listed.');
      await loadPrivate();
    } catch (e) {
      flash(e.message);
    } finally {
      setBusy(false);
    }
  }

  // Place order
  async function placeOrder(l) {
    const qty = Number(orderQty[l.id] || 1);

    if (!(qty > 0) || qty > Number(l.quantity_kg)) {
      flash('Please enter a valid quantity.');
      return;
    }

    setBusy(true);

    try {
      const d = await api('/orders', {
        method: 'POST',
        body: JSON.stringify({
          listing_id: l.id,
          quantity_kg: qty
        })
      });

      flash(
        `${d.message} Total: ${money(d.total_price)}. ` +
        `Buyer Maintenance Fee: ${money(d.buyer_maintenance_fee)}`
      );

      await loadMarket();
      await loadPrivate();
    } catch (e) {
      flash(e.message);
    } finally {
      setBusy(false);
    }
  }

  // Farmer order status
  async function updateOrder(id, status) {
    try {
      await api(`/orders/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });

      flash('Order updated.');
      await loadPrivate();
    } catch (e) {
      flash(e.message);
    }
  }

  // Price guide
  async function priceCheck(e) {
    e.preventDefault();

    try {
      setSuggestion(await api('/ai/price-suggestion', {
        method: 'POST',
        body: JSON.stringify(price)
      }));
    } catch (e) {
      flash(e.message);
    }
  }

  // Admin delete user
  async function deleteUser(id, name) {
    if (!window.confirm(
      `Are you sure you want to delete ${name}? Related orders and payment history will also be deleted.`
    )) return;

    setBusy(true);

    try {
      const result = await api(`/admin/users/${id}`, {
        method: 'DELETE'
      });

      flash(result.message || 'User deleted successfully.');
      await Promise.all([loadAdmin(), loadAdminOrders()]);
    } catch (e) {
      flash(e.message);
    } finally {
      setBusy(false);
    }
  }

  function logout() {
    clearSession();
    setUser(null);
    setPage('market');
    setAdminSummary(null);
    setAdminUsers([]);
    setAdminOrders([]);
    setAdminPayments([]);
    setAdminActivityLogs([]);
    setOrders([]);
    flash('You have logged out.');
  }

  const filtered = useMemo(
    () => listings.filter(x =>
      `${x.title} ${x.crop} ${x.location}`
        .toLowerCase()
        .includes(q.toLowerCase())
    ),
    [listings, q]
  );

  const nav = [
    ['market', 'Marketplace'],
    ['dashboard', user?.role === 'admin' ? 'Admin Dashboard' : 'Dashboard'],
    ['orders', 'Orders'],
    ...(user?.role === 'admin' ? [['activity-logs', 'Activity Logs']] : []),
    ['price', 'Price Guide']
  ];

  return (
    <div className="app">
      <header className="topbar">
        <a className="brand" href="#" onClick={e => {
          e.preventDefault();
          setPage('market');
        }}>
          <span className="brandmark"><Sprout size={23} /></span>
          <span>
            harvest<span className="brandlight">link</span>
            <small>FROM FARM TO MARKET</small>
          </span>
        </a>

        <nav className={mobileMenu ? 'nav open' : 'nav'}>
          {nav.map(([id, label]) => (
            <button
              key={id}
              className={page === id ? 'navlink active' : 'navlink'}
              onClick={() => {
                setPage(id);
                setMobileMenu(false);

                if (id === 'market') loadMarket();

                if (id === 'dashboard' || id === 'orders') {
                  loadPrivate();
                }

                if (id === 'dashboard' && user?.role === 'admin') {
                  loadAdmin();
                }

                if (id === 'orders' && user?.role === 'admin') {
                  loadAdminOrders();
                }

                if (id === 'activity-logs' && user?.role === 'admin') {
                  loadAdminActivityLogs();
                }
              }}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="head-actions">
          {user ? (
            <>
              <span className="user-chip">
                {user.name} · {user.role}
              </span>
              <button className="iconbtn" onClick={logout} title="Log out">
                <LogOut size={18} />
              </button>
            </>
          ) : (
            <button
              className="btn btn-dark btn-small"
              onClick={() => setShowAuth(true)}
            >
              <LogIn size={16} /> Sign in
            </button>
          )}

          <button
            className="iconbtn mobile-toggle"
            onClick={() => setMobileMenu(!mobileMenu)}
          >
            {mobileMenu ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      {notice && <div className="toast">{notice}</div>}

      {/* MARKETPLACE */}
      {page === 'market' && (
        <>
          <section className="hero">
            <div className="hero-copy">
              <div className="eyebrow">
                <Leaf size={15} /> A smarter agricultural marketplace
              </div>

              <h1>Good harvests.<br /><em>Better connections.</em></h1>

              <p>
                Bringing farmers and buyers together. Discover fresh local
                produce, transparent prices and new opportunities.
              </p>

              <div className="hero-actions">
                <button
                  className="btn btn-lime"
                  onClick={() =>
                    user?.role === 'farmer'
                      ? setPage('dashboard')
                      : setShowAuth(true)
                  }
                >
                  Start selling <ArrowRight size={17} />
                </button>

                <button
                  className="btn btn-outline"
                  onClick={() =>
                    document.getElementById('market')?.scrollIntoView({
                      behavior: 'smooth'
                    })
                  }
                >
                  Explore produce
                </button>
              </div>

              <div className="hero-stats">
                <div><b>01</b><span>Connect directly</span></div>
                <div><b>02</b><span>Discover produce</span></div>
                <div><b>03</b><span>Grow together</span></div>
              </div>
            </div>

            <div className="hero-art">
              <div className="sun"></div>
              <div className="field field1"></div>
              <div className="field field2"></div>
              <div className="field field3"></div>
              <div className="produce-card">
                <span>🌾</span>
                <div>
                  <b>Local harvests</b>
                  <small>Fresh from the farm</small>
                </div>
                <Leaf />
              </div>
            </div>
          </section>

          <section className="trust-strip">
            <span><Tractor /> Built for farming communities</span>
            <span><ShoppingBasket /> Simple buying & selling</span>
            <span><PackageCheck /> Clear order tracking</span>
          </section>

          <main id="market" className="section">
            <div className="section-head">
              <div>
                <div className="eyebrow">THE MARKETPLACE</div>
                <h2>Fresh from the fields</h2>
                <p>Browse available harvests from local farmers.</p>
              </div>

              <div className="searchbox">
                <Search size={18} />
                <input
                  value={q}
                  onChange={e => setQ(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && loadMarket()}
                  placeholder="Search crops or locations..."
                />
                <button onClick={loadMarket}>Search</button>
              </div>
            </div>

            <div className="listing-grid">
              {filtered.map(l => (
                <article className="listing-card" key={l.id}>
                  <div className="crop-visual">
                    <span>{cropEmoji(l.crop)}</span>
                    <small>FRESH HARVEST</small>
                  </div>

                  <div className="listing-body">
                    <div className="card-kicker">{l.crop}</div>
                    <h3>{l.title}</h3>

                    <p className="location">
                      <MapPin size={14} /> {l.location}
                    </p>

                    <div className="price-row">
                      <div>
                        <b>{money(l.price_per_kg)}</b>
                        <small>per kg</small>
                      </div>
                      <span>
                        {Number(l.quantity_kg).toLocaleString()} kg available
                      </span>
                    </div>

                    {user?.role === 'buyer' ? (
                      <>
                        <div className="seller-note">
                          <span>Farmer: {l.farmer_name}</span>
                          {l.farmer_phone ? (
                            <a
                              href={`tel:${l.farmer_phone}`}
                              className="farmer-phone"
                            >
                              <Phone size={15} /> Call Farmer: {l.farmer_phone}
                            </a>
                          ) : (
                            <span>Phone number not provided</span>
                          )}
                        </div>

                        <div className="buy-row">
                          <input
                            type="number"
                            min="0.01"
                            max={l.quantity_kg}
                            step="any"
                            value={orderQty[l.id] || 1}
                            onChange={e =>
                              setOrderQty({
                                ...orderQty,
                                [l.id]: e.target.value
                              })
                            }
                          />
                          <button
                            className="btn btn-dark"
                            disabled={busy}
                            onClick={() => placeOrder(l)}
                          >
                            Order
                          </button>
                        </div>
                      </>
                    ) : !user ? (
                      <button
                        className="btn btn-dark full"
                        onClick={() => setShowAuth(true)}
                      >
                        Sign in to order
                      </button>
                    ) : (
                      <div className="seller-note">
                        Listed by {l.farmer_name}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>

            {!filtered.length && (
              <div className="empty">
                <ShoppingBasket size={34} />
                <h3>No harvests found yet</h3>
                <p>
                  Try another search, or sign in as a farmer to publish
                  the first listing.
                </p>
              </div>
            )}
          </main>
        </>
      )}

      {/* DASHBOARD */}
      {page === 'dashboard' && (
        <main className="section page-section">
          <div className="eyebrow">
            {user?.role === 'admin' ? 'ADMINISTRATION' : 'YOUR WORKSPACE'}
          </div>

          <h2>
            {user?.role === 'admin' ? 'Admin Dashboard' : 'Dashboard'}
          </h2>

          {!user ? (
            <LoginPrompt open={() => setShowAuth(true)} />
          ) : user.role === 'admin' ? (
            <>
              <p className="muted">
                Welcome back, {user.name}. Manage your HarvestLink platform.
              </p>

              <div className="admin-heading">
                <div>
                  <h3><ShieldCheck size={21} /> Platform overview</h3>
                  <p className="muted">Live information from your database.</p>
                </div>

                <button
                  className="btn btn-outline"
                  onClick={() => {
                    loadAdmin();
                    loadAdminOrders();
                  }}
                  disabled={adminLoading}
                >
                  <RefreshCw size={16} /> Refresh
                </button>
              </div>

              {adminLoading && !adminSummary ? (
                <div className="empty">Loading admin information...</div>
              ) : (
                <div className="dashboard-cards admin-metrics">
                  <div className="metric">
                    <span><Users size={17} /> Total users</span>
                    <b>{adminSummary?.total_users ?? 0}</b>
                    <small>Registered accounts</small>
                  </div>

                  <div className="metric">
                    <span><Sprout size={17} /> Farmers</span>
                    <b>{adminSummary?.total_farmers ?? 0}</b>
                    <small>Farmer accounts</small>
                  </div>

                  <div className="metric">
                    <span><UserRound size={17} /> Buyers</span>
                    <b>{adminSummary?.total_buyers ?? 0}</b>
                    <small>Buyer accounts</small>
                  </div>

                  <div className="metric">
                    <span><Store size={17} /> Listings</span>
                    <b>{adminSummary?.total_listings ?? 0}</b>
                    <small>Published harvests</small>
                  </div>

                  <div className="metric">
                    <span><ClipboardList size={17} /> Orders</span>
                    <b>{adminSummary?.total_orders ?? 0}</b>
                    <small>Platform orders</small>
                  </div>

                  <div className="metric">
                    <span><Wallet size={17} /> Buyer fees received</span>
                    <b>{money(adminSummary?.buyer_fees_received)}</b>
                    <small>Verified Buyer fees</small>
                  </div>

                  <div className="metric">
                    <span><Wallet size={17} /> Farmer fees received</span>
                    <b>{money(adminSummary?.farmer_fees_received)}</b>
                    <small>Verified Farmer fees</small>
                  </div>

                  <div className="metric">
                    <span><CheckCircle size={17} /> Total fees received</span>
                    <b>{money(adminSummary?.total_maintenance_fees_received)}</b>
                    <small>Paid maintenance fees only</small>
                  </div>

                  <div className="metric">
                    <span><Clock size={17} /> Pending fees</span>
                    <b>{money(adminSummary?.total_maintenance_fees_pending)}</b>
                    <small>Awaiting verification</small>
                  </div>
                </div>
              )}

              <section className="panel admin-users-panel">
                <div className="admin-heading">
                  <div>
                    <h3><Users size={21} /> User Management</h3>
                    <p className="muted">
                      View and manage registered platform users.
                    </p>
                  </div>
                  <span className="status">{adminUsers.length} Users</span>
                </div>

                {adminLoading ? (
                  <div className="empty">Loading users...</div>
                ) : adminUsers.length ? (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>ID</th><th>Name</th><th>Email</th><th>Phone</th>
                          <th>Role</th><th>Location</th><th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {adminUsers.map(u => (
                          <tr key={u.id}>
                            <td>{u.id}</td>
                            <td>{u.name}</td>
                            <td>{u.email}</td>
                            <td>{u.phone || '—'}</td>
                            <td><span className="status">{u.role}</span></td>
                            <td>{u.location || '—'}</td>
                            <td>
                              {u.role !== 'admin' ? (
                                <button
                                  className="admin-delete-btn"
                                  disabled={busy}
                                  onClick={() => deleteUser(u.id, u.name)}
                                  title="Delete user"
                                >
                                  <Trash2 size={15} /> Delete
                                </button>
                              ) : (
                                <span className="muted">Protected</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="empty">
                    <Users size={34} />
                    <h3>No users found</h3>
                    <p>Registered users will appear here.</p>
                  </div>
                )}
              </section>
            </>
          ) : (
            <>
              <p className="muted">
                Welcome back, {user.name}. Manage your HarvestLink activity.
              </p>

              <div className="dashboard-cards">
                <div className="metric">
                  <span>Account type</span>
                  <b>{user.role}</b>
                  <small>{user.location || 'Location not added'}</small>
                </div>

                <div className="metric">
                  <span>My listings</span>
                  <b>{user.role === 'farmer' ? listings.length : '—'}</b>
                  <small>My harvest listings</small>
                </div>

                <div className="metric">
                  <span>My orders</span>
                  <b>{orders.length}</b>
                  <small>Order activity</small>
                </div>
              </div>

              {user.role === 'farmer' ? (
                <div className="two-col">
                  <section className="panel">
                    <h3><Plus /> Publish a harvest</h3>

                    <form className="form-grid" onSubmit={createListing}>
                      <Field
                        label="Listing title"
                        value={form.title}
                        set={v => setForm({ ...form, title: v })}
                        placeholder="e.g. Fresh Nuwara Eliya carrots"
                        required
                      />

                      <Field
                        label="Crop"
                        value={form.crop}
                        set={v => setForm({ ...form, crop: v })}
                        placeholder="e.g. Carrot"
                        required
                      />

                      <Field
                        label="Quantity (kg)"
                        type="number"
                        value={form.quantity_kg}
                        set={v => setForm({ ...form, quantity_kg: v })}
                        required
                      />

                      <Field
                        label="Price per kg (LKR)"
                        type="number"
                        value={form.price_per_kg}
                        set={v => setForm({ ...form, price_per_kg: v })}
                        required
                      />

                      <Field
                        label="Location"
                        value={form.location}
                        set={v => setForm({ ...form, location: v })}
                        placeholder="Town / District"
                        required
                      />

                      <Field
                        label="Image URL (optional)"
                        value={form.image_url}
                        set={v => setForm({ ...form, image_url: v })}
                        placeholder="https://..."
                      />

                      <label className="field full-field">
                        Description
                        <textarea
                          value={form.description}
                          onChange={e =>
                            setForm({
                              ...form,
                              description: e.target.value
                            })
                          }
                        />
                      </label>

                      <button
                        className="btn btn-green full-field"
                        disabled={busy}
                      >
                        Publish listing
                      </button>
                    </form>
                  </section>

                  <section className="panel">
                    <h3><PackageCheck /> Your harvest listings</h3>

                    {listings.map(l => (
                      <div className="simple-row" key={l.id}>
                        <div>
                          <b>{l.title}</b>
                          <small>{l.crop} · {l.quantity_kg} kg</small>
                          <small>Status: {l.status}</small>

                          {l.status === 'cancelled' && l.cancellation_reason && (
                            <small>Reason: {l.cancellation_reason}</small>
                          )}
                        </div>

                        <div>
                          <span>{money(l.price_per_kg)}/kg</span>

                          {l.status === 'available' && (
                            <button
                              className="btn btn-small"
                              style={{
                                marginTop: '8px',
                                background: '#b42318',
                                color: 'white'
                              }}
                              disabled={busy}
                              onClick={() => cancelListing(l.id)}
                            >
                              Cancel Listing
                            </button>
                          )}

                          {l.status === 'cancelled' && (
                            <span className="status">Cancelled</span>
                          )}
                        </div>
                      </div>
                    ))}

                    {!listings.length && (
                      <p className="muted">
                        Your listings will appear here.
                      </p>
                    )}
                  </section>
                </div>
              ) : (
                <section className="panel">
                  <h3><ShoppingBasket /> Buyer account</h3>
                  <p>
                    Browse the marketplace and place orders directly with
                    farmers.
                  </p>
                  <button
                    className="btn btn-green"
                    onClick={() => setPage('market')}
                  >
                    Browse harvests
                  </button>
                </section>
              )}
            </>
          )}
        </main>
      )}

      {/* ORDERS */}
      {page === 'orders' && (
        <main className="section page-section">
          <div className="eyebrow">ORDER MANAGEMENT</div>

          <h2>
            {user?.role === 'admin' ? 'All Platform Orders' : 'Your orders'}
          </h2>

          {!user ? (
            <LoginPrompt open={() => setShowAuth(true)} />
          ) : user.role === 'admin' ? (
            <section className="panel">
              <div className="admin-heading">
                <div>
                  <h3>
                    <ClipboardList size={21} /> All Orders & Maintenance Fees
                  </h3>
                  <p className="muted">
                    Manage Buyer and Farmer App Maintenance Fees separately.
                  </p>
                </div>

                <button
                  className="btn btn-outline"
                  onClick={() => {
                    loadAdminOrders();
                    loadAdmin();
                  }}
                  disabled={adminOrdersLoading}
                >
                  <RefreshCw size={16} /> Refresh
                </button>
              </div>

              <div className="dashboard-cards admin-metrics">
                <div className="metric">
                  <span><Wallet size={17} /> Buyer fees paid</span>
                  <b>
                    {money(adminOrders.reduce((sum, o) =>
                      sum + (
                        o.buyer_maintenance_status === 'paid'
                          ? Number(o.buyer_maintenance_fee || o.buyer_fee || 0)
                          : 0
                      ), 0
                    ))}
                  </b>
                  <small>Verified Buyer fees</small>
                </div>

                <div className="metric">
                  <span><Wallet size={17} /> Farmer fees paid</span>
                  <b>
                    {money(adminOrders.reduce((sum, o) =>
                      sum + (
                        o.farmer_maintenance_status === 'paid'
                          ? Number(o.farmer_maintenance_fee || o.farmer_fee || 0)
                          : 0
                      ), 0
                    ))}
                  </b>
                  <small>Verified Farmer fees</small>
                </div>

                <div className="metric">
                  <span><CheckCircle size={17} /> Total fees received</span>
                  <b>
                    {money(adminOrders.reduce((sum, o) => {
                      const buyer =
                        o.buyer_maintenance_status === 'paid'
                          ? Number(o.buyer_maintenance_fee || o.buyer_fee || 0)
                          : 0;

                      const farmer =
                        o.farmer_maintenance_status === 'paid'
                          ? Number(o.farmer_maintenance_fee || o.farmer_fee || 0)
                          : 0;

                      return sum + buyer + farmer;
                    }, 0))}
                  </b>
                  <small>Paid fees only</small>
                </div>

                <div className="metric">
                  <span><Clock size={17} /> Pending fees</span>
                  <b>
                    {money(adminOrders.reduce((sum, o) => {
                      const buyer =
                        o.buyer_maintenance_status !== 'paid'
                          ? Number(o.buyer_maintenance_fee || o.buyer_fee || 0)
                          : 0;

                      const farmer =
                        o.farmer_maintenance_status !== 'paid'
                          ? Number(o.farmer_maintenance_fee || o.farmer_fee || 0)
                          : 0;

                      return sum + buyer + farmer;
                    }, 0))}
                  </b>
                  <small>Awaiting verification</small>
                </div>
              </div>

              {adminOrdersLoading ? (
                <div className="empty">Loading orders...</div>
              ) : adminOrders.length ? (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Crop</th>
                        <th>Buyer</th>
                        <th>Buyer Phone</th>
                        <th>Farmer</th>
                        <th>Farmer Phone</th>
                        <th>Quantity</th>
                        <th>Order Total</th>
                        <th>Buyer Fee 5%</th>
                        <th>Farmer Fee 5%</th>
                        <th>Buyer Payment</th>
                        <th>WhatsApp</th>
                        <th>Order Status</th>
                        <th>Date</th>
                        <th>Admin Action</th>
                      </tr>
                    </thead>

                    <tbody>
                      {adminOrders.map(o => (
                        <tr key={o.id}>
                          <td>#{o.id}</td>
                          <td>{o.crop || o.listing_title || '—'}</td>
                          <td>{o.buyer_name || '—'}</td>
                          <td>{o.buyer_phone || '—'}</td>
                          <td>{o.farmer_name || '—'}</td>
                          <td>{o.farmer_phone || '—'}</td>
                          <td>{o.quantity_kg} kg</td>
                          <td>{money(o.total_price)}</td>

                          <td>
                            <b>{money(o.buyer_maintenance_fee || o.buyer_fee)}</b>
                            <small className="status">
                              {o.buyer_maintenance_status || 'pending'}
                            </small>

                            {o.buyer_fee_paid_at && (
                              <small>
                                {new Date(o.buyer_fee_paid_at).toLocaleString()}
                              </small>
                            )}

                            <button
                              className="btn btn-green btn-small"
                              disabled={
                                busy || o.buyer_maintenance_status === 'paid'
                              }
                              onClick={() => markMaintenancePaid(o.id, 'buyer')}
                            >
                              {o.buyer_maintenance_status === 'paid'
                                ? 'Paid'
                                : 'Verify & Mark Paid'}
                            </button>
                          </td>

                          <td>
                            <b>{money(o.farmer_maintenance_fee || o.farmer_fee)}</b>
                            <small className="status">
                              {o.farmer_maintenance_status || 'pending'}
                            </small>

                            {o.farmer_fee_paid_at && (
                              <small>
                                {new Date(o.farmer_fee_paid_at).toLocaleString()}
                              </small>
                            )}

                            <button
                              className="btn btn-green btn-small"
                              disabled={
                                busy || o.farmer_maintenance_status === 'paid'
                              }
                              onClick={() => markMaintenancePaid(o.id, 'farmer')}
                            >
                              {o.farmer_maintenance_status === 'paid'
                                ? 'Paid'
                                : 'Verify & Mark Paid'}
                            </button>
                          </td>

                          <td>
                            {o.buyer_paid_farmer ? (
                              <>
                                <span className="status">Received</span>
                                {o.farmer_received_at && (
                                  <small>
                                    {new Date(o.farmer_received_at).toLocaleString()}
                                  </small>
                                )}
                              </>
                            ) : o.buyer_payment_reported_at ? (
                              <>
                                <span className="status">Reported</span>
                                <small>
                                  {new Date(o.buyer_payment_reported_at).toLocaleString()}
                                </small>
                              </>
                            ) : (
                              <span className="status">Not reported</span>
                            )}
                          </td>

                          <td>
                            <div style={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '8px',
                              minWidth: '105px'
                            }}>
                              <button
                                type="button"
                                onClick={() => messageBuyer(o)}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: '6px',
                                  width: '100%',
                                  padding: '10px 12px',
                                  border: 'none',
                                  borderRadius: '7px',
                                  backgroundColor: '#176b45',
                                  color: '#ffffff',
                                  fontWeight: 700,
                                  cursor: 'pointer'
                                }}
                              >
                                <MessageCircle size={14} /> Buyer
                              </button>

                              <button
                                type="button"
                                onClick={() => messageFarmer(o)}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: '6px',
                                  width: '100%',
                                  padding: '10px 12px',
                                  border: 'none',
                                  borderRadius: '7px',
                                  backgroundColor: '#176b45',
                                  color: '#ffffff',
                                  fontWeight: 700,
                                  cursor: 'pointer'
                                }}
                              >
                                <MessageCircle size={14} /> Farmer
                              </button>
                            </div>
                          </td>

                          <td>
                            <span className="status">{o.status}</span>
                            {o.status === 'cancelled' && o.cancellation_reason && (
                              <small>{o.cancellation_reason}</small>
                            )}
                          </td>

                          <td>
                            {o.created_at
                              ? new Date(o.created_at).toLocaleString()
                              : '—'}
                          </td>

                          <td>
                            {o.status !== 'cancelled' ? (
                              <button
                                className="btn btn-small"
                                style={{
                                  background: '#b42318',
                                  color: 'white'
                                }}
                                disabled={busy}
                                onClick={() => cancelOrder(o.id)}
                              >
                                Admin Cancel
                              </button>
                            ) : (
                              <span className="status">Cancelled</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty">
                  <PackageCheck size={34} />
                  <h3>No orders found</h3>
                  <p>Platform orders will appear here when buyers place them.</p>
                </div>
              )}

              {/* Payment History */}
              <section className="panel" style={{ marginTop: '25px' }}>
                <div className="admin-heading">
                  <div>
                    <h3><Wallet size={21} /> Payment History</h3>
                    <p className="muted">
                      Recorded payments and Admin verification information.
                    </p>
                  </div>
                  <span className="status">
                    {adminPayments.length} Records
                  </span>
                </div>

                {adminPayments.length ? (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Payment ID</th>
                          <th>Order</th>
                          <th>Payment Type</th>
                          <th>Payer</th>
                          <th>Amount</th>
                          <th>Status</th>
                          <th>Verified By</th>
                          <th>Verified At</th>
                          <th>Created At</th>
                        </tr>
                      </thead>

                      <tbody>
                        {adminPayments.map(p => (
                          <tr key={p.id}>
                            <td>#{p.id}</td>
                            <td>#{p.order_id}</td>
                            <td>{String(p.payment_type || '').replaceAll('_', ' ')}</td>
                            <td>{p.payer_name || '—'}</td>
                            <td>{money(p.amount)}</td>
                            <td>
                              <span className="status">{p.status}</span>
                            </td>
                            <td>{p.verified_admin_name || '—'}</td>
                            <td>
                              {p.confirmed_at
                                ? new Date(p.confirmed_at).toLocaleString()
                                : '—'}
                            </td>
                            <td>
                              {p.created_at
                                ? new Date(p.created_at).toLocaleString()
                                : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="empty">
                    <Wallet size={30} />
                    <h3>No payment history yet</h3>
                    <p>Payment records will appear here.</p>
                  </div>
                )}
              </section>
            </section>
          ) : orders.length ? (
            <div className="panel table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Harvest</th>
                    <th>{user.role === 'farmer' ? 'Buyer' : 'Farmer'}</th>
                    <th>Quantity</th>
                    <th>Order Total</th>
                    <th>Status</th>

                    {user.role === 'farmer' && <th>Action</th>}
                    {user.role === 'farmer' && <th>Buyer Payment</th>}
                    {user.role === 'buyer' && <th>Buyer Maintenance Fee</th>}
                    {user.role === 'farmer' && <th>Farmer Maintenance Fee</th>}
                    {user.role === 'buyer' && <th>Payment Report</th>}
                    {user.role === 'buyer' && <th>Cancellation</th>}
                  </tr>
                </thead>

                <tbody>
                  {orders.map(o => (
                    <tr key={o.id}>
                      <td>{o.listing_title}</td>
                      <td>
                        {user.role === 'farmer'
                          ? o.buyer_name
                          : o.farmer_name}
                      </td>
                      <td>{o.quantity_kg} kg</td>
                      <td>{money(o.total_price)}</td>

                      <td>
                        <span className="status">{o.status}</span>
                        {o.status === 'cancelled' && o.cancellation_reason && (
                          <small>Reason: {o.cancellation_reason}</small>
                        )}
                      </td>

                      {user.role === 'farmer' && (
                        <td className="actions-cell">
                          {o.status === 'pending' && (
                            <>
                              <button
                                disabled={busy}
                                onClick={() => updateOrder(o.id, 'accepted')}
                              >
                                Accept
                              </button>
                              <button
                                disabled={busy}
                                onClick={() => updateOrder(o.id, 'rejected')}
                              >
                                Reject
                              </button>
                            </>
                          )}

                          {o.status === 'accepted' && (
                            <button
                              disabled={busy}
                              onClick={() => updateOrder(o.id, 'completed')}
                            >
                              Complete
                            </button>
                          )}
                        </td>
                      )}

                      {user.role === 'farmer' && (
                        <td>
                          {o.buyer_paid_farmer ? (
                            <>
                              <span className="status">Payment Received</span>
                              {o.farmer_received_at && (
                                <small>
                                  {new Date(o.farmer_received_at).toLocaleString()}
                                </small>
                              )}
                            </>
                          ) : o.buyer_payment_reported_at ? (
                            <>
                              <span className="status">Buyer Reported</span>
                              <button
                                className="btn btn-green btn-small"
                                disabled={busy}
                                onClick={() => confirmBuyerPayment(o.id)}
                              >
                                Confirm Payment Received
                              </button>
                            </>
                          ) : (
                            <span className="muted">
                              Waiting for Buyer Payment Report
                            </span>
                          )}
                        </td>
                      )}

                      {user.role === 'buyer' && (
                        <td>
                          <b>
                            {money(
                              o.buyer_maintenance_fee ||
                              Number(o.total_price) * 0.05
                            )}
                          </b>
                          <small className="status">
                            {o.buyer_maintenance_status || 'pending'}
                          </small>
                          {o.buyer_fee_paid_at && (
                            <small>
                              Paid: {new Date(o.buyer_fee_paid_at).toLocaleString()}
                            </small>
                          )}
                        </td>
                      )}

                      {user.role === 'farmer' && (
                        <td>
                          <b>
                            {money(
                              o.farmer_maintenance_fee ||
                              Number(o.total_price) * 0.05
                            )}
                          </b>
                          <small className="status">
                            {o.farmer_maintenance_status || 'pending'}
                          </small>
                          {o.farmer_fee_paid_at && (
                            <small>
                              Paid: {new Date(o.farmer_fee_paid_at).toLocaleString()}
                            </small>
                          )}

                          {o.buyer_paid_farmer && (
                            <button
                              className="btn btn-small"
                              style={{ marginTop: '8px' }}
                              onClick={() => messageFarmerAfterPayment({
                                ...o,
                                farmer_phone: o.farmer_phone || user.phone,
                                farmer_name: o.farmer_name || user.name
                              })}
                            >
                              <MessageCircle size={14} /> Fee Reminder
                            </button>
                          )}
                        </td>
                      )}

                      {user.role === 'buyer' && (
                        <td>
                          {o.buyer_paid_farmer ? (
                            <span className="status">Received by Farmer</span>
                          ) : o.buyer_payment_reported_at ? (
                            <>
                              <span className="status">Reported</span>
                              <small>
                                {new Date(o.buyer_payment_reported_at).toLocaleString()}
                              </small>
                              <small className="muted">
                                Waiting for Farmer confirmation
                              </small>
                            </>
                          ) : ['pending', 'accepted'].includes(o.status) ? (
                            <button
                              className="btn btn-green btn-small"
                              disabled={busy}
                              onClick={() => reportBuyerPayment(o.id)}
                            >
                              Report Payment
                            </button>
                          ) : (
                            <span className="muted">Unavailable</span>
                          )}
                        </td>
                      )}

                      {user.role === 'buyer' && (
                        <td>
                          {['pending', 'accepted'].includes(o.status) &&
                            !o.buyer_payment_reported_at &&
                            !o.buyer_paid_farmer &&
                            o.created_at &&
                            (Date.now() - new Date(o.created_at).getTime()) <= 7200000 ? (
                              <button
                                className="btn btn-small"
                                style={{
                                  background: '#b42318',
                                  color: 'white'
                                }}
                                disabled={busy}
                                onClick={() => cancelOrder(o.id)}
                              >
                                Cancel Order
                              </button>
                            ) : (
                              <span className="muted">
                                {o.status === 'cancelled'
                                  ? 'Cancelled'
                                  : o.buyer_payment_reported_at || o.buyer_paid_farmer
                                    ? 'Payment reported - Cannot cancel'
                                    : 'Cancellation unavailable'}
                              </span>
                            )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty">
              <PackageCheck size={34} />
              <h3>No orders yet</h3>
              <p>Your order activity will appear here.</p>
            </div>
          )}
        </main>
      )}

      {/* ACTIVITY LOGS */}
      {page === 'activity-logs' && (
        <main className="section page-section">
          <div className="eyebrow">PLATFORM SECURITY & AUDIT</div>

          <h2>Activity Logs</h2>

          {!user ? (
            <LoginPrompt open={() => setShowAuth(true)} />
          ) : user.role !== 'admin' ? (
            <div className="empty">
              <ShieldCheck size={34} />
              <h3>Access Restricted</h3>
              <p>Only administrators can view Activity Logs.</p>
            </div>
          ) : (
            <section className="panel">
              <div className="admin-heading">
                <div>
                  <h3>
                    <Activity size={21} /> Platform Activity History
                  </h3>
                  <p className="muted">
                    Monitor important actions performed on HarvestLink.
                  </p>
                </div>

                <button
                  className="btn btn-outline"
                  onClick={loadAdminActivityLogs}
                  disabled={adminActivityLoading}
                >
                  <RefreshCw size={16} /> Refresh
                </button>
              </div>

              <div className="admin-heading">
                <span className="status">
                  {adminActivityLogs.length} Records
                </span>
              </div>

              {adminActivityLoading ? (
                <div className="empty">Loading activity logs...</div>
              ) : adminActivityLogs.length ? (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Date & Time</th>
                        <th>User</th>
                        <th>Role</th>
                        <th>Action</th>
                        <th>Description</th>
                        <th>Order ID</th>
                        <th>Listing ID</th>
                      </tr>
                    </thead>

                    <tbody>
                      {adminActivityLogs.map(log => (
                        <tr key={log.id}>
                          <td>
                            {log.created_at
                              ? new Date(log.created_at).toLocaleString()
                              : '—'}
                          </td>
                          <td>{log.actor_name || 'Unknown'}</td>
                          <td>
                            <span className="status">
                              {log.actor_role || '—'}
                            </span>
                          </td>
                          <td>
                            <span className="status">
                              {log.action || '—'}
                            </span>
                          </td>
                          <td>{log.description || '—'}</td>
                          <td>{log.order_id ? `#${log.order_id}` : '—'}</td>
                          <td>{log.listing_id ? `#${log.listing_id}` : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty">
                  <Activity size={34} />
                  <h3>No Activity Logs Found</h3>
                  <p>
                    Platform activities will appear here when users perform
                    supported actions.
                  </p>
                </div>
              )}
            </section>
          )}
        </main>
      )}

      {/* PRICE GUIDE */}
      {page === 'price' && (
        <main className="section page-section">
          <div className="eyebrow">HARVESTLINK PRICE GUIDE</div>
          <h2>Make informed pricing decisions</h2>
          <p className="muted">
            Get an indicative estimate to help start a pricing conversation.
          </p>

          <div className="price-tool panel">
            <div className="tool-icon"><BrainCircuit size={28} /></div>
            <h3>Harvest price guide</h3>
            <p>
              This first version uses a transparent calculation.
              It is not trained AI or live market data.
            </p>

            <form onSubmit={priceCheck} className="form-grid">
              <Field
                label="Crop"
                value={price.crop}
                set={v => setPrice({ ...price, crop: v })}
                placeholder="e.g. Pumpkin"
                required
              />

              <Field
                label="Quantity (kg)"
                type="number"
                value={price.quantity_kg}
                set={v => setPrice({ ...price, quantity_kg: v })}
                required
              />

              <Field
                label="Your expected base price (LKR/kg)"
                type="number"
                value={price.base_price_lkr}
                set={v => setPrice({ ...price, base_price_lkr: v })}
                required
              />

              <button className="btn btn-green full-field">
                Estimate price
              </button>
            </form>

            {suggestion && (
              <div className="suggestion">
                <span>Indicative price per kg</span>
                <b>{money(suggestion.suggested_price_per_kg)}</b>
                <p>
                  Possible range: {money(suggestion.low_estimate)} – {money(suggestion.high_estimate)}
                </p>
                <small>{suggestion.explanation}</small>
              </div>
            )}
          </div>
        </main>
      )}

      <footer>
        <div className="footer-brand"><Sprout /> HARVESTLINK</div>
        <p>Connecting harvests to opportunity.</p>
        <small>© {new Date().getFullYear()} HarvestLink · MVP</small>
      </footer>

      {/* LOGIN / REGISTER */}
      {showAuth && (
        <div
          className="modal-backdrop"
          onMouseDown={e =>
            e.target === e.currentTarget && setShowAuth(false)
          }
        >
          <div className="modal">
            <button
              className="modal-close"
              onClick={() => setShowAuth(false)}
            >
              <X />
            </button>

            <div className="eyebrow">
              {authMode === 'login' ? 'WELCOME BACK' : 'JOIN HARVESTLINK'}
            </div>

            <h2>
              {authMode === 'login' ? 'Sign in' : 'Create your account'}
            </h2>

            <form onSubmit={submitAuth} className="form-grid">
              {authMode === 'register' && (
                <>
                  <Field
                    label="Full name"
                    value={auth.name}
                    set={v => setAuth({ ...auth, name: v })}
                    required
                  />

                  <Field
                    label="Phone"
                    value={auth.phone}
                    set={v => setAuth({ ...auth, phone: v })}
                  />

                  <Field
                    label="Location"
                    value={auth.location}
                    set={v => setAuth({ ...auth, location: v })}
                  />

                  <label className="field">
                    I am a
                    <select
                      value={auth.role}
                      onChange={e =>
                        setAuth({ ...auth, role: e.target.value })
                      }
                    >
                      <option value="farmer">Farmer</option>
                      <option value="buyer">Buyer</option>
                    </select>
                  </label>
                </>
              )}

              <Field
                label="Email"
                type="email"
                value={auth.email}
                set={v => setAuth({ ...auth, email: v })}
                required
              />

              <Field
                label="Password"
                type="password"
                value={auth.password}
                set={v => setAuth({ ...auth, password: v })}
                required
              />

              <button
                className="btn btn-green full-field"
                disabled={busy}
              >
                {busy
                  ? 'Please wait…'
                  : authMode === 'login'
                    ? 'Sign in'
                    : 'Create account'}
              </button>
            </form>

            <p className="switch-auth">
              {authMode === 'login'
                ? "Don't have an account?"
                : 'Already registered?'}{' '}
              <button
                onClick={() =>
                  setAuthMode(authMode === 'login' ? 'register' : 'login')
                }
              >
                {authMode === 'login' ? 'Register' : 'Sign in'}
              </button>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({
  label,
  value,
  set,
  type = 'text',
  placeholder = '',
  required = false
}) {
  return (
    <label className="field">
      {label}
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        required={required}
        min={type === 'number' ? '0.01' : undefined}
        step={type === 'number' ? 'any' : undefined}
        onChange={e => set(e.target.value)}
      />
    </label>
  );
}

function LoginPrompt({ open }) {
  return (
    <div className="empty">
      <LogIn size={34} />
      <h3>Sign in to continue</h3>
      <p>Create an account to use your HarvestLink dashboard.</p>
      <button className="btn btn-green" onClick={open}>
        Sign in / Register
      </button>
    </div>
  );
}

function cropEmoji(crop = '') {
  const s = crop.toLowerCase();

  if (s.includes('rice')) return '🌾';
  if (s.includes('tomato')) return '🍅';
  if (s.includes('banana')) return '🍌';
  if (s.includes('mango')) return '🥭';
  if (s.includes('potato')) return '🥔';
  if (s.includes('carrot')) return '🥕';
  if (s.includes('coconut')) return '🥥';

  return '🥬';
}

export default App;


import React, { useEffect, useMemo, useState } from 'react';
import {
  Sprout, ShoppingBasket, Leaf, LogIn, LogOut, Plus, Search,
  MapPin, PackageCheck, Tractor, ArrowRight, Menu, X, BrainCircuit,
  ShieldCheck, ChevronRight
} from 'lucide-react';
import { api, setSession, clearSession, getUser } from './api';

const money = n => `Rs. ${Number(n || 0).toLocaleString('en-LK', { maximumFractionDigits: 2 })}`;

const styles = `
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Manrope:wght@400;500;600;700;800&display=swap');
:root{--green:#143d2a;--green2:#1e593b;--lime:#c5f36a;--cream:#f7f8f2;--text:#17271e;--muted:#748078;--border:#e7ece5}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--cream);color:var(--text);font-family:'DM Sans',sans-serif}
button,input,select,textarea{font:inherit}
button{cursor:pointer}
.app{min-height:100vh;overflow:hidden}
.topbar{height:78px;padding:0 6%;display:flex;align-items:center;justify-content:space-between;gap:25px;background:#fff;border-bottom:1px solid var(--border);position:sticky;top:0;z-index:20}
.brand{display:flex;align-items:center;gap:10px;text-decoration:none;color:var(--green);font-family:Manrope,sans-serif;font-size:23px;font-weight:800;letter-spacing:-1px}
.brandmark{width:42px;height:42px;border-radius:14px;background:var(--green);color:var(--lime);display:grid;place-items:center}
.brandlight{color:#79a844}
.brand small{display:block;font-size:8px;letter-spacing:2px;color:#87928a;margin-top:-2px}
.nav{display:flex;align-items:center;gap:7px}
.navlink{background:transparent;border:0;color:#647168;padding:11px 15px;border-radius:10px;font-weight:600;font-size:13px;transition:.2s}
.navlink:hover,.navlink.active{color:var(--green);background:#edf4e9}
.head-actions{display:flex;align-items:center;gap:12px}
.user-chip{background:#f0f5ed;border-radius:30px;padding:10px 14px;color:var(--green);font-size:12px;font-weight:700}
.btn{border:0;border-radius:10px;padding:12px 19px;display:inline-flex;align-items:center;justify-content:center;gap:9px;font-weight:700;font-size:13px;transition:transform .2s,background .2s,box-shadow .2s}
.btn:hover{transform:translateY(-2px);box-shadow:0 8px 20px #102e1c1c}
.btn-dark{background:var(--green);color:white}
.btn-dark:hover{background:#245b3c}
.btn-green{background:#245c3d;color:white}
.btn-lime{background:var(--lime);color:#173323}
.btn-outline{background:transparent;border:1px solid #ffffff88;color:white}
.btn-small{padding:10px 16px}
.full{width:100%}
.iconbtn{width:39px;height:39px;display:grid;place-items:center;border:1px solid var(--border);border-radius:10px;background:white;color:var(--green)}
.mobile-toggle{display:none}
.toast{position:fixed;top:90px;right:22px;z-index:50;background:var(--green);color:white;padding:15px 20px;border-radius:12px;box-shadow:0 10px 35px #0003;max-width:340px;font-size:13px;animation:slideIn .3s ease}
@keyframes slideIn{from{opacity:0;transform:translateX(25px)}to{opacity:1;transform:translateX(0)}}
@keyframes fadeUp{from{opacity:0;transform:translateY(25px)}to{opacity:1;transform:translateY(0)}}
@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
.hero{min-height:570px;background:var(--green);position:relative;display:grid;grid-template-columns:1fr 1fr;align-items:center;padding:70px 8%;gap:45px;color:white;isolation:isolate}
.hero:before{content:'';position:absolute;inset:0;z-index:-2;background:linear-gradient(90deg,#102e20 0%,#143d2a 42%,#143d2a88 100%)}
.hero-copy{max-width:590px;animation:fadeUp .7s ease both}
.eyebrow{display:flex;align-items:center;gap:8px;color:#6f9d4d;font-size:11px;font-weight:800;letter-spacing:2px;text-transform:uppercase}
.hero .eyebrow{color:var(--lime)}
.hero h1{font-family:Manrope,sans-serif;font-size:clamp(42px,5.3vw,69px);line-height:1.08;letter-spacing:-3px;margin:23px 0 20px;font-weight:800}
.hero h1 em{color:var(--lime);font-style:normal}
.hero-copy>p{color:#d1ddd3;font-size:15px;line-height:1.9;max-width:470px}
.hero-actions{display:flex;gap:12px;margin-top:30px;flex-wrap:wrap}
.hero-actions .btn{padding:15px 21px}
.hero-stats{display:flex;gap:35px;margin-top:48px;border-top:1px solid #ffffff25;padding-top:22px}
.hero-stats div{display:flex;flex-direction:column;gap:5px}
.hero-stats b{font-size:20px;color:var(--lime)}
.hero-stats span{font-size:11px;color:#c5d1c8}
.hero-art{min-height:390px;position:relative;border-radius:26px;overflow:hidden;background:#668b53;box-shadow:0 25px 70px #071d12a6;animation:fadeUp .9s ease both}
.hero-photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;filter:saturate(.9)}
.hero-art:after{content:'';position:absolute;inset:0;background:linear-gradient(0deg,#102e20bb,transparent 65%);pointer-events:none}
.photo-label{position:absolute;bottom:25px;left:25px;z-index:2;color:white}
.photo-label b{display:block;font-size:22px;font-family:Manrope,sans-serif}
.photo-label span{font-size:12px;color:#e1ebdf}
.floating-card{position:absolute;z-index:3;top:25px;right:22px;background:white;color:var(--green);padding:13px 16px;border-radius:14px;display:flex;align-items:center;gap:10px;box-shadow:0 10px 30px #0003;animation:float 4s ease-in-out infinite}
.floating-card-icon{width:36px;height:36px;display:grid;place-items:center;background:#edf6e6;color:#477b38;border-radius:10px}
.floating-card b{display:block;font-size:12px}
.floating-card small{color:#819087;font-size:10px}
.trust-strip{background:white;display:flex;justify-content:center;gap:clamp(20px,6vw,85px);padding:22px 5%;border-bottom:1px solid var(--border);flex-wrap:wrap}
.trust-strip span{display:flex;align-items:center;gap:10px;color:#526259;font-size:12px;font-weight:700}
.trust-strip svg{width:19px;color:#6b9948}
.section{max-width:1240px;padding:80px 30px;margin:auto}
.section-head{display:flex;justify-content:space-between;align-items:end;gap:25px;margin-bottom:32px}
.section h2,.page-section h2{font-family:Manrope,sans-serif;font-size:clamp(29px,4vw,40px);letter-spacing:-1.5px;margin:9px 0;color:var(--green)}
.section-head p,.muted{color:var(--muted);font-size:13px;line-height:1.7}
.searchbox{display:flex;align-items:center;gap:10px;background:white;border:1px solid var(--border);border-radius:12px;padding:6px 7px 6px 14px;min-width:min(390px,100%)}
.searchbox svg{color:#819087;flex-shrink:0}
.searchbox input{border:0;outline:0;min-width:0;flex:1;padding:8px 0;font-size:12px}
.searchbox button{border:0;background:var(--green);color:white;padding:10px 14px;border-radius:8px;font-size:11px;font-weight:700}
.listing-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:22px}
.listing-card{background:white;border:1px solid var(--border);border-radius:17px;overflow:hidden;transition:.25s;animation:fadeUp .5s ease both}
.listing-card:hover{transform:translateY(-6px);box-shadow:0 18px 40px #1c3d2512;border-color:#c8d9c0}
.crop-visual{height:170px;background:linear-gradient(135deg,#e9f1df,#d4e6c8);display:grid;place-items:center;position:relative;overflow:hidden}
.crop-visual:before,.crop-visual:after{content:'';position:absolute;width:190px;height:190px;border-radius:50%;border:1px solid #ffffff90}
.crop-visual:after{width:130px;height:130px}
.crop-visual span{font-size:65px;z-index:1;transition:transform .3s}
.listing-card:hover .crop-visual span{transform:scale(1.15) rotate(-5deg)}
.crop-visual small{position:absolute;top:14px;left:15px;background:#ffffffcc;color:#557446;border-radius:20px;padding:6px 9px;font-size:8px;font-weight:800;letter-spacing:1px}
.listing-body{padding:20px}
.card-kicker{font-size:10px;text-transform:uppercase;letter-spacing:1.5px;color:#72954e;font-weight:800}
.listing-body h3{color:var(--green);font-size:17px;margin:8px 0}
.location{display:flex;align-items:center;gap:5px;color:#8a958e;font-size:11px}
.price-row{display:flex;justify-content:space-between;align-items:end;border-top:1px solid var(--border);margin-top:17px;padding-top:15px;gap:10px}
.price-row b{display:block;color:var(--green);font-size:18px}
.price-row small{color:#8a958e;font-size:10px}
.price-row>span{color:#718078;font-size:10px}
.buy-row{display:flex;gap:8px;margin-top:16px}
.buy-row input{width:75px;border:1px solid var(--border);border-radius:8px;padding:9px}
.buy-row .btn{flex:1;padding:10px}
.seller-note{background:#f3f7f0;padding:10px;margin-top:15px;border-radius:8px;font-size:11px;color:#59734c}
.empty{background:white;border:1px dashed #cdd9ca;border-radius:16px;padding:45px 20px;text-align:center;color:#7b8b7f}
.empty svg{color:#7ca05c}
.empty h3{color:var(--green);margin-bottom:5px}
.empty p{font-size:12px}
.page-section{min-height:65vh}
.dashboard-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin:28px 0}
.metric{background:white;border:1px solid var(--border);border-radius:15px;padding:22px;display:flex;flex-direction:column;gap:9px}
.metric span{color:#7d8980;font-size:11px}
.metric b{color:var(--green);font-size:26px;text-transform:capitalize}
.metric small{color:#849087;font-size:11px}
.two-col{display:grid;grid-template-columns:1.1fr .9fr;gap:20px}
.panel{background:white;border:1px solid var(--border);border-radius:16px;padding:25px}
.panel h3{color:var(--green);margin:0 0 20px;display:flex;align-items:center;gap:9px;font-size:17px}
.panel h3 svg{color:#719b4e}
.form-grid{display:grid;grid-template-columns:1fr 1fr;gap:15px}
.field{display:flex;flex-direction:column;gap:7px;color:#536258;font-size:11px;font-weight:700}
.field input,.field select,.field textarea{width:100%;border:1px solid #e2e9df;background:#fbfcfa;border-radius:9px;padding:12px;outline:0;color:var(--text);font-size:12px;transition:.2s}
.field input:focus,.field select:focus,.field textarea:focus{border-color:#82a969;box-shadow:0 0 0 3px #82a96920}
.field textarea{min-height:85px;resize:vertical}
.full-field{grid-column:1/-1}
.simple-row{display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:1px solid var(--border);padding:14px 0;font-size:12px}
.simple-row b{display:block;color:var(--green)}
.simple-row small{display:block;color:#87938b;margin-top:4px}
.simple-row>span{font-weight:700;white-space:nowrap;color:var(--green)}
.table-wrap{overflow-x:auto}
table{border-collapse:collapse;width:100%;min-width:650px;text-align:left}
th{background:#f2f6ef;color:#61715f;font-size:10px;text-transform:uppercase;letter-spacing:.8px;padding:14px}
td{padding:15px 14px;border-bottom:1px solid var(--border);font-size:12px}
.status{display:inline-block;background:#edf5e9;color:#46713c;padding:6px 9px;border-radius:20px;font-size:10px;text-transform:capitalize;font-weight:700}
.actions-cell button{border:0;background:#edf5e9;color:var(--green);border-radius:7px;padding:7px 9px;margin:2px;font-size:10px;font-weight:700}
.price-tool{max-width:650px;margin:30px auto}
.tool-icon{width:55px;height:55px;display:grid;place-items:center;border-radius:15px;background:#edf5e7;color:#5e8b42;margin-bottom:15px}
.price-tool>p{color:#7d8980;font-size:12px;line-height:1.7;margin-bottom:25px}
.suggestion{margin-top:25px;padding:20px;background:#f0f7e9;border-radius:12px}
.suggestion span{display:block;font-size:11px;color:#71826c}
.suggestion b{display:block;font-size:28px;color:var(--green);margin:8px 0}
.suggestion p,.suggestion small{font-size:11px;color:#687a66}
footer{background:#102e20;color:white;padding:38px 7%;text-align:center}
.footer-brand{display:flex;align-items:center;justify-content:center;gap:9px;color:var(--lime);font-family:Manrope;font-weight:800;letter-spacing:2px}
footer p{color:#bdcbbf;font-size:12px}
footer small{color:#819487;font-size:10px}
.modal-backdrop{position:fixed;inset:0;z-index:60;background:#081b11b8;display:grid;place-items:center;padding:18px;backdrop-filter:blur(5px)}
.modal{background:white;border-radius:19px;padding:32px;width:min(100%,480px);max-height:90vh;overflow-y:auto;position:relative;box-shadow:0 25px 90px #0004;animation:fadeUp .3s ease}
.modal h2{color:var(--green);font-family:Manrope;font-size:29px;margin:9px 0 23px;letter-spacing:-1px}
.modal-close{position:absolute;right:17px;top:17px;border:0;background:#f0f4ed;color:var(--green);border-radius:9px;width:35px;height:35px;display:grid;place-items:center}
.switch-auth{text-align:center;font-size:12px;color:#7b8980;margin:20px 0 0}
.switch-auth button{border:0;background:transparent;color:#477c3d;font-weight:800}
@media(max-width:900px){.topbar{padding:0 4%}.hero{padding:55px 5%;gap:25px}.hero h1{font-size:49px}.listing-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:680px){.topbar{height:68px}.brand{font-size:20px}.mobile-toggle{display:grid}.nav{display:none;position:absolute;top:68px;left:0;right:0;padding:13px 5%;background:white;border-bottom:1px solid var(--border);flex-direction:column;align-items:stretch;box-shadow:0 15px 20px #0000000b}.nav.open{display:flex}.navlink{text-align:left}.user-chip{display:none}.hero{grid-template-columns:1fr;padding:55px 6% 35px;gap:30px}.hero h1{font-size:clamp(42px,12vw,58px);letter-spacing:-2px}.hero-art{min-height:290px}.hero-stats{gap:20px;margin-top:32px}.hero-stats span{font-size:9px}.trust-strip{justify-content:flex-start;padding:18px 6%;gap:15px 25px}.trust-strip span{font-size:10px}.section{padding:55px 5%}.section-head{align-items:stretch;flex-direction:column}.searchbox{min-width:0;width:100%}.listing-grid{grid-template-columns:1fr}.crop-visual{height:190px}.dashboard-cards{grid-template-columns:1fr}.two-col{grid-template-columns:1fr}.form-grid{grid-template-columns:1fr}.full-field{grid-column:auto}.panel{padding:19px}.modal{padding:25px 20px}}
`;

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
    name: '', email: '', password: '', phone: '', location: '', role: 'farmer'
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

  const flash = m => {
    setNotice(m);
    setTimeout(() => setNotice(''), 4500);
  };

  async function loadMarket() {
    try {
      const d = await api(`/listings?q=${encodeURIComponent(q)}`);
      setListings(d.listings);
    } catch (e) {
      flash(e.message);
    }
  }

  async function loadPrivate() {
    if (!user) return;
    try {
      const [l, o] = await Promise.all([
        user.role === 'farmer' ? api('/listings/mine') : Promise.resolve({ listings: [] }),
        api('/orders/mine')
      ]);
      if (user.role === 'farmer') setListings(l.listings);
      setOrders(o.orders);
    } catch (e) {
      flash(e.message);
    }
  }

  useEffect(() => { loadMarket(); }, []);
  useEffect(() => { if (user) loadPrivate(); }, [user]);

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

  async function placeOrder(l) {
    const qty = Number(orderQty[l.id] || 1);
    setBusy(true);
    try {
      const d = await api('/orders', {
        method: 'POST',
        body: JSON.stringify({ listing_id: l.id, quantity_kg: qty })
      });
      flash(`${d.message} Total: ${money(d.total_price)}`);
      await loadMarket();
      await loadPrivate();
    } catch (e) {
      flash(e.message);
    } finally {
      setBusy(false);
    }
  }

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

  function logout() {
    clearSession();
    setUser(null);
    setPage('market');
    flash('You have logged out.');
  }

  const filtered = useMemo(
    () => listings.filter(x =>
      `${x.title} ${x.crop} ${x.location}`.toLowerCase().includes(q.toLowerCase())
    ),
    [listings, q]
  );

  const nav = [
    ['market', 'Marketplace'],
    ['dashboard', 'Dashboard'],
    ['orders', 'Orders'],
    ['price', 'Price Guide']
  ];

  return (
    <div className="app">
      <style>{styles}</style>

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
                if (id === 'dashboard' || id === 'orders') loadPrivate();
              }}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="head-actions">
          {user ? (
            <>
              <span className="user-chip">{user.name} · {user.role}</span>
              <button className="iconbtn" onClick={logout} title="Log out">
                <LogOut size={18} />
              </button>
            </>
          ) : (
            <button className="btn btn-dark btn-small" onClick={() => setShowAuth(true)}>
              <LogIn size={16} /> Sign in
            </button>
          )}
          <button className="iconbtn mobile-toggle" onClick={() => setMobileMenu(!mobileMenu)}>
            {mobileMenu ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      {notice && <div className="toast">{notice}</div>}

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
                  onClick={() => user?.role === 'farmer' ? setPage('dashboard') : setShowAuth(true)}
                >
                  Start selling <ArrowRight size={17} />
                </button>
                <button
                  className="btn btn-outline"
                  onClick={() => document.getElementById('market')?.scrollIntoView({ behavior: 'smooth' })}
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
              <img
                className="hero-photo"
                src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=85"
                alt="Green agricultural fields"
              />
              <div className="floating-card">
                <span className="floating-card-icon"><Sprout size={21} /></span>
                <div>
                  <b>Fresh from the farm</b>
                  <small>Connecting local harvests</small>
                </div>
              </div>
              <div className="photo-label">
                <b>From farm to market.</b>
                <span>Better connections. Better opportunities.</span>
              </div>
            </div>
          </section>

          <section className="trust-strip">
            <span><Tractor /> Built for farming communities</span>
            <span><ShoppingBasket /> Simple buying & selling</span>
            <span><PackageCheck /> Clear order tracking</span>
            <span><ShieldCheck /> Direct connections</span>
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
                    <p className="location"><MapPin size={14} /> {l.location}</p>
                    <div className="price-row">
                      <div>
                        <b>{money(l.price_per_kg)}</b>
                        <small>per kg</small>
                      </div>
                      <span>{Number(l.quantity_kg).toLocaleString()} kg available</span>
                    </div>
                    {user?.role === 'buyer' ? (
                      <div className="buy-row">
                        <input
                          type="number"
                          min="1"
                          max={l.quantity_kg}
                          value={orderQty[l.id] || 1}
                          onChange={e => setOrderQty({ ...orderQty, [l.id]: e.target.value })}
                        />
                        <button className="btn btn-dark" disabled={busy} onClick={() => placeOrder(l)}>
                          Order <ChevronRight size={15} />
                        </button>
                      </div>
                    ) : !user ? (
                      <button className="btn btn-dark full" onClick={() => setShowAuth(true)}>
                        Sign in to order
                      </button>
                    ) : (
                      <div className="seller-note">Listed by {l.farmer_name}</div>
                    )}
                  </div>
                </article>
              ))}
            </div>

            {!filtered.length && (
              <div className="empty">
                <ShoppingBasket size={34} />
                <h3>No harvests found yet</h3>
                <p>Try another search, or sign in as a farmer to publish the first listing.</p>
              </div>
            )}
          </main>
        </>
      )}

      {page === 'dashboard' && (
        <main className="section page-section">
          <div className="eyebrow">YOUR WORKSPACE</div>
          <h2>Dashboard</h2>
          {!user ? (
            <LoginPrompt open={() => setShowAuth(true)} />
          ) : (
            <>
              <p className="muted">Welcome back, {user.name}. Manage your HarvestLink activity.</p>
              <div className="dashboard-cards">
                <div className="metric">
                  <span>Account type</span><b>{user.role}</b>
                  <small>{user.location || 'Location not added'}</small>
                </div>
                <div className="metric">
                  <span>My listings</span>
                  <b>{user.role === 'farmer' ? listings.length : '—'}</b>
                  <small>Available harvests</small>
                </div>
                <div className="metric">
                  <span>My orders</span><b>{orders.length}</b>
                  <small>Order activity</small>
                </div>
              </div>

              {user.role === 'farmer' ? (
                <div className="two-col">
                  <section className="panel">
                    <h3><Plus /> Publish a harvest</h3>
                    <form className="form-grid" onSubmit={createListing}>
                      <Field label="Listing title" value={form.title}
                        set={v => setForm({ ...form, title: v })}
                        placeholder="e.g. Fresh Nuwara Eliya carrots" required />
                      <Field label="Crop" value={form.crop}
                        set={v => setForm({ ...form, crop: v })}
                        placeholder="e.g. Carrot" required />
                      <Field label="Quantity (kg)" type="number" value={form.quantity_kg}
                        set={v => setForm({ ...form, quantity_kg: v })} required />
                      <Field label="Price per kg (LKR)" type="number" value={form.price_per_kg}
                        set={v => setForm({ ...form, price_per_kg: v })} required />
                      <Field label="Location" value={form.location}
                        set={v => setForm({ ...form, location: v })}
                        placeholder="Town / District" required />
                      <Field label="Image URL (optional)" value={form.image_url}
                        set={v => setForm({ ...form, image_url: v })}
                        placeholder="https://..." />
                      <label className="field full-field">
                        Description
                        <textarea value={form.description}
                          onChange={e => setForm({ ...form, description: e.target.value })} />
                      </label>
                      <button className="btn btn-green full-field" disabled={busy}>
                        {busy ? 'Please wait…' : 'Publish listing'}
                      </button>
                    </form>
                  </section>
                  <section className="panel">
                    <h3><PackageCheck /> Your harvest listings</h3>
                    {listings.map(l => (
                      <div className="simple-row" key={l.id}>
                        <div><b>{l.title}</b><small>{l.crop} · {l.quantity_kg} kg</small></div>
                        <span>{money(l.price_per_kg)}/kg</span>
                      </div>
                    ))}
                    {!listings.length && <p className="muted">Your listings will appear here.</p>}
                  </section>
                </div>
              ) : (
                <section className="panel">
                  <h3><ShoppingBasket /> Buyer account</h3>
                  <p>Browse the marketplace and place orders directly with farmers.</p>
                  <button className="btn btn-green" onClick={() => setPage('market')}>Browse harvests</button>
                </section>
              )}
            </>
          )}
        </main>
      )}

      {page === 'orders' && (
        <main className="section page-section">
          <div className="eyebrow">ORDER MANAGEMENT</div>
          <h2>Your orders</h2>
          {!user ? (
            <LoginPrompt open={() => setShowAuth(true)} />
          ) : orders.length ? (
            <div className="panel table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Harvest</th>
                    <th>{user.role === 'farmer' ? 'Buyer' : 'Farmer'}</th>
                    <th>Quantity</th><th>Total</th><th>Status</th>
                    {user.role === 'farmer' && <th>Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {orders.map(o => (
                    <tr key={o.id}>
                      <td>{o.listing_title}</td>
                      <td>{user.role === 'farmer' ? o.buyer_name : o.farmer_name}</td>
                      <td>{o.quantity_kg} kg</td>
                      <td>{money(o.total_price)}</td>
                      <td><span className="status">{o.status}</span></td>
                      {user.role === 'farmer' && (
                        <td className="actions-cell">
                          {o.status === 'pending' && <>
                            <button onClick={() => updateOrder(o.id, 'accepted')}>Accept</button>
                            <button onClick={() => updateOrder(o.id, 'rejected')}>Reject</button>
                          </>}
                          {o.status === 'accepted' &&
                            <button onClick={() => updateOrder(o.id, 'completed')}>Complete</button>}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty">
              <PackageCheck size={34} /><h3>No orders yet</h3>
              <p>Your order activity will appear here.</p>
            </div>
          )}
        </main>
      )}

      {page === 'price' && (
        <main className="section page-section">
          <div className="eyebrow">HARVESTLINK PRICE GUIDE</div>
          <h2>Make informed pricing decisions</h2>
          <p className="muted">Get an indicative estimate to help start a pricing conversation.</p>
          <div className="price-tool panel">
            <div className="tool-icon"><BrainCircuit size={28} /></div>
            <h3>Harvest price guide</h3>
            <p>This first version uses a transparent calculation. It is not trained AI or live market data.</p>
            <form onSubmit={priceCheck} className="form-grid">
              <Field label="Crop" value={price.crop}
                set={v => setPrice({ ...price, crop: v })}
                placeholder="e.g. Pumpkin" required />
              <Field label="Quantity (kg)" type="number" value={price.quantity_kg}
                set={v => setPrice({ ...price, quantity_kg: v })} required />
              <Field label="Your expected base price (LKR/kg)" type="number"
                value={price.base_price_lkr}
                set={v => setPrice({ ...price, base_price_lkr: v })} required />
              <button className="btn btn-green full-field">Estimate price</button>
            </form>
            {suggestion && (
              <div className="suggestion">
                <span>Indicative price per kg</span>
                <b>{money(suggestion.suggested_price_per_kg)}</b>
                <p>Possible range: {money(suggestion.low_estimate)} – {money(suggestion.high_estimate)}</p>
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

      {showAuth && (
        <div className="modal-backdrop"
          onMouseDown={e => e.target === e.currentTarget && setShowAuth(false)}>
          <div className="modal">
            <button className="modal-close" onClick={() => setShowAuth(false)}><X /></button>
            <div className="eyebrow">{authMode === 'login' ? 'WELCOME BACK' : 'JOIN HARVESTLINK'}</div>
            <h2>{authMode === 'login' ? 'Sign in' : 'Create your account'}</h2>
            <form onSubmit={submitAuth} className="form-grid">
              {authMode === 'register' && <>
                <Field label="Full name" value={auth.name}
                  set={v => setAuth({ ...auth, name: v })} required />
                <Field label="Phone" value={auth.phone}
                  set={v => setAuth({ ...auth, phone: v })} />
                <Field label="Location" value={auth.location}
                  set={v => setAuth({ ...auth, location: v })} />
                <label className="field">
                  I am a
                  <select value={auth.role}
                    onChange={e => setAuth({ ...auth, role: e.target.value })}>
                    <option value="farmer">Farmer</option>
                    <option value="buyer">Buyer</option>
                  </select>
                </label>
              </>}
              <Field label="Email" type="email" value={auth.email}
                set={v => setAuth({ ...auth, email: v })} required />
              <Field label="Password" type="password" value={auth.password}
                set={v => setAuth({ ...auth, password: v })} required />
              <button className="btn btn-green full-field" disabled={busy}>
                {busy ? 'Please wait…' : authMode === 'login' ? 'Sign in' : 'Create account'}
              </button>
            </form>
            <p className="switch-auth">
              {authMode === 'login' ? "Don't have an account?" : 'Already registered?'}{' '}
              <button onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}>
                {authMode === 'login' ? 'Register' : 'Sign in'}
              </button>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, value, set, type = 'text', placeholder = '', required = false }) {
  return (
    <label className="field">
      {label}
      <input type={type} value={value} placeholder={placeholder}
        required={required} min={type === 'number' ? '0.01' : undefined}
        step={type === 'number' ? 'any' : undefined}
        onChange={e => set(e.target.value)} />
    </label>
  );
}

function LoginPrompt({ open }) {
  return (
    <div className="empty">
      <LogIn size={34} />
      <h3>Sign in to continue</h3>
      <p>Create an account to use your HarvestLink dashboard.</p>
      <button className="btn btn-green" onClick={open}>Sign in / Register</button>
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

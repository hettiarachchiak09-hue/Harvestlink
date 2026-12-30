
import React, { useEffect, useMemo, useState } from 'react';
import {
  Sprout, ShoppingBasket, Leaf, LogIn, LogOut, Plus, Search,
  MapPin, PackageCheck, Tractor, ArrowRight, Menu, X, BrainCircuit,
  Users, Trash2, RefreshCw, ShieldCheck, UserRound, Store,
  ClipboardList, Activity, Phone, MessageCircle, Wallet, Clock,
  CheckCircle, TrendingUp, ChevronRight, BarChart3, MapPinned
} from 'lucide-react';
import { api, setSession, clearSession, getUser } from './api';

const money = n => `Rs. ${Number(n || 0).toLocaleString('en-LK', {
  maximumFractionDigits: 2
})}`;

const styles = `
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Manrope:wght@400;500;600;700;800&display=swap');

:root {
  --green:#123d2b;
  --green2:#1d6040;
  --green3:#28794d;
  --lime:#c8f169;
  --cream:#f7f8f2;
  --white:#fff;
  --text:#17251c;
  --muted:#78847b;
  --border:#e6ebe4;
  --red:#b42318;
  --shadow:0 15px 45px rgba(21,55,35,.08);
}

*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--cream);color:var(--text);font-family:'DM Sans',sans-serif}
button,input,select,textarea{font:inherit}
button{cursor:pointer}
.app{min-height:100vh;overflow:hidden}

.topbar{
 height:82px;background:#fff;display:flex;align-items:center;
 justify-content:space-between;padding:0 6%;position:sticky;
 top:0;z-index:50;border-bottom:1px solid var(--border)
}
.brand{
 display:flex;align-items:center;gap:12px;text-decoration:none;
 color:var(--green);font-family:Manrope,sans-serif;font-size:23px;
 font-weight:800;letter-spacing:-1px
}
.brandmark{
 width:43px;height:43px;background:var(--green);color:var(--lime);
 border-radius:14px;display:grid;place-items:center
}
.brandlight{color:#78a747}
.brand small{
 display:block;font-family:'DM Sans';font-size:9px;
 letter-spacing:2px;color:#89958b;margin-top:1px
}
.nav{display:flex;align-items:center;gap:7px}
.navlink{
 border:0;background:transparent;padding:11px 14px;border-radius:30px;
 color:#69766d;font-size:13px;font-weight:700;transition:.2s
}
.navlink:hover,.navlink.active{background:#edf5e8;color:var(--green)}
.head-actions{display:flex;align-items:center;gap:12px}
.user-chip{
 font-size:12px;font-weight:700;color:var(--green);
 background:#edf5e8;padding:10px 14px;border-radius:30px
}
.iconbtn{
 width:42px;height:42px;border:1px solid var(--border);
 background:#fff;border-radius:13px;display:grid;place-items:center;
 color:var(--green);transition:.2s
}
.iconbtn:hover{background:#edf5e8;transform:translateY(-2px)}
.mobile-toggle{display:none}

.btn{
 border:0;border-radius:12px;padding:12px 18px;font-weight:800;
 font-size:13px;display:inline-flex;align-items:center;
 justify-content:center;gap:9px;transition:.2s
}
.btn:hover{transform:translateY(-2px);filter:brightness(1.04)}
.btn:disabled{opacity:.5;cursor:not-allowed;transform:none}
.btn-dark{background:var(--green);color:#fff}
.btn-green{background:var(--green2);color:#fff}
.btn-lime{background:var(--lime);color:var(--green)}
.btn-outline{background:#fff;border:1px solid #dce5da;color:var(--green)}
.btn-small{padding:9px 13px;font-size:12px}
.full{width:100%}

.toast{
 position:fixed;top:95px;right:25px;z-index:100;background:var(--green);
 color:#fff;padding:15px 20px;border-radius:13px;box-shadow:var(--shadow);
 max-width:min(420px,90vw);font-size:13px;font-weight:700;
 animation:slideIn .3s ease
}
@keyframes slideIn{
 from{opacity:0;transform:translateX(20px)}
 to{opacity:1;transform:translateX(0)}
}

/* PREMIUM HOMEPAGE */
.home-hero{
 background:#0b301e;color:#fff;min-height:590px;padding:75px 7%;
 display:grid;grid-template-columns:1.02fr .98fr;align-items:center;
 gap:55px;position:relative;isolation:isolate;overflow:hidden
}
.home-hero:before{
 content:"";position:absolute;inset:0;z-index:-1;
 background:radial-gradient(circle at 10% 10%,#c8f16915,transparent 35%),
 radial-gradient(circle at 85% 80%,#c8f16912,transparent 35%)
}
.home-copy{max-width:620px;animation:fadeUp .7s ease}
.home-badge{
 display:inline-flex;align-items:center;gap:9px;padding:10px 15px;
 background:#ffffff12;border:1px solid #ffffff20;border-radius:30px;
 color:var(--lime);font-size:10px;font-weight:800;
 letter-spacing:1.6px;text-transform:uppercase
}
.home-copy h1{
 font-family:Manrope,sans-serif;font-size:clamp(45px,5.5vw,76px);
 line-height:1.04;letter-spacing:-3.5px;margin:27px 0 22px;
 font-weight:800
}
.home-copy h1 em{color:var(--lime);font-style:normal}
.home-copy>p{
 color:#c4d4c9;line-height:1.9;font-size:15px;
 max-width:490px;margin:0
}
.home-actions{display:flex;gap:12px;margin-top:32px;flex-wrap:wrap}
.home-actions .btn{padding:15px 21px}
.home-stats{
 display:flex;gap:34px;margin-top:48px;padding-top:25px;
 border-top:1px solid #ffffff25
}
.home-stat{display:flex;flex-direction:column;gap:6px}
.home-stat b{color:var(--lime);font-family:Manrope;font-size:21px}
.home-stat span{color:#c4d4c9;font-size:11px}

.home-visual{
 height:430px;position:relative;border-radius:28px;
 overflow:hidden;background:#527d4c;
 box-shadow:0 30px 80px #061c1266;animation:fadeUp .9s ease
}
.home-visual>img{
 width:100%;height:100%;object-fit:cover;display:block
}
.home-visual:after{
 content:"";position:absolute;inset:0;
 background:linear-gradient(0deg,#092717bb,transparent 65%)
}
.home-floating{
 position:absolute;z-index:3;right:20px;top:20px;background:#fff;
 color:var(--green);padding:15px 18px;border-radius:15px;
 box-shadow:var(--shadow);display:flex;align-items:center;gap:11px;
 animation:float 4s ease-in-out infinite
}
.home-floating>span{font-size:27px}
.home-floating b{font-size:12px}
.home-floating small{display:block;color:#829087;font-size:10px;margin-top:3px}
.home-image-caption{
 position:absolute;z-index:3;bottom:27px;left:28px;color:#fff
}
.home-image-caption small{
 color:var(--lime);font-size:10px;font-weight:800;letter-spacing:2px
}
.home-image-caption h3{
 font-family:Manrope;font-size:26px;margin:9px 0 0
}
@keyframes float{50%{transform:translateY(-9px)}}
@keyframes fadeUp{
 from{opacity:0;transform:translateY(18px)}
 to{opacity:1;transform:translateY(0)}
}

.home-trust{
 display:flex;justify-content:center;gap:65px;flex-wrap:wrap;
 background:#fff;padding:23px 5%;border-bottom:1px solid var(--border)
}
.home-trust span{
 display:flex;align-items:center;gap:10px;color:#647269;
 font-size:12px;font-weight:700
}
.home-trust svg{width:19px;color:#5b9347}

.home-benefits{
 background:#edf4e8;padding:50px 7%;
 display:grid;grid-template-columns:repeat(3,1fr);gap:18px
}
.home-benefit{
 background:#fff;padding:24px;border:1px solid #e4ecdf;
 border-radius:17px;display:flex;gap:15px;align-items:flex-start
}
.home-benefit-icon{
 width:43px;height:43px;flex-shrink:0;border-radius:13px;
 background:#edf5e8;color:var(--green2);display:grid;place-items:center
}
.home-benefit h3{font-family:Manrope;color:var(--green);font-size:14px;margin:2px 0 7px}
.home-benefit p{font-size:11px;color:var(--muted);line-height:1.7;margin:0}

.section{max-width:1400px;margin:auto;padding:75px 6%}
.section-head{
 display:flex;align-items:end;justify-content:space-between;
 gap:25px;margin-bottom:32px
}
.section h2{
 font-family:Manrope,sans-serif;font-size:clamp(27px,3vw,38px);
 letter-spacing:-1.5px;margin:10px 0;color:var(--green)
}
.section-head p,.muted{color:var(--muted);font-size:13px;line-height:1.7}
.eyebrow{
 font-size:11px;font-weight:800;letter-spacing:2.3px;
 color:#6d9d50;display:flex;align-items:center;gap:8px;text-transform:uppercase
}
.searchbox{
 display:flex;align-items:center;background:#fff;
 border:1px solid var(--border);padding:5px 6px 5px 14px;
 border-radius:13px;min-width:min(390px,100%);
 box-shadow:0 5px 20px #153d1b08
}
.searchbox svg{color:#819087}
.searchbox input{
 border:0;outline:0;padding:10px;min-width:0;flex:1;font-size:12px
}
.searchbox button{
 border:0;background:var(--green);color:#fff;padding:11px 17px;
 border-radius:9px;font-weight:800;font-size:12px
}

.listing-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:22px}
.listing-card{
 background:#fff;border:1px solid var(--border);border-radius:19px;
 overflow:hidden;transition:.25s;box-shadow:0 5px 22px #183d1d06
}
.listing-card:hover{transform:translateY(-6px);box-shadow:var(--shadow)}
.crop-visual{
 height:175px;background:linear-gradient(135deg,#e4f0d8,#b8d49d);
 display:grid;place-items:center;position:relative;overflow:hidden
}
.crop-visual:before,.crop-visual:after{
 content:"";position:absolute;border:1px solid #fff8;
 border-radius:50%;width:190px;height:190px
}
.crop-visual:after{width:130px;height:130px}
.crop-visual>span{
 font-size:66px;z-index:1;filter:drop-shadow(0 8px 8px #234d2230);
 transition:.3s
}
.listing-card:hover .crop-visual>span{transform:scale(1.12) rotate(-5deg)}
.crop-visual small{
 position:absolute;top:15px;left:15px;background:#ffffffd9;
 color:var(--green);padding:7px 10px;border-radius:20px;
 font-size:9px;font-weight:800;letter-spacing:1px
}
.listing-body{padding:20px}
.card-kicker{
 color:#6a984d;font-size:10px;font-weight:800;
 text-transform:uppercase;letter-spacing:1.4px
}
.listing-body h3{
 margin:7px 0 10px;font-family:Manrope;font-size:19px;color:var(--green)
}
.location{display:flex;align-items:center;gap:5px;color:var(--muted);font-size:11px}
.price-row{
 display:flex;justify-content:space-between;align-items:end;
 border-top:1px solid var(--border);border-bottom:1px solid var(--border);
 padding:15px 0;margin:15px 0
}
.price-row b{font-family:Manrope;font-size:20px;color:var(--green)}
.price-row small{display:block;color:var(--muted);font-size:10px}
.price-row>span{font-size:10px;color:#77857a}
.seller-note{
 display:flex;flex-direction:column;gap:8px;
 font-size:11px;color:#637267;margin-bottom:14px
}
.farmer-phone{
 color:var(--green2);font-weight:800;text-decoration:none;
 display:flex;align-items:center;gap:6px
}
.buy-row{display:flex;gap:8px}
.buy-row input{
 width:85px;min-width:0;border:1px solid var(--border);
 border-radius:10px;padding:10px
}
.buy-row .btn{flex:1}
.empty{
 padding:55px 20px;text-align:center;background:#fff;
 border:1px dashed #dce5d9;border-radius:18px;
 color:var(--muted);margin:20px 0
}
.empty svg{color:#79a65a}
.empty h3{color:var(--green);margin:13px 0 5px}
.empty p{font-size:12px;line-height:1.7}
.page-section{min-height:65vh}
.page-section>.eyebrow{margin-bottom:10px}
.panel{
 background:#fff;border:1px solid var(--border);border-radius:18px;
 padding:25px;box-shadow:0 5px 22px #183d1d05
}
.panel h3{
 font-family:Manrope;color:var(--green);display:flex;
 align-items:center;gap:9px;margin:0 0 18px;font-size:18px
}
.panel h3 svg{width:20px}
.dashboard-cards{
 display:grid;grid-template-columns:repeat(3,minmax(0,1fr));
 gap:15px;margin:25px 0
}
.admin-metrics{grid-template-columns:repeat(3,minmax(0,1fr))}
.metric{
 background:#fff;border:1px solid var(--border);padding:20px;
 border-radius:16px;min-width:0;transition:.2s
}
.metric:hover{transform:translateY(-3px);box-shadow:var(--shadow)}
.metric span{
 display:flex;align-items:center;gap:7px;font-size:11px;
 color:#78847b;font-weight:700
}
.metric span svg{color:#6c9a50}
.metric>b{
 display:block;color:var(--green);font-family:Manrope;
 font-size:clamp(19px,2vw,27px);margin:13px 0 5px;overflow-wrap:anywhere
}
.metric small{color:#89958b;font-size:10px}
.admin-heading{
 display:flex;align-items:center;justify-content:space-between;
 gap:15px;margin:20px 0
}
.admin-heading h3{margin:0 0 5px}
.admin-heading p{margin:0}
.status{
 display:inline-flex;background:#edf5e8;color:#376b3d;
 border-radius:30px;padding:6px 10px;font-size:10px;
 font-weight:800;text-transform:capitalize;white-space:nowrap
}
.two-col{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:25px}
.form-grid{display:grid;grid-template-columns:1fr 1fr;gap:15px}
.field{
 display:flex;flex-direction:column;gap:8px;font-size:11px;
 font-weight:800;color:#536257;min-width:0
}
.field input,.field select,.field textarea{
 width:100%;padding:12px 13px;border:1px solid #e1e8df;
 border-radius:10px;background:#fbfcfa;outline:0;
 font-size:12px;color:var(--text);transition:.2s
}
.field input:focus,.field select:focus,.field textarea:focus{
 border-color:#82a965;box-shadow:0 0 0 3px #82a96520
}
.field textarea{min-height:90px;resize:vertical}
.full-field{grid-column:1/-1}
.simple-row{
 display:flex;justify-content:space-between;align-items:center;
 gap:15px;padding:15px 0;border-bottom:1px solid var(--border);font-size:12px
}
.simple-row:last-child{border:0}
.simple-row small{display:block;color:var(--muted);margin-top:5px;font-size:10px}
.simple-row>div:last-child{display:flex;flex-direction:column;align-items:flex-end;gap:6px}
.table-wrap{
 width:100%;overflow-x:auto;border:1px solid var(--border);
 border-radius:12px;margin-top:18px
}
table{width:100%;border-collapse:collapse;min-width:900px;background:#fff;font-size:11px}
th{
 background:#f1f6ed;color:#456347;text-align:left;font-size:10px;
 letter-spacing:.4px;padding:14px 12px;white-space:nowrap
}
td{padding:13px 12px;border-top:1px solid #edf0eb;color:#526055;vertical-align:middle}
td small{display:block;margin-top:6px;color:#7c897e;font-size:10px;max-width:190px;white-space:normal}
tbody tr:hover{background:#fbfdf9}
td .btn{margin-top:8px;white-space:nowrap}
.actions-cell{display:flex;gap:5px}
.actions-cell button{
 border:0;background:#eaf4e6;color:#28633b;
 padding:8px;border-radius:8px;font-size:10px;font-weight:800
}
.actions-cell button:last-child{background:#fff0ed;color:#a12e24}
.admin-delete-btn{
 border:0;background:#fff0ed;color:#a12e24;border-radius:8px;
 padding:8px 10px;font-size:10px;font-weight:800;
 display:flex;align-items:center;gap:5px
}
.price-tool{max-width:760px;margin:30px auto;text-align:center;padding:35px}
.tool-icon{
 width:60px;height:60px;border-radius:18px;background:#edf5e8;
 color:var(--green2);display:grid;place-items:center;margin:0 auto 15px
}
.price-tool>p{color:var(--muted);font-size:12px;line-height:1.7}
.price-tool form{text-align:left;margin-top:25px}
.suggestion{margin-top:25px;background:#eff7e9;padding:22px;border-radius:14px;text-align:center}
.suggestion span{display:block;color:#60765d;font-size:11px}
.suggestion b{display:block;font-family:Manrope;font-size:30px;color:var(--green);margin:8px}
.suggestion p,.suggestion small{font-size:11px;color:#667767}
footer{background:#102f22;color:#fff;text-align:center;padding:45px 20px}
.footer-brand{
 display:flex;align-items:center;justify-content:center;gap:9px;
 font-family:Manrope;font-weight:800;letter-spacing:2px
}
.footer-brand svg{color:var(--lime)}
footer p{color:#b5c9ba;font-size:12px}
footer small{color:#829b89;font-size:10px}
.modal-backdrop{
 position:fixed;inset:0;background:#071c12b8;z-index:100;
 display:grid;place-items:center;padding:18px;backdrop-filter:blur(5px)
}
.modal{
 background:#fff;width:min(500px,100%);border-radius:22px;
 padding:35px;position:relative;max-height:90vh;overflow-y:auto;
 box-shadow:0 25px 90px #0004;animation:fadeUp .3s
}
.modal h2{font-family:Manrope;color:var(--green);font-size:28px;margin:10px 0 25px}
.modal-close{
 position:absolute;right:20px;top:20px;width:35px;height:35px;
 border:0;background:#f0f4ed;border-radius:10px;color:var(--green)
}
.switch-auth{text-align:center;color:var(--muted);font-size:12px;margin-top:20px}
.switch-auth button{border:0;background:none;color:var(--green2);font-weight:800}

@media(max-width:1050px){
 .topbar{padding:0 3%}
 .navlink{padding:10px;font-size:11px}
 .home-hero{padding:60px 5%;gap:25px}
 .home-visual{height:350px}
 .section{padding:60px 4%}
}
@media(max-width:760px){
 .topbar{height:70px;padding:0 18px}
 .brand{font-size:20px}
 .brandmark{width:38px;height:38px}
 .mobile-toggle{display:grid}
 .nav{
  display:none;position:absolute;top:70px;left:0;right:0;background:#fff;
  padding:15px 20px 20px;box-shadow:0 15px 25px #0001;
  flex-direction:column;align-items:stretch
 }
 .nav.open{display:flex}
 .navlink{text-align:left;padding:13px}
 .user-chip{display:none}
 .home-hero{grid-template-columns:1fr;padding:55px 22px;gap:30px}
 .home-copy h1{font-size:49px;letter-spacing:-2px}
 .home-visual{height:300px}
 .home-stats{gap:20px;margin-top:35px}
 .home-stat span{font-size:9px}
 .home-trust{gap:18px;padding:20px}
 .home-trust span{font-size:10px}
 .home-benefits{grid-template-columns:1fr;padding:30px 18px}
 .section{padding:48px 18px}
 .section-head{align-items:stretch;flex-direction:column}
 .searchbox{min-width:0;width:100%}
 .listing-grid{grid-template-columns:1fr 1fr;gap:13px}
 .listing-body{padding:14px}
 .listing-body h3{font-size:16px}
 .crop-visual{height:140px}
 .price-row{gap:5px;flex-wrap:wrap}
 .price-row b{font-size:17px}
 .dashboard-cards,.admin-metrics{grid-template-columns:1fr 1fr}
 .two-col{grid-template-columns:1fr}
 .panel{padding:18px}
 .admin-heading{align-items:flex-start;flex-wrap:wrap}
 .price-tool{padding:22px}
}
@media(max-width:450px){
 .listing-grid{grid-template-columns:1fr}
 .home-copy h1{font-size:42px}
 .home-visual{height:260px}
 .dashboard-cards,.admin-metrics{grid-template-columns:1fr 1fr}
 .metric{padding:14px}
 .metric>b{font-size:20px}
 .form-grid{grid-template-columns:1fr}
 .full-field{grid-column:1}
 .modal{padding:25px 20px}
 .home-stats{gap:12px}
}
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

  async function loadMarket() {
    try {
      const d = await api(`/listings?q=${encodeURIComponent(q)}`);
      setListings(d.listings || []);
    } catch (e) {
      flash(e.message);
    }
  }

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
      if (user.role === 'farmer') setListings(l.listings || []);
      setOrders(o.orders || []);
    } catch (e) {
      flash(e.message);
    }
  }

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

  function whatsappNumber(phone) {
    let number = String(phone || '').replace(/\D/g, '');
    if (number.startsWith('0')) number = '94' + number.slice(1);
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
    const fee = Number(o.buyer_maintenance_fee || Number(o.total_price) * 0.05);
    const message =
      `HARVESTLINK - Order #${o.id}\n\n` +
      `Hello ${o.buyer_name},\n\n` +
      `Crop: ${o.crop || o.listing_title}\n` +
      `Quantity: ${o.quantity_kg} kg\n` +
      `Order value: ${money(o.total_price)}\n` +
      `App Maintenance Fee (5%): ${money(fee)}\n\n` +
      `Please transfer the App Maintenance Fee separately to the HARVESTLINK Admin account.\n` +
      `Please contact Admin for bank account details.\n\nThank you for using HARVESTLINK!`;
    sendWhatsApp(o.buyer_phone, message);
  }

  function messageFarmer(o) {
    const fee = Number(o.farmer_maintenance_fee || Number(o.total_price) * 0.05);
    const message =
      `HARVESTLINK - Order #${o.id}\n\n` +
      `Hello ${o.farmer_name},\n\nNew order details:\n` +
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
    const fee = Number(o.farmer_maintenance_fee || Number(o.total_price) * 0.05);
    const message =
      `HARVESTLINK - Order #${o.id}\n\nHello ${o.farmer_name},\n\n` +
      `The Buyer payment has been confirmed as received.\n` +
      `Order value: ${money(o.total_price)}\n` +
      `Your App Maintenance Fee (5%): ${money(fee)}\n\n` +
      `Please transfer your maintenance fee separately to the HARVESTLINK Admin account.\n` +
      `Please contact Admin for bank account details.\n\nThank you!`;
    sendWhatsApp(o.farmer_phone, message);
  }

  async function reportBuyerPayment(id) {
    if (!window.confirm('Have you transferred the full order amount directly to the Farmer?')) return;
    setBusy(true);
    try {
      const result = await api(`/orders/${id}/report-payment`, {
        method: 'POST',
        body: JSON.stringify({ note: 'Buyer reported direct payment to farmer.' })
      });
      flash(result.message || 'Payment reported successfully.');
      await loadPrivate();
    } catch (e) {
      flash(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function confirmBuyerPayment(id) {
    if (!window.confirm('Have you actually received the full order payment from the Buyer?')) return;
    setBusy(true);
    try {
      const result = await api(`/orders/${id}/confirm-buyer-payment`, { method: 'POST' });
      flash(result.message || 'Buyer payment confirmed.');
      await loadPrivate();
    } catch (e) {
      flash(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function markMaintenancePaid(id, party) {
    if (!window.confirm(`Have you checked the bank transfer and received the ${party} App Maintenance Fee? Mark as PAID?`)) return;
    setBusy(true);
    try {
      const result = await api(`/admin/orders/${id}/maintenance/${party}`, { method: 'PATCH' });
      flash(result.message || 'Payment verified.');
      await Promise.all([loadAdminOrders(), loadAdmin()]);
    } catch (e) {
      flash(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function cancelOrder(id) {
    const reason = window.prompt('Enter the reason for cancelling this order:');
    if (reason === null) return;
    if (!reason.trim()) return flash('Please enter a cancellation reason.');
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    setBusy(true);
    try {
      const result = await api(`/orders/${id}/cancel`, {
        method: 'PATCH',
        body: JSON.stringify({ reason: reason.trim() })
      });
      flash(result.message || 'Order cancelled successfully.');
      await Promise.all([
        loadPrivate(), loadMarket(),
        user?.role === 'admin' ? loadAdminOrders() : Promise.resolve()
      ]);
    } catch (e) {
      flash(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function cancelListing(id) {
    const reason = window.prompt('Enter the reason for cancelling this listing:');
    if (reason === null) return;
    if (!reason.trim()) return flash('Please enter a cancellation reason.');
    if (!window.confirm('Are you sure you want to cancel this listing?')) return;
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

  useEffect(() => { loadMarket(); }, []);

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
    if (user?.role === 'admin' && page === 'dashboard') loadAdmin();
    if (user?.role === 'admin' && page === 'orders') loadAdminOrders();
    if (user?.role === 'admin' && page === 'activity-logs') loadAdminActivityLogs();
  }, [page]);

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
    if (!(qty > 0) || qty > Number(l.quantity_kg)) {
      flash('Please enter a valid quantity.');
      return;
    }
    setBusy(true);
    try {
      const d = await api('/orders', {
        method: 'POST',
        body: JSON.stringify({ listing_id: l.id, quantity_kg: qty })
      });
      flash(`${d.message} Total: ${money(d.total_price)}. Buyer Maintenance Fee: ${money(d.buyer_maintenance_fee)}`);
      await loadMarket();
      await loadPrivate();
    } catch (e) {
      flash(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function updateOrder(id, status) {
    setBusy(true);
    try {
      await api(`/orders/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      flash('Order updated.');
      await loadPrivate();
    } catch (e) {
      flash(e.message);
    } finally {
      setBusy(false);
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

  async function deleteUser(id, name) {
    if (!window.confirm(`Are you sure you want to delete ${name}? Related orders and payment history will also be deleted.`)) return;
    setBusy(true);
    try {
      const result = await api(`/admin/users/${id}`, { method: 'DELETE' });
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

  const filtered = useMemo(() => listings.filter(x =>
    `${x.title} ${x.crop} ${x.location}`.toLowerCase().includes(q.toLowerCase())
  ), [listings, q]);

  const nav = [
    ['market', 'Marketplace'],
    ['dashboard', user?.role === 'admin' ? 'Admin Dashboard' : 'Dashboard'],
    ['orders', 'Orders'],
    ...(user?.role === 'admin' ? [['activity-logs', 'Activity Logs']] : []),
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
            <button key={id}
              className={page === id ? 'navlink active' : 'navlink'}
              onClick={() => {
                setPage(id);
                setMobileMenu(false);
                if (id === 'market') loadMarket();
                if (id === 'dashboard' || id === 'orders') loadPrivate();
                if (id === 'dashboard' && user?.role === 'admin') loadAdmin();
                if (id === 'orders' && user?.role === 'admin') loadAdminOrders();
                if (id === 'activity-logs' && user?.role === 'admin') loadAdminActivityLogs();
              }}>
              {label}
            </button>
          ))}
        </nav>

        <div className="head-actions">
          {user ? <>
            <span className="user-chip">{user.name} · {user.role}</span>
            <button className="iconbtn" onClick={logout} title="Log out"><LogOut size={18} /></button>
          </> : (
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

      {page === 'market' && <>
        <section className="home-hero">
          <div className="home-copy">
            <div className="home-badge"><Leaf size={15} /> A smarter agricultural marketplace</div>
            <h1>Good harvests.<br /><em>Better connections.</em></h1>
            <p>
              Bringing farmers and buyers together. Discover fresh local produce,
              transparent prices and new opportunities.
            </p>
            <div className="home-actions">
              <button className="btn btn-lime" onClick={() =>
                user?.role === 'farmer' ? setPage('dashboard') : setShowAuth(true)
              }>
                Start selling <ArrowRight size={17} />
              </button>
              <button className="btn btn-outline" onClick={() =>
                document.getElementById('market')?.scrollIntoView({ behavior: 'smooth' })
              }>
                Explore produce
              </button>
            </div>
            <div className="home-stats">
              <div className="home-stat"><b>01</b><span>Connect directly</span></div>
              <div className="home-stat"><b>02</b><span>Discover produce</span></div>
              <div className="home-stat"><b>03</b><span>Grow together</span></div>
            </div>
          </div>

          <div className="home-visual">
            <img
              src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1600&q=90"
              alt="Beautiful green agricultural fields"
            />
            <div className="home-floating">
              <span>🌾</span>
              <div><b>Local harvests</b><small>Fresh from the farm</small></div>
            </div>
            <div className="home-image-caption">
              <small>GROW LOCAL · CONNECT BETTER</small>
              <h3>From farm to market.</h3>
            </div>
          </div>
        </section>

        <section className="home-trust">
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
              <input value={q} onChange={e => setQ(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && loadMarket()}
                placeholder="Search crops or locations..." />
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
                    <div><b>{money(l.price_per_kg)}</b><small>per kg</small></div>
                    <span>{Number(l.quantity_kg).toLocaleString()} kg available</span>
                  </div>

                  {user?.role === 'buyer' ? <>
                    <div className="seller-note">
                      <span>Farmer: {l.farmer_name}</span>
                      {l.farmer_phone ? (
                        <a href={`tel:${l.farmer_phone}`} className="farmer-phone">
                          <Phone size={15} /> Call Farmer: {l.farmer_phone}
                        </a>
                      ) : <span>Phone number not provided</span>}
                    </div>
                    <div className="buy-row">
                      <input type="number" min="0.01" max={l.quantity_kg} step="any"
                        value={orderQty[l.id] || 1}
                        onChange={e => setOrderQty({ ...orderQty, [l.id]: e.target.value })} />
                      <button className="btn btn-dark" disabled={busy} onClick={() => placeOrder(l)}>Order</button>
                    </div>
                  </> : !user ? (
                    <button className="btn btn-dark full" onClick={() => setShowAuth(true)}>Sign in to order</button>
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

        <section className="home-benefits">
          <div className="home-benefit">
            <div className="home-benefit-icon"><ShieldCheck size={22} /></div>
            <div><h3>Trusted Platform</h3><p>A clear and organised marketplace built to connect farmers and buyers.</p></div>
          </div>
          <div className="home-benefit">
            <div className="home-benefit-icon"><Tractor size={22} /></div>
            <div><h3>Direct from Farmers</h3><p>Discover local harvests and communicate directly with producers.</p></div>
          </div>
          <div className="home-benefit">
            <div className="home-benefit-icon"><TrendingUp size={22} /></div>
            <div><h3>Better Opportunities</h3><p>Make informed decisions with transparent listings and price guidance.</p></div>
          </div>
        </section>
      </>}

      {page === 'dashboard' && (
        <main className="section page-section">
          <div className="eyebrow">{user?.role === 'admin' ? 'ADMINISTRATION' : 'YOUR WORKSPACE'}</div>
          <h2>{user?.role === 'admin' ? 'Admin Dashboard' : 'Dashboard'}</h2>

          {!user ? <LoginPrompt open={() => setShowAuth(true)} /> :
            user.role === 'admin' ? <>
              <p className="muted">Welcome back, {user.name}. Manage your HarvestLink platform.</p>
              <div className="admin-heading">
                <div>
                  <h3><ShieldCheck size={21} /> Platform overview</h3>
                  <p className="muted">Live information from your database.</p>
                </div>
                <button className="btn btn-outline" onClick={() => { loadAdmin(); loadAdminOrders(); }} disabled={adminLoading}>
                  <RefreshCw size={16} /> Refresh
                </button>
              </div>

              {adminLoading && !adminSummary ? <div className="empty">Loading admin information...</div> : (
                <div className="dashboard-cards admin-metrics">
                  <Metric icon={<Users />} label="Total users" value={adminSummary?.total_users ?? 0} note="Registered accounts" />
                  <Metric icon={<Sprout />} label="Farmers" value={adminSummary?.total_farmers ?? 0} note="Farmer accounts" />
                  <Metric icon={<UserRound />} label="Buyers" value={adminSummary?.total_buyers ?? 0} note="Buyer accounts" />
                  <Metric icon={<Store />} label="Listings" value={adminSummary?.total_listings ?? 0} note="Published harvests" />
                  <Metric icon={<ClipboardList />} label="Orders" value={adminSummary?.total_orders ?? 0} note="Platform orders" />
                  <Metric icon={<Wallet />} label="Buyer fees received" value={money(adminSummary?.buyer_fees_received)} note="Verified Buyer fees" />
                  <Metric icon={<Wallet />} label="Farmer fees received" value={money(adminSummary?.farmer_fees_received)} note="Verified Farmer fees" />
                  <Metric icon={<CheckCircle />} label="Total fees received" value={money(adminSummary?.total_maintenance_fees_received)} note="Paid maintenance fees only" />
                  <Metric icon={<Clock />} label="Pending fees" value={money(adminSummary?.total_maintenance_fees_pending)} note="Awaiting verification" />
                </div>
              )}

              <section className="panel">
                <div className="admin-heading">
                  <div><h3><Users size={21} /> User Management</h3><p className="muted">View and manage registered platform users.</p></div>
                  <span className="status">{adminUsers.length} Users</span>
                </div>
                {adminLoading ? <div className="empty">Loading users...</div> :
                  adminUsers.length ? (
                    <div className="table-wrap">
                      <table>
                        <thead><tr>
                          <th>ID</th><th>Name</th><th>Email</th><th>Phone</th>
                          <th>Role</th><th>Location</th><th>Action</th>
                        </tr></thead>
                        <tbody>{adminUsers.map(u => (
                          <tr key={u.id}>
                            <td>{u.id}</td><td>{u.name}</td><td>{u.email}</td>
                            <td>{u.phone || '—'}</td>
                            <td><span className="status">{u.role}</span></td>
                            <td>{u.location || '—'}</td>
                            <td>{u.role !== 'admin' ? (
                              <button className="admin-delete-btn" disabled={busy}
                                onClick={() => deleteUser(u.id, u.name)}>
                                <Trash2 size={15} /> Delete
                              </button>
                            ) : <span className="muted">Protected</span>}</td>
                          </tr>
                        ))}</tbody>
                      </table>
                    </div>
                  ) : <div className="empty"><Users size={34} /><h3>No users found</h3><p>Registered users will appear here.</p></div>
                }
              </section>
            </> : <>
              <p className="muted">Welcome back, {user.name}. Manage your HarvestLink activity.</p>
              <div className="dashboard-cards">
                <Metric label="Account type" value={user.role} note={user.location || 'Location not added'} />
                <Metric label="My listings" value={user.role === 'farmer' ? listings.length : '—'} note="My harvest listings" />
                <Metric label="My orders" value={orders.length} note="Order activity" />
              </div>

              {user.role === 'farmer' ? (
                <div className="two-col">
                  <section className="panel">
                    <h3><Plus /> Publish a harvest</h3>
                    <form className="form-grid" onSubmit={createListing}>
                      <Field label="Listing title" value={form.title} set={v => setForm({ ...form, title: v })} placeholder="e.g. Fresh Nuwara Eliya carrots" required />
                      <Field label="Crop" value={form.crop} set={v => setForm({ ...form, crop: v })} placeholder="e.g. Carrot" required />
                      <Field label="Quantity (kg)" type="number" value={form.quantity_kg} set={v => setForm({ ...form, quantity_kg: v })} required />
                      <Field label="Price per kg (LKR)" type="number" value={form.price_per_kg} set={v => setForm({ ...form, price_per_kg: v })} required />
                      <Field label="Location" value={form.location} set={v => setForm({ ...form, location: v })} placeholder="Town / District" required />
                      <Field label="Image URL (optional)" value={form.image_url} set={v => setForm({ ...form, image_url: v })} placeholder="https://..." />
                      <label className="field full-field">Description
                        <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                      </label>
                      <button className="btn btn-green full-field" disabled={busy}>Publish listing</button>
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
                          {l.status === 'cancelled' && l.cancellation_reason && <small>Reason: {l.cancellation_reason}</small>}
                        </div>
                        <div>
                          <span>{money(l.price_per_kg)}/kg</span>
                          {l.status === 'available' && (
                            <button className="btn btn-small" style={{ marginTop: 8, background: '#b42318', color: 'white' }}
                              disabled={busy} onClick={() => cancelListing(l.id)}>Cancel Listing</button>
                          )}
                          {l.status === 'cancelled' && <span className="status">Cancelled</span>}
                        </div>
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
            </>}
        </main>
      )}

      {page === 'orders' && (
        <main className="section page-section">
          <div className="eyebrow">ORDER MANAGEMENT</div>
          <h2>{user?.role === 'admin' ? 'All Platform Orders' : 'Your orders'}</h2>

          {!user ? <LoginPrompt open={() => setShowAuth(true)} /> :
            user.role === 'admin' ? (
              <section className="panel">
                <div className="admin-heading">
                  <div><h3><ClipboardList size={21} /> All Orders & Maintenance Fees</h3>
                    <p className="muted">Manage Buyer and Farmer App Maintenance Fees separately.</p></div>
                  <button className="btn btn-outline" onClick={() => { loadAdminOrders(); loadAdmin(); }} disabled={adminOrdersLoading}>
                    <RefreshCw size={16} /> Refresh
                  </button>
                </div>

                <div className="dashboard-cards admin-metrics">
                  <Metric icon={<Wallet />} label="Buyer fees paid" value={money(adminOrders.reduce((s,o) => s + (o.buyer_maintenance_status === 'paid' ? Number(o.buyer_maintenance_fee || o.buyer_fee || 0) : 0), 0))} note="Verified Buyer fees" />
                  <Metric icon={<Wallet />} label="Farmer fees paid" value={money(adminOrders.reduce((s,o) => s + (o.farmer_maintenance_status === 'paid' ? Number(o.farmer_maintenance_fee || o.farmer_fee || 0) : 0), 0))} note="Verified Farmer fees" />
                  <Metric icon={<CheckCircle />} label="Total fees received" value={money(adminOrders.reduce((s,o) => s + (o.buyer_maintenance_status === 'paid' ? Number(o.buyer_maintenance_fee || o.buyer_fee || 0) : 0) + (o.farmer_maintenance_status === 'paid' ? Number(o.farmer_maintenance_fee || o.farmer_fee || 0) : 0), 0))} note="Paid fees only" />
                  <Metric icon={<Clock />} label="Pending fees" value={money(adminOrders.reduce((s,o) => s + (o.buyer_maintenance_status !== 'paid' ? Number(o.buyer_maintenance_fee || o.buyer_fee || 0) : 0) + (o.farmer_maintenance_status !== 'paid' ? Number(o.farmer_maintenance_fee || o.farmer_fee || 0) : 0), 0))} note="Awaiting verification" />
                </div>

                {adminOrdersLoading ? <div className="empty">Loading orders...</div> :
                  adminOrders.length ? (
                    <div className="table-wrap">
                      <table>
                        <thead><tr>
                          <th>Order ID</th><th>Crop</th><th>Buyer</th><th>Buyer Phone</th>
                          <th>Farmer</th><th>Farmer Phone</th><th>Quantity</th><th>Order Total</th>
                          <th>Buyer Fee 5%</th><th>Farmer Fee 5%</th><th>Buyer Payment</th>
                          <th>WhatsApp</th><th>Order Status</th><th>Date</th><th>Admin Action</th>
                        </tr></thead>
                        <tbody>{adminOrders.map(o => (
                          <tr key={o.id}>
                            <td>#{o.id}</td><td>{o.crop || o.listing_title || '—'}</td>
                            <td>{o.buyer_name || '—'}</td><td>{o.buyer_phone || '—'}</td>
                            <td>{o.farmer_name || '—'}</td><td>{o.farmer_phone || '—'}</td>
                            <td>{o.quantity_kg} kg</td><td>{money(o.total_price)}</td>
                            <td>
                              <b>{money(o.buyer_maintenance_fee || o.buyer_fee)}</b>
                              <small className="status">{o.buyer_maintenance_status || 'pending'}</small>
                              {o.buyer_fee_paid_at && <small>{new Date(o.buyer_fee_paid_at).toLocaleString()}</small>}
                              <button className="btn btn-green btn-small" disabled={busy || o.buyer_maintenance_status === 'paid'} onClick={() => markMaintenancePaid(o.id, 'buyer')}>
                                {o.buyer_maintenance_status === 'paid' ? 'Paid' : 'Verify & Mark Paid'}
                              </button>
                            </td>
                            <td>
                              <b>{money(o.farmer_maintenance_fee || o.farmer_fee)}</b>
                              <small className="status">{o.farmer_maintenance_status || 'pending'}</small>
                              {o.farmer_fee_paid_at && <small>{new Date(o.farmer_fee_paid_at).toLocaleString()}</small>}
                              <button className="btn btn-green btn-small" disabled={busy || o.farmer_maintenance_status === 'paid'} onClick={() => markMaintenancePaid(o.id, 'farmer')}>
                                {o.farmer_maintenance_status === 'paid' ? 'Paid' : 'Verify & Mark Paid'}
                              </button>
                            </td>
                            <td>
                              {o.buyer_paid_farmer ? <>
                                <span className="status">Received</span>
                                {o.farmer_received_at && <small>{new Date(o.farmer_received_at).toLocaleString()}</small>}
                              </> : o.buyer_payment_reported_at ? <>
                                <span className="status">Reported</span>
                                <small>{new Date(o.buyer_payment_reported_at).toLocaleString()}</small>
                              </> : <span className="status">Not reported</span>}
                            </td>
                            <td>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 105 }}>
                                <button type="button" onClick={() => messageBuyer(o)} style={waButton}><MessageCircle size={14} /> Buyer</button>
                                <button type="button" onClick={() => messageFarmer(o)} style={waButton}><MessageCircle size={14} /> Farmer</button>
                              </div>
                            </td>
                            <td>
                              <span className="status">{o.status}</span>
                              {o.status === 'cancelled' && o.cancellation_reason && <small>{o.cancellation_reason}</small>}
                            </td>
                            <td>{o.created_at ? new Date(o.created_at).toLocaleString() : '—'}</td>
                            <td>{o.status !== 'cancelled' ? (
                              <button className="btn btn-small" style={{ background: '#b42318', color: 'white' }} disabled={busy} onClick={() => cancelOrder(o.id)}>Admin Cancel</button>
                            ) : <span className="status">Cancelled</span>}</td>
                          </tr>
                        ))}</tbody>
                      </table>
                    </div>
                  ) : <div className="empty"><PackageCheck size={34} /><h3>No orders found</h3><p>Platform orders will appear here when buyers place them.</p></div>
                }

                <section className="panel" style={{ marginTop: 25 }}>
                  <div className="admin-heading">
                    <div><h3><Wallet size={21} /> Payment History</h3><p className="muted">Recorded payments and Admin verification information.</p></div>
                    <span className="status">{adminPayments.length} Records</span>
                  </div>
                  {adminPayments.length ? (
                    <div className="table-wrap">
                      <table>
                        <thead><tr>
                          <th>Payment ID</th><th>Order</th><th>Payment Type</th><th>Payer</th>
                          <th>Amount</th><th>Status</th><th>Verified By</th><th>Verified At</th><th>Created At</th>
                        </tr></thead>
                        <tbody>{adminPayments.map(p => (
                          <tr key={p.id}>
                            <td>#{p.id}</td><td>#{p.order_id}</td>
                            <td>{String(p.payment_type || '').replaceAll('_', ' ')}</td>
                            <td>{p.payer_name || '—'}</td><td>{money(p.amount)}</td>
                            <td><span className="status">{p.status}</span></td>
                            <td>{p.verified_admin_name || '—'}</td>
                            <td>{p.confirmed_at ? new Date(p.confirmed_at).toLocaleString() : '—'}</td>
                            <td>{p.created_at ? new Date(p.created_at).toLocaleString() : '—'}</td>
                          </tr>
                        ))}</tbody>
                      </table>
                    </div>
                  ) : <div className="empty"><Wallet size={30} /><h3>No payment history yet</h3><p>Payment records will appear here.</p></div>}
                </section>
              </section>
            ) : orders.length ? (
              <div className="panel table-wrap">
                <table>
                  <thead><tr>
                    <th>Harvest</th><th>{user.role === 'farmer' ? 'Buyer' : 'Farmer'}</th>
                    <th>Quantity</th><th>Order Total</th><th>Status</th>
                    {user.role === 'farmer' && <th>Action</th>}
                    {user.role === 'farmer' && <th>Buyer Payment</th>}
                    {user.role === 'buyer' && <th>Buyer Maintenance Fee</th>}
                    {user.role === 'farmer' && <th>Farmer Maintenance Fee</th>}
                    {user.role === 'buyer' && <th>Payment Report</th>}
                    {user.role === 'buyer' && <th>Cancellation</th>}
                  </tr></thead>
                  <tbody>{orders.map(o => (
                    <tr key={o.id}>
                      <td>{o.listing_title}</td>
                      <td>{user.role === 'farmer' ? o.buyer_name : o.farmer_name}</td>
                      <td>{o.quantity_kg} kg</td><td>{money(o.total_price)}</td>
                      <td>
                        <span className="status">{o.status}</span>
                        {o.status === 'cancelled' && o.cancellation_reason && <small>Reason: {o.cancellation_reason}</small>}
                      </td>

                      {user.role === 'farmer' && <td className="actions-cell">
                        {o.status === 'pending' && <>
                          <button disabled={busy} onClick={() => updateOrder(o.id, 'accepted')}>Accept</button>
                          <button disabled={busy} onClick={() => updateOrder(o.id, 'rejected')}>Reject</button>
                        </>}
                        {o.status === 'accepted' && <button disabled={busy} onClick={() => updateOrder(o.id, 'completed')}>Complete</button>}
                      </td>}

                      {user.role === 'farmer' && <td>
                        {o.buyer_paid_farmer ? <>
                          <span className="status">Payment Received</span>
                          {o.farmer_received_at && <small>{new Date(o.farmer_received_at).toLocaleString()}</small>}
                        </> : o.buyer_payment_reported_at ? <>
                          <span className="status">Buyer Reported</span>
                          <button className="btn btn-green btn-small" disabled={busy} onClick={() => confirmBuyerPayment(o.id)}>Confirm Payment Received</button>
                        </> : <span className="muted">Waiting for Buyer Payment Report</span>}
                      </td>}

                      {user.role === 'buyer' && <td>
                        <b>{money(o.buyer_maintenance_fee || Number(o.total_price) * .05)}</b>
                        <small className="status">{o.buyer_maintenance_status || 'pending'}</small>
                        {o.buyer_fee_paid_at && <small>Paid: {new Date(o.buyer_fee_paid_at).toLocaleString()}</small>}
                      </td>}

                      {user.role === 'farmer' && <td>
                        <b>{money(o.farmer_maintenance_fee || Number(o.total_price) * .05)}</b>
                        <small className="status">{o.farmer_maintenance_status || 'pending'}</small>
                        {o.farmer_fee_paid_at && <small>Paid: {new Date(o.farmer_fee_paid_at).toLocaleString()}</small>}
                        {o.buyer_paid_farmer && <button className="btn btn-small" style={{ marginTop: 8 }} onClick={() => messageFarmerAfterPayment({
                          ...o, farmer_phone: o.farmer_phone || user.phone, farmer_name: o.farmer_name || user.name
                        })}><MessageCircle size={14} /> Fee Reminder</button>}
                      </td>}

                      {user.role === 'buyer' && <td>
                        {o.buyer_paid_farmer ? <span className="status">Received by Farmer</span> :
                          o.buyer_payment_reported_at ? <>
                            <span className="status">Reported</span>
                            <small>{new Date(o.buyer_payment_reported_at).toLocaleString()}</small>
                            <small className="muted">Waiting for Farmer confirmation</small>
                          </> : ['pending', 'accepted'].includes(o.status) ? (
                            <button className="btn btn-green btn-small" disabled={busy} onClick={() => reportBuyerPayment(o.id)}>Report Payment</button>
                          ) : <span className="muted">Unavailable</span>}
                      </td>}

                      {user.role === 'buyer' && <td>
                        {['pending', 'accepted'].includes(o.status) &&
                        !o.buyer_payment_reported_at && !o.buyer_paid_farmer && o.created_at &&
                        (Date.now() - new Date(o.created_at).getTime()) <= 7200000 ? (
                          <button className="btn btn-small" style={{ background: '#b42318', color: 'white' }} disabled={busy} onClick={() => cancelOrder(o.id)}>Cancel Order</button>
                        ) : <span className="muted">
                          {o.status === 'cancelled' ? 'Cancelled' :
                            o.buyer_payment_reported_at || o.buyer_paid_farmer ? 'Payment reported - Cannot cancel' : 'Cancellation unavailable'}
                        </span>}
                      </td>}
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            ) : <div className="empty"><PackageCheck size={34} /><h3>No orders yet</h3><p>Your order activity will appear here.</p></div>
          }
        </main>
      )}

      {page === 'activity-logs' && (
        <main className="section page-section">
          <div className="eyebrow">PLATFORM SECURITY & AUDIT</div>
          <h2>Activity Logs</h2>
          {!user ? <LoginPrompt open={() => setShowAuth(true)} /> :
            user.role !== 'admin' ? (
              <div className="empty"><ShieldCheck size={34} /><h3>Access Restricted</h3><p>Only administrators can view Activity Logs.</p></div>
            ) : (
              <section className="panel">
                <div className="admin-heading">
                  <div><h3><Activity size={21} /> Platform Activity History</h3>
                    <p className="muted">Monitor important actions performed on HarvestLink.</p></div>
                  <button className="btn btn-outline" onClick={loadAdminActivityLogs} disabled={adminActivityLoading}><RefreshCw size={16} /> Refresh</button>
                </div>
                <div className="admin-heading"><span className="status">{adminActivityLogs.length} Records</span></div>
                {adminActivityLoading ? <div className="empty">Loading activity logs...</div> :
                  adminActivityLogs.length ? (
                    <div className="table-wrap">
                      <table>
                        <thead><tr><th>Date & Time</th><th>User</th><th>Role</th><th>Action</th><th>Description</th><th>Order ID</th><th>Listing ID</th></tr></thead>
                        <tbody>{adminActivityLogs.map(log => (
                          <tr key={log.id}>
                            <td>{log.created_at ? new Date(log.created_at).toLocaleString() : '—'}</td>
                            <td>{log.actor_name || 'Unknown'}</td>
                            <td><span className="status">{log.actor_role || '—'}</span></td>
                            <td><span className="status">{log.action || '—'}</span></td>
                            <td>{log.description || '—'}</td>
                            <td>{log.order_id ? `#${log.order_id}` : '—'}</td>
                            <td>{log.listing_id ? `#${log.listing_id}` : '—'}</td>
                          </tr>
                        ))}</tbody>
                      </table>
                    </div>
                  ) : <div className="empty"><Activity size={34} /><h3>No Activity Logs Found</h3><p>Platform activities will appear here when users perform supported actions.</p></div>
                }
              </section>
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
              <Field label="Crop" value={price.crop} set={v => setPrice({ ...price, crop: v })} placeholder="e.g. Pumpkin" required />
              <Field label="Quantity (kg)" type="number" value={price.quantity_kg} set={v => setPrice({ ...price, quantity_kg: v })} required />
              <Field label="Your expected base price (LKR/kg)" type="number" value={price.base_price_lkr} set={v => setPrice({ ...price, base_price_lkr: v })} required />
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
        <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setShowAuth(false)}>
          <div className="modal">
            <button className="modal-close" onClick={() => setShowAuth(false)}><X /></button>
            <div className="eyebrow">{authMode === 'login' ? 'WELCOME BACK' : 'JOIN HARVESTLINK'}</div>
            <h2>{authMode === 'login' ? 'Sign in' : 'Create your account'}</h2>
            <form onSubmit={submitAuth} className="form-grid">
              {authMode === 'register' && <>
                <Field label="Full name" value={auth.name} set={v => setAuth({ ...auth, name: v })} required />
                <Field label="Phone" value={auth.phone} set={v => setAuth({ ...auth, phone: v })} />
                <Field label="Location" value={auth.location} set={v => setAuth({ ...auth, location: v })} />
                <label className="field">I am a
                  <select value={auth.role} onChange={e => setAuth({ ...auth, role: e.target.value })}>
                    <option value="farmer">Farmer</option>
                    <option value="buyer">Buyer</option>
                  </select>
                </label>
              </>}
              <Field label="Email" type="email" value={auth.email} set={v => setAuth({ ...auth, email: v })} required />
              <Field label="Password" type="password" value={auth.password} set={v => setAuth({ ...auth, password: v })} required />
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

const waButton = {
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  gap: 6, width: '100%', padding: '10px 12px', border: 'none',
  borderRadius: 7, backgroundColor: '#176b45', color: '#ffffff',
  fontWeight: 700, cursor: 'pointer'
};

function Metric({ icon, label, value, note }) {
  return (
    <div className="metric">
      <span>{icon} {label}</span>
      <b>{value}</b>
      <small>{note}</small>
    </div>
  );
}

function Field({ label, value, set, type = 'text', placeholder = '', required = false }) {
  return (
    <label className="field">
      {label}
      <input type={type} value={value} placeholder={placeholder} required={required}
        min={type === 'number' ? '0.01' : undefined}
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

import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity, ArrowDownRight, ArrowUpRight, Bell, Box, Check, ChevronDown, CircleHelp,
  CreditCard, Cpu, ExternalLink, Gauge, LayoutDashboard, LifeBuoy, LogOut, Menu,
  Network, Package, Plus, Search, Server, Settings, ShieldCheck, ShoppingBag,
  Smartphone, Sparkles, Users, Wallet, X, Zap, Layers, RefreshCw
} from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const money = n => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n || 0);
const chartData = [
  { day: 'Sen', value: 1.2 }, { day: 'Sel', value: 2.1 }, { day: 'Rab', value: 1.7 },
  { day: 'Kam', value: 3.4 }, { day: 'Jum', value: 2.8 }, { day: 'Sab', value: 4.2 }, { day: 'Min', value: 3.8 }
];
const nav = [
  ['Overview', LayoutDashboard], ['Produk', Package], ['Pesanan', ShoppingBag],
  ['Pelanggan', Users], ['Transaksi', Wallet], ['Integrasi', Network], ['Pengaturan', Settings]
];
const icons = [Server, Network, Layers, Settings, Smartphone, Cpu];

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('netstore_token') || '');
  const [user, setUser] = useState(null);
  const [page, setPage] = useState('Overview');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [data, setData] = useState({ products: 0, orders: 0, customers: 0, revenue: 0, ordersList: [] });
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [query, setQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [toast, setToast] = useState('');
  const [login, setLogin] = useState({ email: 'admin@netstore.local', password: 'Admin12345!' });
  const [form, setForm] = useState({ name: '', category: 'VPS', description: '', price: '', stock: 10 });
  const [busy, setBusy] = useState(false);

  const api = async (url, options = {}) => {
    const res = await fetch('/api' + url, { ...options, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers || {}) } });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.message || 'Request gagal');
    return body;
  };
  const notify = msg => { setToast(msg); setTimeout(() => setToast(''), 2800); };
  async function load() {
    try {
      const [d, p, o, me] = await Promise.all([api('/dashboard'), api('/products'), api('/orders'), api('/auth/me')]);
      setData(d); setProducts(p); setOrders(o); setUser(me.user);
    } catch (e) { localStorage.removeItem('netstore_token'); setToken(''); setUser(null); }
  }
  useEffect(() => { if (token) load(); }, [token]);
  async function doLogin(e) {
    e.preventDefault(); setBusy(true);
    try { const result = await api('/auth/login', { method: 'POST', body: JSON.stringify(login) }); localStorage.setItem('netstore_token', result.token); setToken(result.token); setUser(result.user); notify('Berhasil masuk ke NETSTORE'); }
    catch (e) { notify(e.message); } finally { setBusy(false); }
  }
  function logout() { localStorage.removeItem('netstore_token'); setToken(''); setUser(null); }
  async function addProduct(e) {
    e.preventDefault();
    try { await api('/products', { method: 'POST', body: JSON.stringify(form) }); setShowAdd(false); setForm({ name: '', category: 'VPS', description: '', price: '', stock: 10 }); await load(); notify('Produk berhasil ditambahkan'); }
    catch (e) { notify(e.message); }
  }
  async function updateOrder(id, status) {
    try { await api(`/orders/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }); await load(); notify('Status pesanan diperbarui'); }
    catch (e) { notify(e.message); }
  }
  async function deleteProduct(id) {
    if (!confirm('Hapus produk ini?')) return;
    try { await api(`/products/${id}`, { method: 'DELETE' }); await load(); notify('Produk dihapus'); }
    catch (e) { notify(e.message); }
  }

  if (!token || !user) return <Login login={login} setLogin={setLogin} doLogin={doLogin} busy={busy} toast={toast} />;

  const filteredProducts = products.filter(p => `${p.name} ${p.category}`.toLowerCase().includes(query.toLowerCase()));
  return <div className="app-shell">
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileNav ? 'mobile-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><Zap size={20} fill="currentColor" /></div>{!collapsed && <div><b>NETSTORE</b><small>CONTROL CENTER</small></div>}<button className="collapse-btn" onClick={() => setCollapsed(!collapsed)}><Menu size={17}/></button></div>
      <div className="workspace"><div className="workspace-icon">N</div>{!collapsed && <div><b>Netstore Main</b><small>Workspace</small></div>}<ChevronDown size={15}/></div>
      <div className="nav-label">{!collapsed && 'MENU UTAMA'}</div>
      <nav>{nav.map(([name, Icon]) => <button key={name} className={`nav-item ${page === name ? 'active' : ''}`} onClick={() => { setPage(name); setMobileNav(false); }} title={name}><Icon size={18}/>{!collapsed && <span>{name}</span>}{!collapsed && name === 'Pesanan' && <i className="nav-count">{orders.filter(o => o.status === 'Menunggu').length}</i>}</button>)}</nav>
      {!collapsed && <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><LifeBuoy size={17}/></div><b>Butuh bantuan?</b><p>Hubungi tim support NETSTORE.</p><button onClick={() => notify('Silakan tambahkan kontak support di Pengaturan.')}>Pusat bantuan <ExternalLink size={13}/></button></div><div className="side-user"><div className="avatar">A</div><div className="user-meta"><b>{user.name}</b><small>Administrator</small></div><button onClick={logout} title="Keluar"><LogOut size={16}/></button></div></div>}
    </aside>
    <main className="main">
      <header className="topbar"><div className="top-left"><button className="mobile-menu" onClick={() => setMobileNav(!mobileNav)}><Menu size={19}/></button><div className="breadcrumb">Workspace <span>/</span> <b>{page}</b></div></div><div className="top-actions"><div className="live-pill"><i/> All systems operational</div><button className="icon-btn" onClick={() => notify('Belum ada notifikasi baru')}><Bell size={18}/><i className="notification-dot"/></button><div className="top-avatar">A</div></div></header>
      <div className="content">
        <div className="welcome-row"><div><div className="eyebrow"><Sparkles size={13}/> CONTROL CENTER <span>•</span> 2026</div><h1>{page === 'Overview' ? 'Selamat datang kembali' : page}</h1><p>{page === 'Overview' ? 'Pantau performa bisnis digitalmu dalam satu tempat.' : `Kelola ${page.toLowerCase()} NETSTORE dengan mudah.`}</p></div><div className="welcome-actions"><button className="btn-secondary" onClick={load}><RefreshCw size={15}/> Refresh</button><button className="btn-primary" onClick={() => { setPage('Produk'); setShowAdd(true); }}><Plus size={16}/> Tambah produk</button></div></div>
        {page === 'Overview' && <Overview data={data} orders={orders} setPage={setPage} />}
        {page === 'Produk' && <section className="panel"><div className="panel-head"><div><h3>Daftar produk</h3><p>Kelola katalog layanan digital NETSTORE.</p></div><div className="table-tools"><div className="searchbox"><Search size={15}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Cari produk..."/></div><button className="btn-primary small" onClick={() => setShowAdd(true)}><Plus size={15}/> Produk baru</button></div></div><div className="product-grid">{filteredProducts.map((p, i) => { const Icon = icons[i % icons.length]; return <div className="product-card" key={p.id}><div className="product-top"><div className="product-icon"><Icon size={20}/></div><span className="status"><i/>{p.status || 'Aktif'}</span></div><div className="product-category">{p.category}</div><h3>{p.name}</h3><p>{p.description}</p><div className="product-foot"><div><b>{money(p.price)}</b><small>{p.stock} stok tersedia</small></div><button className="delete-btn" onClick={() => deleteProduct(p.id)}><X size={16}/></button></div></div>})}</div></section>}
        {page === 'Pesanan' && <Orders orders={orders} updateOrder={updateOrder}/>}
        {page === 'Pelanggan' && <section className="panel empty-panel"><div className="empty-icon"><Users size={24}/></div><h3>Manajemen pelanggan</h3><p>Modul pelanggan siap dikembangkan dengan data registrasi dan riwayat layanan.</p><span className="coming">MODUL BERIKUTNYA</span></section>}
        {page === 'Transaksi' && <section className="panel"><div className="panel-head"><div><h3>Ringkasan transaksi</h3><p>Data transaksi dari pesanan yang tersimpan.</p></div></div><div className="stat-grid compact"><Stat label="Total pendapatan" value={money(data.revenue)} change="Pesanan selesai" icon={Wallet}/><Stat label="Total pesanan" value={data.orders} change="Semua status" icon={CreditCard}/></div><Orders orders={orders} updateOrder={updateOrder}/></section>}
        {page === 'Integrasi' && <Integrations notify={notify}/>}
        {page === 'Pengaturan' && <SettingsPage notify={notify} />}
      </div>
      <footer>© 2026 NETSTORE <span>•</span> Built for digital business <span className="footer-right"><i/> API connected</span></footer>
    </main>
    {showAdd && <div className="modal-backdrop" onClick={() => setShowAdd(false)}><form className="modal" onSubmit={addProduct} onClick={e => e.stopPropagation()}><div className="modal-head"><div><h2>Tambah produk</h2><p>Masukkan detail layanan baru.</p></div><button type="button" className="icon-btn" onClick={() => setShowAdd(false)}><X size={18}/></button></div><label>Nama produk<input required value={form.name} onChange={e => setForm({...form, name:e.target.value})} placeholder="Contoh: VPS NAT Premium"/></label><div className="form-row"><label>Kategori<select value={form.category} onChange={e => setForm({...form, category:e.target.value})}><option>VPS</option><option>Network</option><option>Panel</option><option>Digital</option><option>Hosting</option></select></label><label>Harga (Rp)<input required type="number" min="0" value={form.price} onChange={e => setForm({...form, price:e.target.value})}/></label></div><div className="form-row"><label>Stok<input type="number" min="0" value={form.stock} onChange={e => setForm({...form, stock:e.target.value})}/></label><label>Deskripsi<input value={form.description} onChange={e => setForm({...form, description:e.target.value})} placeholder="Deskripsi singkat"/></label></div><button className="btn-primary full"><Plus size={16}/> Simpan produk</button></form></div>}
    {toast && <div className="toast"><Check size={16}/>{toast}</div>}
  </div>;
}

function Login({ login, setLogin, doLogin, busy, toast }) {
  return <div className="login-screen"><div className="login-glow glow-one"/><div className="login-glow glow-two"/><div className="login-card"><div className="login-brand"><div className="brand-mark"><Zap size={22} fill="currentColor"/></div><div><b>NETSTORE</b><small>DIGITAL SERVICE PLATFORM</small></div></div><div className="login-copy"><div className="eyebrow"><ShieldCheck size={13}/> SECURE ADMIN ACCESS</div><h1>Kelola bisnis<br/><span>tanpa batas.</span></h1><p>Masuk ke control center untuk mengelola produk, pesanan, dan layanan digitalmu.</p></div><form onSubmit={doLogin}><label>Email administrator<div className="login-input"><Users size={17}/><input type="email" value={login.email} onChange={e => setLogin({...login,email:e.target.value})} required/></div></label><label>Password<div className="login-input"><ShieldCheck size={17}/><input type="password" value={login.password} onChange={e => setLogin({...login,password:e.target.value})} required/></div></label><button className="btn-primary full" disabled={busy}>{busy ? 'Memproses...' : 'Masuk ke dashboard'} <ArrowUpRight size={16}/></button></form><div className="login-hint">Demo awal: <b>admin@netstore.local</b> / <b>Admin12345!</b></div><div className="login-footer">© 2026 NETSTORE · Protected workspace</div></div><div className="login-decoration"><div className="orb orb-a"/><div className="orb orb-b"/><div className="floating-card fc-one"><Activity size={17}/> <span>System status</span><b>Operational</b></div><div className="floating-card fc-two"><Wallet size={17}/><span>Revenue overview</span><b>Growing steadily ↗</b></div></div>{toast && <div className="toast">{toast}</div>}</div>;
}
function Stat({ label, value, change, icon: Icon, trend = '+12.8%' }) {
  return <div className="stat-card"><div className="stat-top"><span>{label}</span><div className="stat-icon"><Icon size={18}/></div></div><div className="stat-value">{value}</div><div className="stat-bottom"><span className="trend"><ArrowUpRight size={13}/>{trend}</span><span>{change}</span></div><div className="stat-spark"><i/><i/><i/><i/><i/><i/><i/></div></div>;
}
function Overview({ data, orders, setPage }) {
  return <><div className="stat-grid"><Stat label="Total pendapatan" value={money(data.revenue)} change="Dari pesanan selesai" icon={Wallet}/><Stat label="Total pesanan" value={data.orders} change="Seluruh pesanan" icon={ShoppingBag}/><Stat label="Produk aktif" value={data.products} change="Katalog layanan" icon={Package}/><Stat label="Pelanggan" value={data.customers} change="Akun terdaftar" icon={Users}/></div><div className="dashboard-grid"><section className="panel revenue-panel"><div className="panel-head"><div><h3>Performa pendapatan</h3><p>Visualisasi aktivitas mingguan (data contoh).</p></div><button className="period-btn">7 hari <ChevronDown size={14}/></button></div><div className="chart-legend"><i/> Pendapatan <span>•</span> <small>Ilustrasi</small></div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{top:10,right:8,left:-20,bottom:0}}><defs><linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6d75ff" stopOpacity={0.28}/><stop offset="95%" stopColor="#6d75ff" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#202a3b" vertical={false} strokeDasharray="3 5"/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill:'#758198',fontSize:11}} dy={10}/><YAxis axisLine={false} tickLine={false} tick={{fill:'#758198',fontSize:11}}/><Tooltip contentStyle={{background:'#111a2a',border:'1px solid #29354a',borderRadius:12,color:'#fff'}}/><Area type="monotone" dataKey="value" stroke="#858bff" strokeWidth={2.5} fill="url(#areaFill)" activeDot={{r:5,fill:'#a6aaff',stroke:'#111a2a',strokeWidth:3}}/></AreaChart></ResponsiveContainer></div></section><section className="panel quick-panel"><div className="panel-head"><div><h3>Akses cepat</h3><p>Shortcut operasional.</p></div></div><div className="quick-list"><button onClick={() => setPage('Produk')}><div className="quick-icon purple"><Package size={18}/></div><span><b>Kelola produk</b><small>Tambah dan edit katalog</small></span><ArrowUpRight size={16}/></button><button onClick={() => setPage('Pesanan')}><div className="quick-icon blue"><ShoppingBag size={18}/></div><span><b>Pesanan masuk</b><small>Proses order pelanggan</small></span><ArrowUpRight size={16}/></button><button onClick={() => setPage('Integrasi')}><div className="quick-icon green"><Network size={18}/></div><span><b>Integrasi layanan</b><small>Hubungkan sistem eksternal</small></span><ArrowUpRight size={16}/></button></div><div className="system-status"><div className="status-ring"><Check size={16}/></div><div><b>Semua sistem normal</b><small>API lokal terhubung</small></div><span className="pulse-dot"/></div></section></div><Orders orders={orders.slice(0,5)} updateOrder={() => setPage('Pesanan')} compact/></>;
}
function Orders({ orders, updateOrder, compact = false }) {
  return <section className="panel orders-panel"><div className="panel-head"><div><h3>{compact ? 'Pesanan terbaru' : 'Daftar pesanan'}</h3><p>Periksa dan perbarui status pesanan pelanggan.</p></div><span className="table-count">{orders.length} data</span></div><div className="table-scroll"><table><thead><tr><th>ID PESANAN</th><th>PELANGGAN</th><th>PRODUK</th><th>TOTAL</th><th>STATUS</th>{!compact && <th>AKSI</th>}</tr></thead><tbody>{orders.map(o => <tr key={o.id}><td className="order-id">#{o.id}</td><td><div className="customer-cell"><div className="mini-avatar">{(o.customer || 'U')[0]}</div>{o.customer}</div></td><td>{o.product}</td><td className="amount">{money(o.amount)}</td><td><span className={`order-status ${o.status.toLowerCase()}`}>{o.status}</span></td>{!compact && <td><select className="status-select" value={o.status} onChange={e => updateOrder(o.id,e.target.value)}><option>Menunggu</option><option>Diproses</option><option>Selesai</option><option>Dibatalkan</option></select></td>}</tr>)}</tbody></table>{orders.length === 0 && <div className="empty-row">Belum ada pesanan.</div>}</div></section>;
}
function Integrations({ notify }) {
  const items = [['Proxmox VE','Provisioning VPS dan manajemen node','Belum terhubung',Server],['MikroTik API','Manajemen PPPoE, VPN, dan RouterOS','Belum terhubung',Network],['QRIS Payment','Pembayaran otomatis via payment gateway','Perlu konfigurasi',CreditCard],['WhatsApp Gateway','Notifikasi invoice dan status pesanan','Belum terhubung',Smartphone],['Pterodactyl','Provisioning server game otomatis','Belum terhubung',Layers]];
  return <div className="integration-grid">{items.map(([name,desc,status,Icon]) => <div className="integration-card" key={name}><div className="integration-icon"><Icon size={20}/></div><span className="coming">{status.toUpperCase()}</span><h3>{name}</h3><p>{desc}</p><button className="btn-secondary small" onClick={() => notify(`${name}: siapkan URL API dan kredensial di konfigurasi server.`)}>Konfigurasi <ArrowUpRight size={14}/></button></div>)}</div>;
}
function SettingsPage({ notify }) {
  return <section className="panel settings-panel"><div className="panel-head"><div><h3>Pengaturan toko</h3><p>Informasi dasar workspace NETSTORE.</p></div></div><div className="settings-row"><div><b>Nama toko</b><small>Nama yang tampil pada dashboard.</small></div><input defaultValue="NETSTORE"/></div><div className="settings-row"><div><b>Mata uang</b><small>Mata uang transaksi.</small></div><select defaultValue="IDR"><option value="IDR">IDR — Rupiah</option></select></div><div className="settings-row"><div><b>Mode pembayaran</b><small>Integrasi gateway belum diaktifkan.</small></div><span className="order-status menunggu">Belum dikonfigurasi</span></div><button className="btn-primary" onClick={() => notify('Pengaturan demo. Simpan permanen akan diaktifkan pada tahap berikutnya.')}>Simpan perubahan</button></section>;
}

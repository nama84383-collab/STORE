require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 4000;
const SECRET = process.env.JWT_SECRET || 'dev-only-change-this-secret-before-deploying';
const DB = path.join(__dirname, '..', 'data', 'store.json');
app.use(cors({ origin: true }));
app.use(express.json({ limit: '1mb' }));

const seed = {
  users: [{ id: 1, name: 'Administrator', email: 'admin@netstore.local', password: bcrypt.hashSync('Admin12345!', 10), role: 'admin' }],
  products: [
    { id: 1, name: 'VPS NAT Starter', category: 'VPS', description: 'VPS NAT untuk kebutuhan ringan dan lab.', price: 15000, stock: 50, status: 'Aktif', icon: 'server' },
    { id: 2, name: 'VPN MikroTik', category: 'Network', description: 'Layanan VPN untuk koneksi jaringan.', price: 10000, stock: 100, status: 'Aktif', icon: 'network' },
    { id: 3, name: 'Pterodactyl Panel', category: 'Panel', description: 'Panel manajemen server game.', price: 25000, stock: 30, status: 'Aktif', icon: 'layers' },
    { id: 4, name: 'Mikhmon Setup', category: 'Network', description: 'Bantuan setup dan konfigurasi Mikhmon.', price: 20000, stock: 20, status: 'Aktif', icon: 'settings' },
    { id: 5, name: 'Masa Aktif Nokos', category: 'Digital', description: 'Produk digital, ketersediaan mengikuti stok.', price: 12000, stock: 15, status: 'Aktif', icon: 'smartphone' },
    { id: 6, name: 'VPS NAT Pro', category: 'VPS', description: 'Paket VPS NAT dengan resource lebih besar.', price: 35000, stock: 25, status: 'Aktif', icon: 'cpu' }
  ],
  orders: [
    { id: 1001, customer: 'Rizky', product: 'VPS NAT Starter', amount: 15000, status: 'Selesai', date: new Date().toISOString() },
    { id: 1002, customer: 'Dimas', product: 'VPN MikroTik', amount: 10000, status: 'Menunggu', date: new Date().toISOString() },
    { id: 1003, customer: 'Andi', product: 'Pterodactyl Panel', amount: 25000, status: 'Diproses', date: new Date().toISOString() }
  ],
  settings: { storeName: 'NETSTORE', currency: 'IDR' }
};
function readDB() {
  if (!fs.existsSync(DB)) fs.writeFileSync(DB, JSON.stringify(seed, null, 2));
  return JSON.parse(fs.readFileSync(DB, 'utf8'));
}
function writeDB(data) { fs.writeFileSync(DB, JSON.stringify(data, null, 2)); }
function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  try { req.user = jwt.verify(token, SECRET); next(); }
  catch { res.status(401).json({ message: 'Silakan login kembali.' }); }
}
function admin(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Akses admin diperlukan.' });
  next();
}

app.get('/api/health', (req, res) => res.json({ ok: true, app: 'NETSTORE API' }));

// PayListen sends Android payment-notification signals. This endpoint records
// them for reconciliation; a notification alone NEVER confirms an order or credits a wallet.
function safeTokenEqual(received, expected) {
  if (typeof received !== 'string' || typeof expected !== 'string' || !received || !expected) return false;
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
app.post('/api/webhooks/paylisten', (req, res) => {
  const expected = process.env.PAYLISTEN_WEBHOOK_TOKEN;
  const received = req.get('x-paylisten-token') || req.get('authorization')?.replace(/^Bearer\\s+/i, '');
  if (!expected || !safeTokenEqual(received, expected)) {
    return res.status(401).json({ ok: false, message: 'Webhook token tidak valid.' });
  }

  const payload = req.body || {};
  const amountText = String(payload.nominal ?? payload.amount ?? '').replace(/[^0-9]/g, '');
  const amount = Number(amountText);
  if (!amountText || !Number.isSafeInteger(amount) || amount <= 0) {
    return res.status(400).json({ ok: false, message: 'Nominal pembayaran tidak valid.' });
  }
  const message = String(payload.message || '').slice(0, 1000);
  const explicitKey = req.get('x-idempotency-key') || payload.event_id;
  const fingerprintInput = JSON.stringify({
    nominal: amount,
    message,
    ts: payload.ts ?? payload.timestamp ?? null
  });
  const eventKey = String(explicitKey || crypto.createHash('sha256').update(fingerprintInput).digest('hex'));

  const db = readDB();
  db.paylistenNotifications = Array.isArray(db.paylistenNotifications) ? db.paylistenNotifications : [];
  const duplicate = db.paylistenNotifications.find(item => item.eventKey === eventKey);
  if (duplicate) {
    return res.status(200).json({ ok: true, duplicate: true, notificationId: duplicate.id, status: duplicate.status });
  }

  const notification = {
    id: Date.now() + Math.floor(Math.random() * 1000),
    eventKey,
    amount,
    message,
    receivedAt: new Date().toISOString(),
    status: 'PERLU_VERIFIKASI',
    matchedOrderId: null,
    source: 'PayListen'
  };
  db.paylistenNotifications.push(notification);
  writeDB(db);
  return res.status(202).json({
    ok: true,
    accepted: true,
    notificationId: notification.id,
    status: notification.status,
    message: 'Notifikasi dicatat. Verifikasi transaksi melalui payment gateway/bank sebelum menyelesaikan pesanan atau menambah saldo.'
  });
});

app.get('/api/paylisten/notifications', auth, admin, (req, res) => {
  const db = readDB();
  const items = Array.isArray(db.paylistenNotifications) ? db.paylistenNotifications : [];
  res.json(items.slice().reverse().slice(0, 100));
});
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  const db = readDB();
  const user = db.users.find(u => u.email.toLowerCase() === String(email || '').toLowerCase());
  if (!user || !bcrypt.compareSync(String(password || ''), user.password)) return res.status(401).json({ message: 'Email atau password salah.' });
  const token = jwt.sign({ id: user.id, name: user.name, email: user.email, role: user.role }, SECRET, { expiresIn: '8h' });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});
app.get('/api/auth/me', auth, (req, res) => res.json({ user: req.user }));
app.get('/api/dashboard', auth, (req, res) => {
  const db = readDB();
  const revenue = db.orders.filter(o => o.status === 'Selesai').reduce((a, o) => a + o.amount, 0);
  res.json({ products: db.products.length, orders: db.orders.length, customers: Math.max(12, db.users.length - 1), revenue, ordersList: db.orders.slice().reverse().slice(0, 8) });
});
app.get('/api/products', auth, (req, res) => res.json(readDB().products));
app.post('/api/products', auth, admin, (req, res) => {
  const { name, category, description, price, stock } = req.body || {};
  if (!name || !category || !Number.isFinite(Number(price))) return res.status(400).json({ message: 'Nama, kategori, dan harga wajib diisi.' });
  const db = readDB(); const item = { id: Date.now(), name, category, description: description || '', price: Number(price), stock: Number(stock || 0), status: 'Aktif' };
  db.products.push(item); writeDB(db); res.status(201).json(item);
});
app.put('/api/products/:id', auth, admin, (req, res) => {
  const db = readDB(); const item = db.products.find(p => p.id === Number(req.params.id));
  if (!item) return res.status(404).json({ message: 'Produk tidak ditemukan.' });
  Object.assign(item, req.body, { id: item.id }); writeDB(db); res.json(item);
});
app.delete('/api/products/:id', auth, admin, (req, res) => {
  const db = readDB(); db.products = db.products.filter(p => p.id !== Number(req.params.id)); writeDB(db); res.json({ ok: true });
});
app.get('/api/orders', auth, (req, res) => res.json(readDB().orders.slice().reverse()));
app.post('/api/orders', auth, (req, res) => {
  const { productId, customer } = req.body || {}; const db = readDB();
  const p = db.products.find(x => x.id === Number(productId));
  if (!p) return res.status(404).json({ message: 'Produk tidak ditemukan.' });
  const order = { id: Date.now(), customer: customer || req.user.name, product: p.name, amount: p.price, status: 'Menunggu', date: new Date().toISOString() };
  db.orders.push(order); writeDB(db); res.status(201).json(order);
});
app.patch('/api/orders/:id', auth, admin, (req, res) => {
  const db = readDB(); const order = db.orders.find(o => o.id === Number(req.params.id));
  if (!order) return res.status(404).json({ message: 'Pesanan tidak ditemukan.' });
  if (!['Menunggu', 'Diproses', 'Selesai', 'Dibatalkan'].includes(req.body.status)) return res.status(400).json({ message: 'Status tidak valid.' });
  order.status = req.body.status; writeDB(db); res.json(order);
});
app.get('/api/settings', auth, (req, res) => res.json(readDB().settings));
app.put('/api/settings', auth, admin, (req, res) => {
  const db = readDB(); db.settings = { ...db.settings, ...req.body }; writeDB(db); res.json(db.settings);
});
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}
app.use((err, req, res, next) => { console.error(err); res.status(500).json({ message: 'Terjadi kesalahan server.' }); });
app.listen(PORT, () => console.log(`NETSTORE API berjalan di http://localhost:${PORT}`));

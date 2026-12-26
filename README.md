# NETSTORE — Windows Starter

Dashboard marketplace layanan digital dengan UI dark-modern, animasi CSS, React/Vite, Express API, dan penyimpanan JSON lokal.

## Persyaratan
- Windows 10/11
- Node.js LTS (disarankan Node 20 atau 22)
- Internet saat pertama kali menjalankan `npm install`

## Cara menjalankan (CMD)
1. Ekstrak ZIP ke folder, misalnya `D:\netstore`.
2. Buka CMD di folder tersebut.
3. Jalankan:

```cmd
npm install
copy .env.example .env
notepad .env
```

Ganti `JWT_SECRET` di `.env` dengan string acak panjang minimal 32 karakter. Simpan.
Lalu jalankan:

```cmd
npm run dev
```

Buka:
- Frontend: http://localhost:5173
- API health: http://localhost:4000/api/health

Login demo awal:
- Email: `admin@netstore.local`
- Password: `Admin12345!`

Untuk mode satu proses setelah build:
```cmd
npm run build
npm start
```
Mode produksi akan menyajikan hasil build dari folder `dist` melalui Express pada http://localhost:4000.

## Fitur yang sudah ada
- Login admin menggunakan JWT
- Dashboard statistik dan grafik contoh
- CRUD tambah dan hapus produk
- Daftar pesanan dan ubah status
- Ringkasan transaksi
- Halaman integrasi Proxmox, MikroTik, QRIS, WhatsApp, Pterodactyl (status placeholder)
- Pengaturan toko demo
- Data tersimpan di `data/store.json`

## Penting sebelum dipakai online
Ini starter pengembangan, belum sistem produksi:
- Ganti kredensial demo dan `JWT_SECRET`.
- Tambahkan rate limit, validasi skema menyeluruh, CSRF bila memakai cookie, audit log, dan HTTPS.
- Jangan menyimpan token/kredensial API provider di frontend.
- JSON file tidak cocok untuk banyak pengguna/instance; migrasikan ke PostgreSQL/MySQL.
- Tambahkan role user/reseller, registrasi, reset password, dan manajemen pelanggan.
- QRIS belum terhubung ke payment gateway; buat webhook signature verification.
- Proxmox/MikroTik/Pterodactyl/WhatsApp belum melakukan provisioning sungguhan. Tambahkan adapter backend dan uji di lab terlebih dahulu.
- Data dashboard chart saat ini ilustrasi; statistik ringkas berasal dari data lokal.

## Struktur
```
netstore/
  client/       React UI
  server/       Express REST API
  data/         JSON database (dibuat otomatis)
  package.json
  vite.config.js
  .env.example
```

## Integrasi PayListen (penerimaan notifikasi)

Endpoint webhook:
`POST /api/webhooks/paylisten`

Konfigurasi server:
- Tambahkan `PAYLISTEN_WEBHOOK_TOKEN` pada file `.env` dengan token acak panjang.
- Di aplikasi PayListen, atur URL ke `https://DOMAIN-KAMU/api/webhooks/paylisten`.
- Kirim token yang sama pada header `X-PayListen-Token`.
- Payload yang didukung: `{ "nominal": "12500", "message": "..." }`; alias `amount` juga diterima.
- Opsional: kirim `X-Idempotency-Key` atau `event_id` agar pengiriman ulang event yang sama tidak tercatat dua kali.

Endpoint memvalidasi token, nominal, dan duplikasi lalu menyimpan notifikasi dengan status `PERLU_VERIFIKASI`. Admin dapat melihat 100 notifikasi terakhir melalui `GET /api/paylisten/notifications` dengan JWT admin.

**Penting:** notifikasi Android PayListen hanya sinyal awal, bukan bukti pembayaran. Fitur ini tidak otomatis menandai order lunas atau menambah saldo. Cocokkan transaksi melalui API/webhook resmi payment gateway/bank sebelum melakukan kredit saldo. Gunakan HTTPS dan jangan menaruh token di frontend.

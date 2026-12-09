# Panduan diehardadidasfan

Situs katalog statis: data produk dibaca dari Google Sheets, tombol kontak membuka WhatsApp.

## Isi file

| File | Fungsi |
|---|---|
| `config.js` | **Satu-satunya file yang perlu Anda ubah**: nama toko, nomor WA, link Google Sheets |
| `data/produk-contoh.csv` | Data contoh, sekaligus template untuk di-import ke Google Sheets |
| `index.html`, `styles.css`, `app.js` | Tampilan dan logika situs |

## 1. Ganti nama toko & nomor WhatsApp

Buka `config.js`, ubah:

```js
nama: "diehardadidasfan",       // ganti kapan saja
whatsapp: "6281234567890",      // 62 + nomor tanpa 0 di depan
```

## 2. Siapkan Google Sheets

1. Buka Google Sheets → **File → Import → Upload** → pilih `data/produk-contoh.csv` → *Replace spreadsheet*.
2. Hapus baris contoh, isi dengan produk Anda. Kolomnya:

| Kolom | Isi | Contoh |
|---|---|---|
| `kode` | Kode unik, dipakai di pesan WA dan link | `SH-021` |
| `kategori` | `Sepatu` atau `Jaket` | `Sepatu` |
| `brand` | Nama brand | `adidas` |
| `nama` | Nama produk | `Samba OG Cloud White` |
| `size` | Ukuran | `42 2/3` atau `L` |
| `kondisi` | Angka 1–10 | `9` |
| `harga` | Angka saja, tanpa titik | `1350000` |
| `status` | `tersedia`, `dipesan`, atau `terjual` | `tersedia` |
| `foto` | Link foto, pisahkan dengan `\|` bila lebih dari satu | `https://...jpg \| https://...jpg` |
| `catatan` | Minus, kelengkapan, dll. | `Box ada, insole bersih` |
| `tanggal` | Tanggal barang dipajang (hari/bulan/tahun). Barang diberi tanda **Baru** selama 7 hari | `09/12/2026` |

> Kolom `tanggal` boleh ditambahkan di paling kanan Sheet Anda. Barang tanpa tanggal tetap tampil, hanya tanpa tanda Baru. Lama tanda Baru bisa diubah lewat `hariBaru` di `config.js`.
>
> Urutan "Terbaru" mengikuti urutan baris: **tambahkan produk baru di baris paling bawah**.
> Barang terjual cukup diubah statusnya menjadi `terjual`, jangan dihapus. Barang tetap tampil dengan stempel merah (bagus sebagai bukti toko aktif), dan pengunjung bisa menyembunyikannya.

3. **File → Bagikan → Publikasikan ke web** → pilih sheet-nya → format **Nilai yang dipisahkan koma (.csv)** → Publikasikan → salin link.
4. Tempel link itu di `config.js`:

```js
sheetCsvUrl: "https://docs.google.com/spreadsheets/d/e/.../pub?output=csv",
```

Setelah ini, **setiap perubahan di Sheets otomatis muncul di web** (jeda sekitar 1–5 menit karena cache Google). Tidak perlu mengubah kode lagi.

## 3. Foto produk

Pilihan paling mudah: **Google Drive**.

1. Upload foto ke satu folder Drive.
2. Klik kanan folder → Bagikan → **Siapa saja yang memiliki link** (Viewer).
3. Klik kanan foto → Salin link → tempel ke kolom `foto`. Situs otomatis mengubah link Drive menjadi gambar.

Tips: foto produk di latar putih/polos, rasio persegi, lebar sekitar 1200px. Foto pertama tampil di kartu; foto kedua muncul saat kursor diarahkan ke kartu.

### Cara yang lebih andal: folder `foto/` di repo

Google Drive bukan layanan hosting gambar. Saat banyak foto diminta bersamaan, Drive kadang menolak sebagian. Situs sudah otomatis mencoba lagi, tapi untuk 100+ produk cara ini lebih stabil:

1. Di GitHub, buka repo → **Add file → Upload files** → seret foto ke sana, dan ketik `foto/` di depan nama file agar masuk folder `foto`.
2. Beri nama yang mudah, mis. `sh-001-1.jpg`, `sh-001-2.jpg`.
3. Di kolom `foto` cukup tulis nama file-nya: `sh-001-1.jpg | sh-001-2.jpg`.

Link Drive dan nama file boleh dicampur di Sheet yang sama.

## 4. Online gratis dengan GitHub Pages

1. Di GitHub, buka repo → **Settings → Pages**.
2. *Source*: **Deploy from a branch** → pilih branch (mis. `main`) dan folder `/ (root)` → Save.
3. Tunggu 1–2 menit. Situs tampil di `https://yudisain81.github.io/website-diehardadidasfan/`.

Domain sendiri bisa dipasang belakangan di halaman yang sama (kolom *Custom domain*).

## Fitur

- Filter kategori, brand, size, harga; urutkan berdasarkan harga atau kondisi; pencarian.
- Tampil 24 produk, lalu tombol "Tampilkan lagi" (aman untuk 100+ produk).
- Setiap barang punya link sendiri (`.../#SH-001`), jadi bisa dibagikan ke status WA atau Instagram.
- Tombol WA mengirim pesan berisi nama, size, kode, harga, dan link barang.

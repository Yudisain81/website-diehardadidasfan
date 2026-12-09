// =====================================================================
//  PENGATURAN TOKO — cukup ubah file ini, tidak perlu menyentuh file lain
// =====================================================================
window.TOKO = {
  // Nama toko. Ganti kapan saja, semua tampilan ikut berubah.
  nama: "diehardadidasfan",

  // Kalimat singkat di bawah nama toko.
  tagline: "Sepatu adidas dan jaket Stone Island bekas pakai, dicek satu per satu sebelum dipajang.",

  // Nomor WhatsApp penjual, format internasional tanpa "+" dan tanpa spasi.
  // Contoh: 6281234567890
  whatsapp: "6281234567890",

  // Link CSV dari Google Sheets (File → Bagikan → Publikasikan ke web → CSV).
  // Kosongkan ("") untuk memakai data contoh di data/produk-contoh.csv.
  sheetCsvUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vR4w4ZBSiQHKGn2LNbWKtIDIpcUvUnLE7xhheNMhx74lKAZvPRloStnA3hl2BqvamST9Dcv2FTTF6yr/pub?gid=288841547&single=true&output=csv",

  // Berapa produk yang tampil sebelum tombol "Tampilkan lagi".
  perHalaman: 24,

  // Barang diberi tanda "Baru" selama berapa hari sejak tanggal di kolom `tanggal`.
  hariBaru: 7,

  // Template pesan WhatsApp. {nama}, {size}, {kode}, {harga}, {link} akan diisi otomatis.
  pesanWA:
    "Halo, saya tertarik dengan {nama} (size {size}, kode {kode}, {harga}). Apakah masih tersedia?\n{link}",
};

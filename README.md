# Log Viewer

Web tool untuk membuat log mentah lebih mudah dibaca dan dianalisa. Semua diproses di browser (client-side); tidak ada backend dan log tidak dikirim ke mana-mana.

## Tujuan

Mempercepat troubleshooting dari log aplikasi (mis. Spring Boot): menemukan akar masalah tanpa harus membaca baris log mentah yang panjang, ter-escape, atau berselang-seling antar thread.

## Fungsi

- **Konversi log voucher** - log berformat `__CONTENT__: ... Hide` diubah menjadi JSON rapi dan tabel voucher (`msisdn`, tipe, harga, efektif, kedaluwarsa, saldo).
- **Dump log bernomor** - mendukung format `nomor / timestamp / __CONTENT__:...`:
  - timeline diurutkan menurut timestamp, jadi alur antar thread terbaca kronologis;
  - fragmen JSON multi-baris digabung menjadi satu blok utuh;
  - stack trace dilipat menjadi satu baris collapsible;
  - blok JSON duplikat ditandai dan terlipat.
- **Payload terstruktur** - JSON tertanam di dalam pesan (termasuk yang kutipnya ter-escape) diekstrak dan ditampilkan key/value.
- **Filter & pencarian** - cari teks, filter level (INFO/WARN/ERROR/DEBUG), kategori (SOA, HTTP, SQL, KPI, Callback, Publish), thread, dan filter lambat (gap waktu ≥ 500 ms / 1 s / 5 s).
- **Grouping** - kelompokkan timeline per Request ID atau MSISDN.
- **Ringkasan transaksi** - request ID, MSISDN, tipe voucher, harga, response, status, dan durasi per transaksi.
- **Panel HTTP calls** - endpoint, status, dan durasi tiap panggilan HTTP.
- **Analisa error** - ringkasan error per pesan dengan hitungan, konteks 8 baris sebelum error, navigasi antar masalah (tombol atau shortcut `n`/`p`).
- **Delta waktu** - selisih waktu antar entri untuk menemukan titik lambat.
- **Tampilan** - tema terang/gelap, bahasa Indonesia/Inggris, wrap JSON, copy, dan panel log mentah bisa disembunyikan.

## Catatan

- Input terakhir disimpan di `localStorage` browser, jadi refresh tidak menghapus log yang sedang dianalisa. Data tetap lokal di perangkat Anda.
- Mendukung satu log per input.

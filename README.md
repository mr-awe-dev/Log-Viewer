# Log Viewer

Web tool untuk membuat log mentah lebih mudah dibaca dan dianalisa. Semua diproses di browser (client-side); tidak ada backend dan log tidak dikirim ke mana-mana.

<details>
<summary><strong>English</strong> (click to expand)</summary>

<br />

Web tool that makes raw logs easier to read and analyze. Everything runs in the browser (client-side); there is no backend and logs are never sent anywhere.

## Purpose

Speed up troubleshooting from application logs (e.g. Spring Boot): find the root cause without reading long, escaped, or thread-interleaved raw log lines.

## Features

- **Voucher log conversion** - logs in the `__CONTENT__: ... Hide` format become clean JSON plus a voucher table (`msisdn`, type, price, effective, expiry, balance).
- **Numbered log dumps** - supports the `number / timestamp / __CONTENT__:...` format:
  - the timeline is sorted by timestamp, so cross-thread flow reads chronologically;
  - multi-line JSON fragments are merged into one block;
  - stack traces are folded into one collapsible row;
  - duplicate JSON blocks are marked and collapsed.
- **Structured payloads** - embedded JSON inside messages (including escaped quotes) is extracted and shown as key/value.
- **Filters & search** - text search, level (INFO/WARN/ERROR/DEBUG), category (SOA, HTTP, SQL, KPI, Callback, Publish), thread, and slow-gap filters (≥ 500 ms / 1 s / 5 s).
- **Grouping** - group the timeline by Request ID or MSISDN.
- **Transaction summary** - request ID, MSISDN, voucher type, price, response, status, and duration per transaction.
- **HTTP calls panel** - endpoint, status, and duration of each HTTP call.
- **Error analysis** - grouped error messages with counts, 8 lines of context before each error, and navigation between problems (buttons or `n`/`p` shortcuts).
- **Time deltas** - time between entries to spot slow points.
- **Display** - light/dark theme, Indonesian/English language, JSON wrap, copy, and the raw log panel can be hidden.

## Notes

- The last input is kept in browser `localStorage`, so a refresh does not lose the log being analyzed. Data stays on your device.
- One log per input.

</details>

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

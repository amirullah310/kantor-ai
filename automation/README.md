# Otomatisasi Sasa (Fase 3) — Google Apps Script

Baris di Sheets dengan Status **Riset** → Gemini API menulis **Script, Prompt Flow, Caption** → Status jadi **Script**.
Catatan untuk Vino ditaruh sebagai *note* di sel Prompt Flow. Berjalan di dalam Google Sheets: gratis, tanpa server.

## Pasang (sekali saja, ±5 menit)

1. Buka Google Sheets **Kantor AI** → menu **Ekstensi → Apps Script**.
2. Hapus isi `Code.gs` bawaan, lalu salin **seluruh** isi [`apps-script/Code.gs`](apps-script/Code.gs) ke sana → klik 💾 Simpan.
3. Kembali ke tab Sheets, muat ulang halaman. Muncul menu **Kantor AI**.
4. **Kantor AI → Atur Gemini API key** → tempel key → OK.
   Pertama kali, Google minta izin: *Tinjau izin → pilih akun → Advanced/Lanjutan → Buka (tidak aman) → Izinkan*. Ini wajar untuk script buatan sendiri.

## Pakai

| Menu | Fungsi |
|---|---|
| Buat script untuk baris terpilih | Klik sel di baris produk, lalu jalankan. |
| Proses semua baris "Riset" | Semua baris Riset yang kolom Script-nya masih kosong (maks 5 per jalan). |
| Aktifkan otomatis tiap jam | Proses di atas berjalan sendiri tiap jam, walau Sheets ditutup. |
| Matikan otomatis | Hentikan yang tiap jam. |

Syarat baris: kolom **Produk** dan **Keunggulan** terisi. Baris yang sudah punya Script tidak ditimpa (kecuali lewat "baris terpilih").

**Tetap review hasilnya** sebelum Vino membuat video. Status "Script" artinya draft sudah ada, bukan sudah disetujui.

## Catatan

- Model default `gemini-flash-latest` (alias yang selalu menunjuk model Flash terbaru). Untuk ganti: Apps Script → ⚙️ Project Settings → Script Properties → tambah `GEMINI_MODEL`.
- Key tersimpan di Script Properties: bisa dilihat orang yang punya akses **edit** ke Sheets ini. Jangan beri akses edit ke orang lain.
- Kuota tier gratis Gemini API terbatas dan bisa berubah. Kalau muncul error 429, tunggu lalu jalankan lagi.
- Mengubah instruksi: edit `prompts/gem-script-affiliate.md` → `node automation/build-apps-script.mjs` → salin ulang `Code.gs`.
- Sheets "Kantor AI" yang sudah dibuat terhubung lewat clasp (`apps-script/.clasp.json`, akun yang login di clasp). Update kode tanpa salin manual: `node automation/build-apps-script.mjs` lalu `cd automation/apps-script && clasp push --force`.
- Tes key & prompt dari laptop: `node automation/test-gemini.mjs` (membaca `.env`).

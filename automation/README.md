# Otomatisasi agent (Fase 3) — Google Apps Script

Berjalan di dalam Google Sheets: gratis, tanpa server.

```
📥 Impor (Sheets lain) ─┐
isi manual ─────────────┴→ baris Status "Riset"
   → Raka (Gemini membaca Foto Produk): Harga, Komisi, Terjual, Keunggulan, Target Pembeli
   → Sasa (Gemini, alur storyboard UGC): VO (kolom Script), Prompt Storyboard, Prompt Flow (I2V Omni Flash), Caption → Status "Script"
   → Vino (manual di Google Flow): foto produk + Prompt Storyboard → gambar grid 2x2 → gambar grid + Prompt Flow → video 10 detik ber-VO
```

Instruksi Sasa sekarang dari `prompts/gem-storyboard-ugc.md` (blok 10 detik = 4 scene). Breakdown scene ada di *note* sel Script; catatan untuk Vino + link foto di *note* sel Prompt Flow. Gambar storyboard tidak dibuat otomatis: model gambar Gemini API tidak tersedia di tier gratis, jadi dibuat di Google Flow (kredit Pro). Catatan Raka (skor video, peringatan produk KW) ada di *note* sel Keunggulan.

## Pasang (sekali saja, ±5 menit)

1. Buka Google Sheets **Kantor AI** → menu **Ekstensi → Apps Script**.
2. Hapus isi `Code.gs` bawaan, lalu salin **seluruh** isi [`apps-script/Code.gs`](apps-script/Code.gs) ke sana → klik 💾 Simpan.
3. Kembali ke tab Sheets, muat ulang halaman. Muncul menu **Kantor AI**.
4. **Kantor AI → Atur Gemini API key** → tempel key → OK.
   Pertama kali, Google minta izin: *Tinjau izin → pilih akun → Advanced/Lanjutan → Buka (tidak aman) → Izinkan*. Ini wajar untuk script buatan sendiri.

## Pakai

| Menu | Fungsi |
|---|---|
| ▶ Mulai di sini | Setup awal; juga menyisipkan kolom baru tanpa menghapus data. |
| 📥 Impor riset dari Sheets lain | Tempel link Sheets sumber (kolom Keyword, Product Title, Affiliate Link, Screenshot Link, Collected Timestamp dikenali). Duplikat dilewati, ID `vidNNN` dibuat otomatis, Link diberi warna kuning untuk dicek. |
| 🤖 Jalankan semua agent | Raka lalu Sasa untuk semua baris Riset yang belum punya script (maks 8 panggilan Gemini per jalan, jeda 6 detik). |
| Raka: lengkapi data dari foto | Baris terpilih saja (menimpa isi lama). |
| Sasa: buat script | Baris terpilih saja (Raka dijalankan dulu kalau Keunggulan kosong). |
| Aktifkan otomatis tiap jam | "Jalankan semua agent" berjalan sendiri tiap jam, walau Sheets ditutup. |
| Matikan otomatis | Hentikan yang tiap jam. |

Syarat baris: kolom **Produk** terisi, dan **Keunggulan** atau **Foto Produk** terisi. Baris yang sudah punya Script tidak ditimpa (kecuali lewat "baris terpilih").

**Tetap review hasilnya** sebelum Vino membuat video. Status "Script" artinya draft sudah ada, bukan sudah disetujui.

## Catatan

- Link affiliate hasil impor bisa jadi milik akun orang lain: komisinya masuk ke pemilik link. Buat ulang lewat Custom Link akunmu sebelum posting.
- Model default `gemini-3.8-flash`, cadangan `gemini-flash-latest` lalu `gemini-flash-lite-latest` kalau sedang penuh/kuota habis. Untuk ganti: Apps Script → ⚙️ Project Settings → Script Properties → tambah `GEMINI_MODEL`.
- Key tersimpan di Script Properties: bisa dilihat orang yang punya akses **edit** ke Sheets ini. Jangan beri akses edit ke orang lain.
- Kuota tier gratis Gemini API terbatas dan bisa berubah. Kalau muncul error 429, tunggu lalu jalankan lagi.
- Mengubah instruksi: edit `prompts/gem-script-affiliate.md` → `node automation/build-apps-script.mjs` → salin ulang `Code.gs`.
- Sheets "Kantor AI" yang sudah dibuat terhubung lewat clasp (`apps-script/.clasp.json`, akun yang login di clasp). Update kode tanpa salin manual: `node automation/build-apps-script.mjs` lalu `cd automation/apps-script && clasp push --force`.
- Tes key & prompt dari laptop: `node automation/test-gemini.mjs` (membaca `.env`).

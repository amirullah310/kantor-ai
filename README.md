# Kantor AI Affiliate

Tim 4 agent AI + 1 manajer untuk Shopee Affiliate lewat video pendek. Brief lengkap: [CLAUDE.md](CLAUDE.md).

## Isi folder

| Path | Isi |
|---|---|
| `prompts/gem-riset-produk.md` | Instruksi Gem "Riset Produk" (Raka) |
| `prompts/gem-script-affiliate.md` | Instruksi Gem "Script Affiliate" (Sasa) |
| `sheets/template.csv` | Header Google Sheets "Kantor AI" |
| `sheets/README.md` | Cara impor template + arti tiap Status |
| `dashboard/` | Dashboard "Kantor 3D" (`index.html`, `app.js`, `scene.js`, `sheets.js`, `config.js`) |

## Mulai (urutan)

1. **Sheets:** impor `sheets/template.csv` ke Google Sheets, beri nama *Kantor AI* (lihat `sheets/README.md`).
2. **Drive:** buat folder `/Foto Produk` dan `/Siap Posting`.
3. **Gem:** buat 2 Gem di Gemini dari file di `prompts/`.
4. **Dashboard:** buka `dashboard/index.html` di browser (klik dua kali sudah cukup; butuh internet untuk Three.js dan font).
5. **Hubungkan Sheets ke dashboard:** di Sheets, *File → Bagikan → Publikasikan ke web* → pilih sheet → **CSV** → salin link → tempel di panel *Ringkasan → Sumber data* → *Hubungkan*. Atau isi `sheetCsvUrl` di `dashboard/config.js`.
   - ⚠️ Link publikasi bisa dibaca siapa pun yang memegang link-nya (termasuk link affiliate & komisi). Jangan disebar.
   - Alternatif tanpa publikasi: *File → Download → CSV*, lalu pilih file itu di dashboard (perlu diulang tiap mau update).

## Cara dashboard menghitung

- Angka HUD = jumlah baris per **Status** (kumulatif): diriset = semua baris valid, script = Script ke atas, video jadi = Video ke atas, tayang = Tayang.
- Log kerja = 3 baris paling bawah di Sheets (tanggal tampil kalau *Tgl Tayang* diisi).
- Data dimuat ulang tiap 5 menit (ubah di `config.js`).
- Checklist setup tersimpan di browser (localStorage `kantorAI`), kompatibel dengan data dari versi artifact lama di browser yang sama.
- Tanpa Sheets, dashboard memakai catatan manual (+1/−1) seperti versi lama.

## Tes

```
node dashboard/test/sheets.test.js
```

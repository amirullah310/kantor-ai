# Template Google Sheets "Kantor AI"

1. Buka sheets.google.com → **File → Impor → Upload** → pilih `template.csv` → *Ganti spreadsheet*. Beri nama file **Kantor AI**.
2. Bekukan baris 1 (**Lihat → Bekukan → 1 baris**).
3. Kolom **Status**: pilih seluruh kolom Status → **Data → Validasi data → Dropdown** dengan pilihan:
   `Riset`, `Script`, `Video`, `Siap Posting`, `Tayang`
4. Kolom **Tgl Tayang**: format tanggal `27/11/2026` (Format → Angka → Tanggal).
5. Kolom **Klik** dan **Komisi Didapat**: isi angka saja (contoh `12500`, tanpa "Rp" juga boleh).

## Kolom

| Kolom | Diisi oleh |
|---|---|
| ID, Sub_id | otomatis saat impor (`vid001`, `vid002`, …) atau manual |
| Keyword | Raka / impor: kata kunci pencarian |
| Produk, Link, Foto Produk, Tgl Riset | Raka / impor (Foto Produk = link gambar di Drive) |
| Harga, Komisi, Terjual, Keunggulan, Target Pembeli | Raka (Gemini membaca Foto Produk) atau manual |
| Script (= VO 10 detik), Prompt Storyboard, Prompt Flow (I2V Omni Flash), Caption | Sasa (Gemini) |
| Link Video | Vino |
| Tgl Tayang, Klik, Komisi Didapat | Putri |

> Sheets yang sudah ada tidak perlu dibuat ulang: **Kantor AI → Mulai di sini** menyisipkan kolom yang belum ada tanpa menghapus data.

## Arti Status (dipakai dashboard)

Status = tahap terakhir yang **sudah selesai** untuk baris itu.

| Status | Diisi oleh | Artinya |
|---|---|---|
| Riset | Raka | Produk, harga, komisi, keunggulan, link + sub_id sudah lengkap |
| Script | Sasa | Script, Prompt Flow, Caption sudah ada |
| Video | Vino | Video final sudah di Drive, Link Video sudah diisi |
| Siap Posting | Manajer | Video sudah direview dan disetujui |
| Tayang | Putri | Sudah tayang di Shopee Video, Tgl Tayang diisi |

Dashboard menghitung secara kumulatif: *produk diriset* = semua baris berstatus valid, *script* = Script ke atas, *video jadi* = Video ke atas, *video tayang* = Tayang.

## Struktur Drive

```
/Foto Produk/vid001, vid002, ...
/Siap Posting/vid001, vid002, ...
```

# Kantor AI Affiliate — Project Brief

> Taruh file ini di root folder project sebagai `CLAUDE.md`. Claude Code akan otomatis membacanya sebagai konteks.
> Bahasa kerja: **Bahasa Indonesia**. Semua UI, komentar untuk user, dan dokumen ditulis dalam Bahasa Indonesia.

---

## 1. Ringkasan

"Kantor AI" adalah tim 4 agent AI (plus 1 manajer manusia) yang menjalankan bisnis **Shopee Affiliate** lewat video pendek:

1. **Raka – Riset & Link**: cari produk berkomisi tinggi, buat link affiliate.
2. **Sasa – Penulis Script**: tulis script video, prompt visual Flow, caption.
3. **Vino – Pembuat Video**: buat video di **Google Flow** (Veo) dari foto produk asli.
4. **Putri – Posting**: upload ke **Shopee Video**, catat hasil.
5. **Kamu – Manajer** (manusia): setup akun, review hasil sebelum tayang, evaluasi mingguan.

Semua serah-terima pekerjaan lewat **Google Sheets** (papan kerja) dan **Google Drive** (gudang foto/video).

**Prinsip utama**
- Biaya tambahan Rp0 di fase awal: pemilik sudah punya **Gemini Pro (Google AI Pro)**.
- Jalankan **manual/semi-manual dulu 2–4 minggu** sampai SOP stabil, baru otomatisasi.
- **Keamanan akun Shopee nomor satu**: posting tetap manual dan tidak pakai bot upload massal.
- Dashboard/kantor **hanya menampilkan data nyata**, tanpa angka simulasi.

---

## 2. Alur kerja

```
Raka (riset+link) → Sheets → Sasa (script) → Sheets → Vino (video Flow) → Drive /Siap Posting
      → Manajer (review) → Putri (posting Shopee) → Sheets status "Tayang" + klik/komisi per sub_id
```

Status baris di Sheets: **Riset → Script → Video → Siap Posting → Tayang**

### Jadwal harian (±1 jam kerja nyata untuk 1–2 video)
| Jam | Siapa | Tugas |
|---|---|---|
| 07.00–09.00 | Raka | Riset 2 produk, buat link + sub_id, isi Sheets |
| 09.00–10.30 | Sasa | Script + prompt Flow + caption |
| 11.00–15.00 | Vino | Generate video di Flow (pakai kredit harian dulu), edit CapCut |
| 15.00–18.00 | Manajer | Review script & video |
| 19.00–21.00 | Putri | Posting di jam ramai |
| 21.00–22.00 | Raka | Rekap klik/komisi per sub_id di Sheets |

---

## 3. Detail tiap agent

### Raka — Riset & Link (Agent 1)
- **Alat:** Shopee Affiliate Portal (affiliate.shopee.co.id), Custom Link / batch link, Gem "Riset Produk" di Gemini.
- **Input:** kategori/ide produk.
- **Output ke Sheets:** nama produk, harga, komisi, 3 keunggulan, target pembeli, link affiliate, sub_id (format `vid001`, `vid002`, …), foto produk disimpan ke Drive `/Foto Produk`.
- **Nanti:** Shopee Affiliate **Open API** (GraphQL, butuh persetujuan) untuk cari produk + komisi + generate short link otomatis.

### Sasa — Penulis Script (Agent 2)
- **Alat:** Gem "Script Affiliate" di Gemini Pro.
- **Input:** data produk dari Sheets.
- **Output:**
  - Script 15–24 detik: **hook 3 detik → masalah → produk sebagai solusi → ajakan klik keranjang kuning**.
  - Prompt visual Google Flow per adegan (2–3 adegan × 8 detik), konsisten dengan foto produk.
  - Caption + hashtag.

### Vino — Pembuat Video (Agent 3)
- **Alat:** Google Flow (labs.google/flow) dengan *Frames to Video* (foto produk asli sebagai frame awal), 720p. Gabung klip + teks/voice-over di CapCut.
- **Output:** video final di Drive `/Siap Posting/vidXXX`.
- **Kuota Google AI Pro:** 1.000 kredit Flow/bulan + 50 kredit/hari. Video 720p ≤10 detik = 3 kredit/detik, jadi klip 8 detik ≈ 24 kredit. Totalnya ≈100 klip/bulan ≈ **35–50 video jadi/bulan**. Kredit bulanan tidak terbawa ke bulan berikutnya.
- **Penting:** Google Flow **tidak punya API resmi**. Untuk otomatis penuh pakai **Veo 3.1 lewat Gemini API / Vertex AI** (bayar per detik, terpisah dari langganan Gemini Pro). Wrapper/ekstensi "Flow API" tidak resmi berisiko terhadap ToS akun Google, jadi hindari.

### Putri — Posting (Agent 4)
- **Alat:** aplikasi Shopee (Shopee Video), upload **manual**, tautkan produk.
- **Input:** video + caption dari Drive.
- **Output:** video tayang, Sheets diperbarui (tanggal tayang, status, klik, komisi per sub_id).
- Belum ditemukan API resmi untuk upload Shopee Video, jadi bagian ini tetap semi-manual.

### Manajer (pemilik)
- Setup akun dan tempat kerja, review sebelum tayang.
- Tiap minggu: cek sub_id terlaris, perbanyak produk/gaya video yang berhasil, perbaiki instruksi Gem.

---

## 4. Skema Google Sheets

Nama file: **Kantor AI**. Kolom:

```
ID | Keyword | Produk | Harga | Komisi | Terjual | Keunggulan | Target Pembeli | Foto Produk | Link | Sub_id | Script | Prompt Storyboard | Prompt Flow | Caption | Link Video | Status | Tgl Riset | Tgl Tayang | Klik | Komisi Didapat
```

Folder Drive:
```
/Foto Produk
/Siap Posting/vid001, vid002, ...
```

---

## 5. Checklist setup (sumber status "aktif" di dashboard)

Agent dianggap **aktif** hanya jika semua langkah setup-nya selesai. Kantor dianggap **buka** jika setup Manajer selesai.

| Agent | Langkah setup |
|---|---|
| Manajer | Akun Shopee Affiliate aktif · Google Sheets "Kantor AI" dibuat · Folder Drive dibuat |
| Raka | Bisa membuat Custom Link + sub_id · Gem "Riset Produk" dibuat · Uji 1 produk tercatat di Sheets |
| Sasa | Gem "Script Affiliate" dibuat · Uji 1 script + prompt Flow + caption |
| Vino | Bisa membuka Google Flow (Gemini Pro) · Uji 1 video Frames to Video · Video tersimpan di Drive |
| Putri | Bisa upload Shopee Video + tautkan produk · Video pertama tayang · Status Sheets diubah "Tayang" |

Total: 14 langkah.

---

## 6. Dashboard "Kantor 3D" yang sudah ada

- Sudah dibuat sebagai artifact Claude: https://claude.ai/artifact/FWTHCzgDx4u1vhmouKSsFe
- Teknologi: satu file `index.html`, **Three.js r128** (cdnjs) + OrbitControls (jsdelivr), kamera orthographic isometrik.
- Visual: ruangan isometrik di atas rumput + pohon low-poly, karpet warna per agent, papan Google Sheets di dinding, lemari Drive, meja manajer.
- Warna agent: Raka `#ee4d2d` · Sasa `#4285f4` · Vino `#f4b400` · Putri `#00a19a` · Manajer `#5b4fd6`.
- Perilaku (data nyata, bukan simulasi):
  - Jam = jam asli perangkat. Banner mengikuti jadwal di bagian 2.
  - Lampu kantor redup dan kursi kosong sampai setup terpenuhi. Karakter muncul saat setup-nya selesai, dan mengetik + muncul balon teks hanya di jam tugasnya.
  - HUD: log kerja (3 terbaru) + 4 angka: produk diriset, script, video jadi, video tayang.
  - Panel detail per agent: checklist setup (checkbox), tombol +1/−1 untuk mencatat hasil nyata (aktif hanya jika agent + manajer sudah aktif).
  - State disimpan sebagai JSON di dalam `<script type="application/json" id="state">` (`{setup:{id:[bool]}, counts:[4], log:[{t,x}]}`), dengan cadangan `localStorage` key `kantorAI`.
- Kalau dipindah ke project sendiri: ganti penyimpanan menjadi **membaca langsung dari Google Sheets** (lihat roadmap), supaya angka tidak perlu dicatat dua kali.

---

## 7. Roadmap untuk Claude Code

Kerjakan berurutan dan konfirmasi ke pemilik sebelum langkah yang memakan biaya.

### Fase 1 — Prompt & SOP (sekarang)
- [x] Tulis instruksi Gem **"Riset Produk"** → `prompts/gem-riset-produk.md`
- [x] Tulis instruksi Gem **"Script Affiliate"** → `prompts/gem-script-affiliate.md` (format script, prompt Flow per adegan, caption, contoh input/output)
- [x] Template Google Sheets (CSV header) → `sheets/template.csv`

### Fase 2 — Dashboard terhubung data nyata
- [x] Pindahkan `index.html` ke `dashboard/`, pecah jadi `index.html` + `app.js` + `scene.js`.
- [x] Ambil angka dari Google Sheets (Sheets API atau "Publish to web" CSV) agar HUD = isi Sheets: hitung baris per Status.
- [x] Log kerja dari kolom tanggal/status di Sheets.

### Fase 3 — Otomatisasi (setelah SOP stabil 2–4 minggu)
- [x] Otomatisasi Sasa memakai **Google Apps Script** di dalam Sheets (bukan n8n: gratis, tanpa server, tanpa OAuth) → `automation/apps-script/Code.gs`. Baris Status "Riset" → Gemini API (`gemini-3.8-flash` + cadangan, key di Script Properties) → Script/Prompt Flow/Caption → Status "Script". Sumber: `Code.template.gs` + `prompts/gem-script-affiliate.md`, build dengan `node automation/build-apps-script.mjs`.
- [x] Raka semi-otomatis: menu Impor riset dari Sheets lain + Gemini membaca Foto Produk (screenshot kartu produk) → Harga, Komisi, Terjual, Keunggulan, Target Pembeli. Menu "Jalankan semua agent" = Raka → Sasa. Sheets live: "Kantor AI" (clasp, `automation/apps-script/.clasp.json`), update kode dengan build + `clasp push --force`.
- [x] Alur produksi video terbaru = storyboard UGC (`prompts/gem-storyboard-ugc.md`): blok 10 detik/4 scene, gambar grid 2x2 sebagai reference, prompt I2V Omni Flash dengan VO di dalam prompt. Sasa otomatis mengisi Script(VO)/Prompt Storyboard/Prompt Flow/Caption; gambar storyboard dibuat di Google Flow (model gambar Gemini API tidak ada di tier gratis).
- [ ] Notifikasi (Telegram/WhatsApp) saat ada video "Siap Posting" (bisa ditambah di Apps Script yang sama).
- [ ] Ajukan akses **Shopee Affiliate Open API** untuk mengotomatiskan Raka.
- n8n Community Edition tetap opsi kalau nanti butuh alur yang lebih rumit.

### Fase 4 — Skala (opsional, berbayar)
- [ ] Veo 3.1 via Gemini API untuk produksi video otomatis (hitung biaya per detik dulu).
- [ ] Tetap **jangan** otomatiskan upload ke Shopee.

---

## 8. Aturan untuk Claude Code
- Jangan menyimpan API key/kredensial di repo: pakai `.env` dan tambahkan ke `.gitignore`.
- Jangan membuat bot yang login/upload otomatis ke Shopee atau mengendalikan akun Google Flow.
- Angka di dashboard harus berasal dari data nyata (Sheets/catatan user), bukan simulasi.
- Harga, kuota, dan fitur (Flow credits, n8n, Gemini API, Shopee API) bisa berubah. Cek ulang ke sumber resmi sebelum menulis angka baru.

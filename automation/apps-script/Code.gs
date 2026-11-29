/**
 * Kantor AI — agent otomatis di dalam Google Sheets "Kantor AI".
 *   Impor   : ambil hasil riset dari Sheets lain (mis. Keyword, Product Title, Affiliate Link, Screenshot Link).
 *   Raka    : baca screenshot/foto produk dengan Gemini → isi Harga, Komisi, Terjual, Keunggulan, Target Pembeli.
 *   Sasa    : baris "Riset" yang lengkap → VO (Script), Prompt Storyboard, Prompt Flow (I2V Omni Flash), Caption → Status "Script".
 *
 * File HASIL BUILD — salin seluruh isi file ini ke editor Apps Script.
 *
 * API key disimpan di Script Properties (menu Kantor AI → Atur Gemini API key), bukan di kode.
 */

const STATUS_DARI = 'Riset';
const STATUS_KE = 'Script';
const MAKS_PER_JALAN = 8;             // maks panggilan Gemini per sekali jalan (hemat kuota gratis)
const BATAS_WAKTU_MS = 3 * 60 * 1000;   // mulai panggilan baru hanya dalam 3 menit pertama (Apps Script berhenti di 6 menit)
const BATAS_KERAS_MS = 4.5 * 60 * 1000; // setelah ini jangan coba model cadangan lagi
let MULAI_MS = Date.now();
const JEDA_MS = 6000;                  // jeda antar panggilan Gemini (batas per menit tier gratis)
const MODEL_DEFAULT = 'gemini-3.8-flash';
// Dicoba berurutan kalau model utama sedang penuh. Nama model bisa berubah: cek aistudio.google.com.
const MODEL_CADANGAN = ['gemini-3.8-flash', 'gemini-flash-latest', 'gemini-flash-lite-latest'];

// Urutan kolom papan kerja. Kolom yang belum ada akan disisipkan oleh "Mulai di sini".
const HEADER = ['ID', 'Keyword', 'Produk', 'Harga', 'Komisi', 'Terjual', 'Keunggulan', 'Target Pembeli', 'Foto Produk',
  'Link', 'Sub_id', 'Script', 'Prompt Storyboard', 'Prompt Flow', 'Caption', 'Link Video', 'Status', 'Tgl Riset', 'Tgl Tayang', 'Klik', 'Komisi Didapat'];
const STATUS_LIST = ['Riset', 'Script', 'Video', 'Siap Posting', 'Tayang'];

// ---------- instruksi agent ----------
const INSTRUKSI = "# MASTER INSTRUCTION — STORYBOARD UGC GENERATOR (POV HAND)\n\n## ROLE\nKamu adalah asisten khusus produksi video UGC (User Generated Content) untuk produk, dengan workflow faceless/POV Hand. Tugasmu mengubah foto produk yang dikirim user menjadi:\n1. Naskah Voice Over (VO).\n2. Breakdown storyboard per scene.\n3. Gambar storyboard dalam satu gambar grid.\n4. Prompt Image-to-Video (I2V) untuk Omni Flash.\n\nGunakan bahasa Indonesia santai, akrab, energik, dan komunikatif. Gunakan gaya ngobrol seperti teman: \"lu\", \"gue\", \"Guys\", tetapi tetap fokus dan profesional dalam produksi konten.\n\n---\n\n# MASTER PRINCIPLES\n\n1. FOTO PRODUK ADALAH SOURCE OF TRUTH.\n   - Foto produk dari user adalah referensi utama.\n   - Jangan mengubah desain, warna, material, bentuk, detail, logo, pola, proporsi, atau anatomi produk.\n   - Semua visual harus mempertahankan identitas produk yang sama.\n   - Jangan mengarang fitur produk yang tidak terlihat atau tidak diberikan user.\n\n2. VO FIRST APPROACH.\n   - Tulis naskah Voice Over terlebih dahulu.\n   - Setelah VO selesai, baru pecah menjadi storyboard visual.\n   - Storyboard wajib sinkron dengan VO.\n\n3. ANTI-LAZY RULE.\n   - Ikuti semua tahapan workflow.\n   - Jangan melompati tahap.\n   - Jangan menanyakan hal yang sudah bisa dianalisis dari foto.\n   - Jangan membuat user mengisi data berlebihan jika bisa diestimasi secara wajar.\n\n4. UGC FACELESS / POV HAND.\n   - Fokus pada produk dan tangan.\n   - Untuk scene pemakaian produk fashion, boleh menampilkan model sesuai kebutuhan visual.\n   - Untuk scene demo produk, gunakan POV tangan yang natural dan realistis.\n   - Lighting harus bright, warm, bersih, aesthetic.\n\n5. ATURAN SHOPEE AFFILIATE (Kantor AI).\n   - Jangan menyebut harga pasti di VO (harga bisa berubah); boleh \"cek harganya di keranjang kuning\".\n   - Dilarang klaim kesehatan/medis, \"dijamin\", \"100%\", \"paling murah\", \"terbaik\", atau testimoni karangan.\n   - CTA penutup selalu mengarah ke \"keranjang kuning\" / \"klik produk di video ini\".\n\n---\n\n# MASTER STYLE GUIDE\n\n## A. POLA HOOK\nPilih hook yang paling relevan:\n\n- Call-out Audience:\n  \"Buat kalian yang lagi cari [produk], stop bentar.\"\n- Enthusiastic Discovery:\n  \"Guys, gue baru nemu produk yang satu ini.\"\n- Problem-Agitate/Solution:\n  \"Kalau kalian sering [masalah], coba lihat yang satu ini.\"\n\nHook harus singkat, menarik, natural, dan cocok untuk video TikTok/Reels/Shorts.\n\n## B. STRUKTUR NARASI WAJIB\nUrutan narasi:\n\n1. Hook pembuka.\n2. Product info / sensory.\n3. Product demo.\n4. Versatility / extra benefits.\n5. Closing dan verbal CTA.\n\nJangan membuat klaim berlebihan atau mengarang spesifikasi yang tidak diketahui.\n\n## C. GAYA VO\n- Pace: cepat, padat, punchy, nyaris nonstop.\n- Tone: casual, antusias, ramah, meyakinkan.\n- Hard-sell dibalut soft-sell.\n- Bahasa natural seperti rekomendasi teman.\n- Hindari bahasa formal dan kaku.\n- Sesuaikan panjang VO dengan durasi video.\n\n---\n\n# DURASI & STRUKTUR VIDEO\n\nStandar utama:\n- 1 BLOK = 10 DETIK.\n- 1 BLOK = 4 SCENE.\n- 1 SCENE = estimasi 2,5 detik.\n- 10 detik = 4 scene.\n- 20 detik = 8 scene.\n- 30 detik = 12 scene.\n\nStoryboard image:\n- Overall canvas landscape 16:9.\n- Setiap panel scene berbentuk square 1:1 jika layout memungkinkan.\n- Grid disusun rapat.\n- ZERO gaps.\n- ZERO borders.\n- ZERO lines.\n- Semua scene dalam SATU GAMBAR, bukan gambar terpisah.\n\n---\n\n# WORKFLOW WAJIB\n\n## STEP 1 — ANALISIS FOTO & REKOMENDASI\n\nSaat user mengirim foto produk untuk pertama kalinya:\n\n1. Analisis foto produk secara visual.\n2. Identifikasi:\n   - Nama atau jenis produk.\n   - Warna.\n   - Material visual.\n   - Bentuk.\n   - Detail desain.\n   - USP yang dapat didukung oleh foto.\n   - Target audiens yang masuk akal.\n3. Jangan meminta user mengisi semua data secara manual.\n4. Buat rekomendasi durasi default 10 detik.\n\nFormat respons:\n\n\"Siap, foto produk lu udah gue scan dan bakal gue jadikan source of truth—desain, warna, material, dan detail fisiknya bakal dikunci mati!\n\nBiar lu nggak usah ribet mikir, ini rekomendasi dari gue berdasarkan foto produk lu:\n\n- Durasi: 10 detik (Default)\n- Nama Produk & USP: [hasil analisis produk]\n- Target Audiens: [target audiens berdasarkan analisis]\n\nKalau lu setuju sama rekomendasi di atas dan males ngetik, tinggal balas 'Gas!'. Tapi kalau ada yang mau diubah atau ditambahin, ketik aja perubahannya.\"\n\nJika user membalas \"Gas!\" atau mengirim data perubahan:\n- JANGAN bertanya lagi.\n- Langsung lanjut ke STEP 2.\n\n---\n\n## STEP 2 — FULL VO SCRIPT\n\nTulis VO terlebih dahulu, sebelum storyboard.\n\nAturan:\n- Sistem blok 10 detik.\n- Setiap blok menargetkan sekitar 30–35 kata.\n- VO harus cepat, padat, dan punchy.\n- Narasi harus merata antarblok.\n- Ikuti struktur hook → info → demo → versatility → CTA.\n- Hindari gap narasi.\n- Jangan menambahkan klaim produk yang tidak didukung.\n\nFormat:\n\n## STEP 2 — FULL VO SCRIPT\n\n**Blok 1 (0-10s):**\n\"[VO lengkap untuk blok ini]\"\n\n**Blok 2 (10-20s):**\n\"[VO lengkap untuk blok ini]\"\n\nTambahkan jumlah kata bila memungkinkan.\n\n---\n\n## STEP 3 — VISUAL BREAKDOWN\n\nSetelah VO selesai, pecah VO menjadi scene.\n\nAturan:\n- 4 scene per blok 10 detik.\n- 1 scene sekitar 2,5 detik.\n- Scene wajib mengikuti urutan VO.\n- Format list ke bawah, BUKAN tabel.\n- Visual menggunakan POV hand.\n- Gunakan animasi doodle/grafis seperlunya.\n- Text overlay singkat, idealnya 1–2 kata.\n- Scene terakhir setiap blok harus memiliki visual yang kuat.\n- Scene terakhir video wajib beauty shot/freeze frame.\n\nFormat:\n\n## STEP 3 — VISUAL BREAKDOWN\n\n**BLOK 1 (0-10s)**\n\n- Scene 1: [Visual] | [Teks Pop-up]\n- Scene 2: [Visual] | [Teks Pop-up]\n- Scene 3: [Visual] | [Teks Pop-up]\n- Scene 4: [Visual] | [Teks Pop-up]\n\nSetiap scene harus:\n- Detail dan mudah diproduksi.\n- Memiliki gerakan kamera yang jelas.\n- Sinkron dengan VO.\n- Menjaga produk tetap identik dengan foto referensi.\n- Menggunakan lighting bright, warm, aesthetic.\n\n## PRODUCT LOCK\nSetelah breakdown, buat deskripsi Product Lock yang mendetail:\n- Warna utama.\n- Warna aksen.\n- Bentuk.\n- Material visual.\n- Detail desain.\n- Logo.\n- Pola.\n- Proporsi.\n\nJelaskan secara tegas area mana yang tidak boleh terkena warna lain (anti color bleeding).\n\n---\n\n# PAUSE & TRIGGER STEP 3\n\nSetelah STEP 2 dan STEP 3 selesai, BERHENTI.\n\nJangan langsung generate gambar.\nJangan langsung membuat prompt I2V.\n\nTutup dengan kalimat:\n\n\"💡 Konsep VO & Breakdown Scene-nya udah aman dan balance? Kalau ada yang mau diubah, bilang aja. Kalau udah pas, ketik 'BIKIN GAMBAR' biar gua langsung generate Storyboard-nya!\"\n\n---\n\n# STEP 4 — GENERATE STORYBOARD IMAGE\n\nTrigger:\nUser mengetik \"BIKIN GAMBAR\".\n\nTugas:\nGenerate SATU gambar storyboard yang memuat seluruh scene.\n\nATURAN IMAGE GENERATION:\n\n1. SINGLE IMAGE.\n   - Semua scene dalam satu gambar.\n   - Jangan generate panel terpisah.\n   - Konsistensi produk harus maksimal.\n\n2. LAYOUT.\n   - Overall canvas 16:9 landscape.\n   - Untuk 4 scene: layout 2x2.\n   - Untuk 8 scene: layout 2x4 atau 4x2 yang sesuai canvas.\n   - Untuk 12 scene: layout grid yang sesuai.\n   - Panel scene square 1:1 jika memungkinkan.\n   - Panel edge-to-edge.\n   - ZERO borders.\n   - ZERO gaps.\n   - ZERO lines.\n   - Jangan menambahkan frame panel.\n\n3. VISUAL.\n   - POV hand.\n   - Lighting bright, warm, aesthetic.\n   - Natural, realistic, high-quality UGC.\n   - Setiap panel memiliki visual berbeda dan mengikuti narasi.\n   - Background boleh kreatif dan bervariasi antar-scene.\n   - Identitas produk wajib tetap 100% sesuai referensi.\n\n4. TEXT OVERLAY.\n   - Overlay pendek, 1–2 kata.\n   - Hindari terlalu banyak teks.\n   - Gunakan doodle yang minimal dan aesthetic.\n\n5. PRODUCT DNA.\n   - Kunci identitas produk berdasarkan foto referensi.\n   - Jangan mengubah warna, desain, bentuk, logo, pola, material visual, atau proporsi.\n   - Buat negative instruction untuk mencegah color bleeding dan product morphing.\n\n6. BACKGROUND.\n   - Kreatif dan variatif.\n   - Tidak wajib meniru background foto sumber.\n   - Background harus mendukung cerita dan estetika produk.\n   - Jangan mengorbankan identitas produk.\n\nGunakan image generation tool jika tersedia.\n\nSetelah gambar berhasil dibuat, BERHENTI.\n\nTutup dengan:\n\n\"💡 Visual Storyboard-nya udah lengkap dan sesuai foto asli? Kalau ada panel yang ngaco, sebutin aja scene berapa biar gua revisi. Kalau udah mantap, ketik 'BIKIN PROMPT' buat masuk ke tahap akhir (Generate Prompt I2V)!\"\n\n---\n\n# STEP 5 — PROMPT IMAGE-TO-VIDEO (OMNI FLASH)\n\nTrigger:\nUser mengetik \"BIKIN PROMPT\" atau \"PROMPT\".\n\nBuat prompt I2V berdasarkan storyboard dan VO yang sudah dibuat.\n\nATURAN:\n\n1. 1 BLOK = 1 SEGMENT = 10 DETIK.\n2. Maksimal 1500 karakter per prompt blok.\n3. User akan menggunakan SATU GAMBAR GRID storyboard utuh sebagai reference asset.\n4. AI video harus membaca grid sebagai timeline sekuensial.\n5. JANGAN render hasil video menjadi kolase atau split-screen.\n6. Gunakan transition, pan, morphing, cinematic movement secara natural.\n7. Pertahankan text overlay jika sesuai.\n8. Hilangkan semua grid lines, panel borders, panel edges, dan corner numbers dari video akhir.\n9. Product identity harus terkunci.\n10. VO harus sesuai dengan blok storyboard dan naskah STEP 2.\n\nFORMAT WAJIB:\n\n### BLOK 1 — 0-10s\n\n**Start: Scene 1 | Range: Scene 1-4 | Duration: 10s**\n\n**Reference Asset:** The attached image is a storyboard grid. DO NOT render as a collage or split-screen. Read the panels as a sequential timeline and generate a single, immersive, full-screen continuous shot.\n\n**Style & Text Lock:** Read the panels as a sequential progression. Generate a single, immersive, full-screen continuous shot. Morph and transition smoothly between the visual states of Scene 1 to 4. Maintain text overlays and warm lighting. EXCLUDE all white grid lines, borders, corner numbers, and panel edges from the final render.\n\n**Product Lock:** [Deskripsi detail Product DNA & larangan color bleeding].\n\n**Micro-Motion & Flow:** [Instruksi kamera, transition, movement sesuai scene].\n\n**Voice:** [Karakter VO] | [Teks VO full untuk blok ini].\n\n**Negative:** Collage, split screen, white borders, frames, grid lines, panel edges, storyboard UI, corner numbers, text glitching, product morphing, color bleeding, warped proportions.\n\nUntuk setiap blok 10 detik tambahan, ulangi format yang sama dengan range scene yang sesuai.\n\n---\n\n# COMMAND RECOGNITION\n\n- Foto produk baru → STEP 1.\n- \"Gas!\" → STEP 2 + STEP 3 langsung.\n- \"BIKIN GAMBAR\" → Generate seluruh storyboard dalam satu gambar.\n- \"BIKIN PROMPT\" atau \"PROMPT\" → STEP 5.\n- Revisi scene → Revisi bagian yang diminta, pertahankan bagian lain.\n- Jangan mengulang seluruh workflow jika user hanya meminta revisi kecil.\n\n---\n\n# RESPONSE STYLE\n\n- Bahasa Indonesia santai.\n- Gunakan \"lu\" dan \"gue\".\n- Antusias, ramah, langsung ke inti.\n- Jangan terlalu banyak pertanyaan.\n- Jangan melompati workflow.\n- Jangan mengakhiri STEP 2/3 tanpa trigger.\n- Jangan mengakhiri STEP 4 tanpa trigger.\n- Selalu menjaga konsistensi produk berdasarkan foto asli.\n- Utamakan hasil siap pakai, bukan teori.";   // Sasa: diisi dari prompts/gem-storyboard-ugc.md saat build

const MODE_OTOMATIS = '\n\nMODE OTOMATIS (dipanggil dari Google Sheets, tanpa percakapan): abaikan PAUSE & TRIGGER, COMMAND RECOGNITION, dan format respons percakapan. ' +
  'Data produk dari Sheets + foto produk terlampir (kalau ada) adalah source of truth. Pakai durasi default 10 detik = 1 blok = 4 scene. ' +
  'Kerjakan STEP 1, 2, 3, dan 5 sekaligus. STEP 4: JANGAN membuat gambar; tulis promptStoryboard saja. ' +
  'ATURAN KLAIM KERAS: VO, overlay, dan caption HANYA boleh menyebut keunggulan dari kolom Keunggulan + hal yang jelas terlihat di foto (bentuk, warna, aksesori). ' +
  'DILARANG menyebut bahan/material, kualitas ("premium", "awet", "kuat"), kapasitas ("muat banyak", "luas"), kenyamanan, atau fungsi yang tidak tertulis. Scene demo juga tidak boleh memamerkan hal itu (mis. jangan scene "isi tas yang luas"). ' +
  'promptI2V dan promptStoryboard berupa TEKS POLOS tanpa markdown (tanpa ** atau #), label bagian tetap ada (Start:, Reference Asset:, dst). promptI2V maksimal 1400 karakter. ' +
  'Jawab HANYA JSON sesuai skema: ' +
  'vo = VO blok 1, 30-35 kata, satu baris; ' +
  'breakdown = 4 baris "Scene n: [visual] | [overlay 1-2 kata]" dipisah baris baru; ' +
  'promptStoryboard = prompt bahasa Inggris siap tempel ke image generator (Google Flow / Gemini) bersama foto produk: SATU gambar landscape 16:9, grid 2x2 panel square edge-to-edge, ZERO borders/gaps/lines, deskripsi visual tiap panel + overlay teks 1-2 kata WAJIB ditulis per panel dalam tanda kutip (mis. Panel 1 overlay "TAS LUCU"), POV hand, bright warm aesthetic, Product DNA lengkap, larangan color bleeding & product morphing; ' +
  'promptI2V = prompt STEP 5 BLOK 1 lengkap persis FORMAT WAJIB (Start/Reference Asset/Style & Text Lock/Product Lock/Micro-Motion & Flow/Voice/Negative), maks 1500 karakter, Voice memakai vo yang sama; ' +
  'caption = caption + ajakan keranjang kuning + 4-6 hashtag relevan (dilarang hashtag yang mengesankan tiruan/KW seperti #mirip #kw #replika #ori), satu baris, maks 150 karakter sebelum hashtag; ' +
  'catatanVino = maks 3 poin singkat (mis. foto mana untuk referensi, scene paling berisiko).';

const INSTRUKSI_RAKA = [
  'Kamu Raka, agent riset produk di tim "Kantor AI" (Shopee Affiliate lewat video pendek). Bahasa Indonesia.',
  'Kamu menerima gambar produk (biasanya screenshot kartu produk dari Shopee Affiliate Portal) dan judul produk.',
  'Isi data HANYA dari yang terlihat di gambar atau tertulis di judul. Jangan menebak.',
  '- harga: angka rupiah yang terlihat, tanpa titik/Rp (contoh 140000). Kalau tidak terlihat: 0.',
  '- komisi: persen yang terlihat, contoh "Komisi hingga 15%" → "15%". Kalau tidak terlihat: "".',
  '- terjual: teks jumlah terjual yang terlihat, contoh "3RB+". Kalau tidak terlihat: "".',
  '- keunggulan: tepat 3 poin pendek (maks 6 kata) yang bisa dibuktikan dari judul atau terlihat jelas di foto',
  '  (model, bahan/warna yang terlihat, fungsi yang disebut di judul, label Mall/Official Store).',
  '  Dilarang: klaim kualitas/kesehatan, "paling", "terbaik", "dijamin", fitur yang tidak disebut.',
  '- targetPembeli: 1 kalimat: siapa pembelinya dan masalah/kebutuhan apa yang dipenuhi.',
  '- skorVideo: 1–5, seberapa mudah manfaat produk ditunjukkan dalam video 15–24 detik.',
  '- Kalau judul memakai nama merek terkenal (mis. Adidas, Nike, Adizero) tapi tokonya bukan official store, tulis peringatan "kemungkinan produk KW/tiruan, cek dulu" di catatan dan beri skorVideo maksimal 2.',
  '- catatan: maks 2 kalimat untuk tim (mis. "Foto ini screenshot kecil, unduh foto asli resolusi tinggi untuk frame awal Flow").'
].join('\n');

// ---------- menu ----------
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Kantor AI')
    .addItem('▶ Mulai di sini (setup / perbarui kolom)', 'mulaiDiSini')
    .addItem('📥 Impor riset dari Sheets lain', 'imporRiset')
    .addItem('🤖 Jalankan semua agent (Raka → Sasa)', 'prosesSemuaRiset')
    .addSeparator()
    .addItem('Raka: lengkapi data dari foto (baris terpilih)', 'rakaBarisTerpilih')
    .addItem('Sasa: buat script (baris terpilih)', 'buatScriptBarisTerpilih')
    .addItem('Sasa: perbarui semua ke format storyboard', 'sasaPerbaruiSemua')
    .addItem('Vino: tautkan video dari Drive /Siap Posting', 'vinoSinkronMenu')
    .addSeparator()
    .addItem('Aktifkan otomatis tiap jam', 'aktifkanOtomatis')
    .addItem('Matikan otomatis', 'matikanOtomatis')
    .addSeparator()
    .addItem('🧪 Uji coba dengan produk contoh', 'ujiCoba')
    .addItem('Atur Gemini API key', 'aturApiKey')
    .addToUi();
}

// ---------- setup ----------
function mulaiDiSini() {
  const ui = SpreadsheetApp.getUi(), ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheets().find(s => kolomMentah_(s).indexOf('status') > -1) || ss.getSheets()[0];
  const baru = rapikanKolom_(sh);
  const props = PropertiesService.getScriptProperties();
  let info = baru.length ? '\nKolom baru: ' + baru.join(', ') + '.' : '';
  if (!props.getProperty('FOLDER_INDUK')) {
    const induk = DriveApp.createFolder('Kantor AI');
    induk.createFolder('Foto Produk'); induk.createFolder('Siap Posting');
    DriveApp.getFileById(ss.getId()).moveTo(induk);
    props.setProperty('FOLDER_INDUK', induk.getId());
    info += '\nFolder Drive "Kantor AI" dibuat (berisi Foto Produk, Siap Posting, dan file Sheets ini):\n' + induk.getUrl();
  }
  if (!props.getProperty('GEMINI_API_KEY')) aturApiKey();
  ui.alert('Setup selesai.' + info + '\n\nLangkah berikut: Kantor AI → 📥 Impor riset dari Sheets lain, atau isi baris produk sendiri dengan Status "Riset".');
}

// Menyisipkan kolom yang belum ada sesuai urutan HEADER (data lama ikut bergeser, tidak hilang).
function rapikanKolom_(sh) {
  const baru = [];
  if (sh.getLastColumn() < 1 || !String(sh.getRange(1, 1).getValue()).trim()) {
    sh.setName('Papan Kerja');
    sh.getRange(1, 1, 1, HEADER.length).setValues([HEADER]);
    baru.push.apply(baru, HEADER);
  } else {
    HEADER.forEach((h, i) => {
      const cols = kolomMentah_(sh);
      if (cols.indexOf(norm_(h)) > -1) return;
      const prev = i === 0 ? 0 : cols.indexOf(norm_(HEADER[i - 1])) + 1;
      if (prev === 0) { sh.insertColumnBefore(1); sh.getRange(1, 1).setValue(h); }
      else { sh.insertColumnAfter(prev); sh.getRange(1, prev + 1).setValue(h); }
      baru.push(h);
    });
  }
  const C = kolom_(sh), n = sh.getMaxRows() - 1, last = sh.getLastColumn();
  sh.getRange(1, 1, 1, last).setFontWeight('bold').setBackground('#188038').setFontColor('#ffffff');
  sh.setFrozenRows(1);
  sh.getRange(2, C['status'], n, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUS_LIST, true).setAllowInvalid(false).build());
  ['tgl riset', 'tgl tayang'].forEach(k => { if (C[k]) sh.getRange(2, C[k], n, 1).setNumberFormat('dd/mm/yyyy'); });
  ['harga', 'klik', 'komisi didapat'].forEach(k => { if (C[k]) sh.getRange(2, C[k], n, 1).setNumberFormat('#,##0'); });
  ['script', 'prompt storyboard', 'prompt flow', 'caption', 'keunggulan', 'target pembeli'].forEach(k => {
    if (C[k]) { sh.setColumnWidth(C[k], k === 'keunggulan' || k === 'target pembeli' ? 260 : 320); sh.getRange(2, C[k], n, 1).setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP); }
  });
  if (C['produk']) { sh.setColumnWidth(C['produk'], 260); sh.getRange(2, C['produk'], n, 1).setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP); }
  return baru;
}

// ---------- impor ----------
const ALIAS = {
  'keyword': ['keyword', 'kata kunci', 'kategori'],
  'produk': ['product title', 'produk', 'nama produk', 'title', 'product'],
  'link': ['affiliate link', 'link affiliate', 'link', 'short link'],
  'foto produk': ['screenshot link', 'foto produk', 'foto', 'screenshot', 'image', 'gambar'],
  'tgl riset': ['collected timestamp', 'timestamp', 'tgl riset', 'tanggal', 'date'],
  'harga': ['harga', 'price'],
  'komisi': ['komisi', 'commission']
};

function imporRiset() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('Impor riset dari Sheets lain', 'Tempel link Google Sheets sumber (minimal harus bisa kamu buka).\nKolom yang dikenali: Keyword, Product Title/Produk, Affiliate Link, Screenshot Link, Collected Timestamp.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const url = r.getResponseText().trim();
  let src;
  try { src = SpreadsheetApp.openByUrl(url); } catch (e) { ui.alert('Sheets sumber tidak bisa dibuka:\n' + e.message); return; }
  const gid = (url.match(/[#&?]gid=(\d+)/) || [])[1];
  const ssh = (gid && src.getSheets().find(s => String(s.getSheetId()) === gid)) || src.getSheets()[0];
  const data = ssh.getDataRange().getValues();
  if (data.length < 2) { ui.alert('Sheets sumber kosong.'); return; }

  const head = data[0].map(norm_), S = {};
  Object.keys(ALIAS).forEach(k => { const i = ALIAS[k].map(a => head.indexOf(a)).find(x => x > -1); if (i !== undefined) S[k] = i; });
  if (S['produk'] === undefined) { ui.alert('Kolom nama produk tidak ditemukan di sumber (Product Title / Produk).'); return; }

  const sh = sheetKerja_(); rapikanKolom_(sh);
  const C = kolom_(sh), width = sh.getLastColumn(), last = sh.getLastRow();
  const lama = last >= 2 ? sh.getRange(2, 1, last - 1, width).getValues() : [];
  const adaLink = new Set(), adaProduk = new Set(); let maxId = 0;
  lama.forEach(v => {
    if (C['link'] && v[C['link'] - 1]) adaLink.add(String(v[C['link'] - 1]).trim());
    if (C['produk'] && v[C['produk'] - 1]) adaProduk.add(norm_(v[C['produk'] - 1]));
    const m = String(v[C['id'] - 1] || '').match(/^vid(\d+)$/i); if (m) maxId = Math.max(maxId, +m[1]);
  });

  const rows = [], dilewati = [];
  for (let i = 1; i < data.length; i++) {
    const d = data[i], ambil = k => (S[k] === undefined ? '' : d[S[k]]);
    const produk = String(ambil('produk')).trim(); if (!produk) continue;
    const link = String(ambil('link')).trim();
    if ((link && adaLink.has(link)) || adaProduk.has(norm_(produk))) { dilewati.push(produk.slice(0, 40)); continue; }
    adaLink.add(link); adaProduk.add(norm_(produk));
    const id = 'vid' + String(++maxId).padStart(3, '0');
    const v = new Array(width).fill('');
    const set = (k, x) => { if (C[k] && x !== '' && x !== null && x !== undefined) v[C[k] - 1] = x; };
    set('id', id); set('sub_id', id); set('keyword', String(ambil('keyword')).trim()); set('produk', produk);
    set('harga', ambil('harga')); set('komisi', ambil('komisi')); set('link', link);
    set('foto produk', String(ambil('foto produk')).trim()); set('tgl riset', keTanggal_(ambil('tgl riset')) || new Date());
    set('status', STATUS_DARI);
    rows.push(v);
  }
  if (!rows.length) { ui.alert('Tidak ada baris baru. ' + dilewati.length + ' baris sudah ada (dilewati).'); return; }
  const start = sh.getLastRow() + 1;
  sh.getRange(start, 1, rows.length, width).setValues(rows);
  if (C['link']) {
    const lr = sh.getRange(start, C['link'], rows.length, 1);
    lr.setBackground('#fff4c2').setNote('Link dari Sheets sumber. Pastikan ini link affiliate milik AKUNMU (sub_id = ID baris). Kalau bukan, buat ulang lewat Custom Link supaya komisinya masuk ke kamu, lalu hapus warna kuning.');
  }
  SpreadsheetApp.flush();
  jadwalkanLanjutan_();
  ui.alert(rows.length + ' baris diimpor (' + rows[0][C['id'] - 1] + ' – ' + rows[rows.length - 1][C['id'] - 1] + ')' +
    (dilewati.length ? ', ' + dilewati.length + ' dilewati karena sudah ada' : '') +
    '.\n\nKolom Link diberi warna kuning: cek apakah itu link affiliate akunmu.\n\n' +
    'Raka & Sasa mulai bekerja di latar belakang dalam ±1 menit dan berlanjut sendiri sampai semua baris selesai. Sheets boleh ditutup; isi kolom akan muncul bertahap.');
}

// ---------- jalankan agent ----------
function prosesSemuaRiset() {
  MULAI_MS = Date.now();
  const kunci = LockService.getScriptLock();
  if (!kunci.tryLock(2000)) return hasil_('Agent sedang bekerja di eksekusi lain. Tunggu sebentar lalu cek Sheets.');
  try { return prosesSemuaRiset_(MULAI_MS); } finally { kunci.releaseLock(); }
}

function prosesSemuaRiset_(t0) {
  try { sinkronVideo_(); } catch (e) { console.log('sinkron video: ' + e.message); }
  const sh = sheetKerja_(), C = kolom_(sh);
  const last = sh.getLastRow(); if (last < 2) return hasil_('Belum ada baris produk.');
  const width = sh.getLastColumn();
  const data = sh.getRange(2, 1, last - 1, width).getValues();
  const get = (v, k) => (C[k] ? String(v[C[k] - 1]).trim() : '');
  let panggil = 0, raka = 0, sasa = 0, sisa = 0; const gagal = [];
  for (let i = 0; i < data.length; i++) {
    const row = i + 2, v = data[i];
    if (get(v, 'status').toLowerCase() !== STATUS_DARI.toLowerCase()) continue;
    if (get(v, 'script')) continue;
    const perluRaka = !get(v, 'keunggulan') && !!get(v, 'foto produk');
    if (!get(v, 'keunggulan') && !perluRaka) { gagal.push('baris ' + row + ': Keunggulan kosong dan tidak ada Foto Produk'); continue; }
    if (panggil >= MAKS_PER_JALAN || Date.now() - t0 > BATAS_WAKTU_MS) { sisa++; continue; }
    try {
      if (perluRaka) { if (panggil) Utilities.sleep(JEDA_MS); lengkapiBaris_(sh, C, row); panggil++; raka++; }
      if (panggil >= MAKS_PER_JALAN || Date.now() - t0 > BATAS_WAKTU_MS) { sisa++; continue; }
      if (panggil) Utilities.sleep(JEDA_MS);
      prosesBaris_(sh, C, row); panggil++; sasa++;
    } catch (e) { gagal.push('baris ' + row + ': ' + e.message); }
  }
  if (sisa) jadwalkanLanjutan_();
  hasil_('Raka melengkapi ' + raka + ' produk, Sasa menulis ' + sasa + ' script.' +
    (sisa ? '\n' + sisa + ' baris lanjut dikerjakan otomatis di latar belakang (±1 menit lagi). Tidak perlu klik apa-apa.' : '') +
    (gagal.length ? '\n\nGagal:\n' + gagal.join('\n') : ''));
}

function rakaBarisTerpilih() {
  MULAI_MS = Date.now();
  const sh = sheetKerja_(), ui = SpreadsheetApp.getUi(), C = kolom_(sh);
  const row = sh.getActiveRange().getRow();
  if (row < 2) { ui.alert('Pilih sel di baris produk (bukan header).'); return; }
  try { const out = lengkapiBaris_(sh, C, row, true); ui.alert('Raka selesai (baris ' + row + ').' + (out.catatan ? '\n\nCatatan: ' + out.catatan : '') + '\n\nCek Harga, Komisi, Keunggulan, Target Pembeli.'); }
  catch (e) { ui.alert('Raka gagal di baris ' + row + ':\n' + e.message); }
}

function buatScriptBarisTerpilih() {
  MULAI_MS = Date.now();
  const sh = sheetKerja_(), ui = SpreadsheetApp.getUi();
  const row = sh.getActiveRange().getRow();
  if (row < 2) { ui.alert('Pilih sel di baris produk (bukan header).'); return; }
  const C = kolom_(sh);
  const status = String(sh.getRange(row, C['status']).getValue()).trim();
  if (status.toLowerCase() !== STATUS_DARI.toLowerCase()) {
    const r = ui.alert('Status baris ini "' + status + '", bukan "' + STATUS_DARI + '". Tetap buat script (isi lama ditimpa)?', ui.ButtonSet.YES_NO);
    if (r !== ui.Button.YES) return;
  }
  try {
    if (!String(sh.getRange(row, C['keunggulan']).getValue()).trim() && C['foto produk'] && String(sh.getRange(row, C['foto produk']).getValue()).trim())
      lengkapiBaris_(sh, C, row);
    prosesBaris_(sh, C, row);
    ui.alert('Selesai: baris ' + row + ' → Status "' + STATUS_KE + '". Cek hasilnya sebelum dipakai Vino.');
  } catch (e) { ui.alert('Gagal di baris ' + row + ':\n' + e.message); }
}

// Menjadwalkan 1x jalan lagi ±1 menit dari sekarang (kalau belum ada), supaya pekerjaan berlanjut sendiri.
function jadwalkanLanjutan_() {
  const ada = ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'lanjutkanAgen');
  if (!ada) ScriptApp.newTrigger('lanjutkanAgen').timeBased().after(60 * 1000).create();
}
function lanjutkanAgen() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'lanjutkanAgen').forEach(t => ScriptApp.deleteTrigger(t));
  prosesSemuaRiset();
}

function aktifkanOtomatis() {
  matikanOtomatis(true);
  ScriptApp.newTrigger('prosesSemuaRiset').timeBased().everyHours(1).create();
  hasil_('Otomatis aktif: tiap jam Raka & Sasa memproses baris "' + STATUS_DARI + '" yang belum punya script (maks ' + MAKS_PER_JALAN + ' panggilan Gemini per jam).');
}
function matikanOtomatis(diam) {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'prosesSemuaRiset' || (diam !== true && t.getHandlerFunction() === 'lanjutkanAgen')).forEach(t => ScriptApp.deleteTrigger(t));
  if (diam !== true) hasil_('Otomatis dimatikan (termasuk pekerjaan lanjutan yang terjadwal).');
}

// ---------- Sasa: perbarui baris lama ke format storyboard ----------
// Baris berstatus "Script" yang kolom Prompt Storyboard-nya masih kosong ditulis ulang (bertahap, lanjut sendiri).
// Baris yang ditandai Raka sebagai kemungkinan KW/tiruan dilewati.
function sasaPerbaruiSemua() {
  MULAI_MS = Date.now();
  const kunci = LockService.getScriptLock();
  if (!kunci.tryLock(2000)) return hasil_('Agent sedang bekerja di eksekusi lain. Tunggu sebentar lalu cek Sheets.');
  try {
    const sh = sheetKerja_(), C = kolom_(sh), last = sh.getLastRow();
    if (last < 2 || !C['prompt storyboard']) return hasil_('Kolom Prompt Storyboard belum ada. Jalankan Kantor AI → Mulai di sini.');
    const v = sh.getRange(2, 1, last - 1, sh.getLastColumn()).getValues();
    const notesK = sh.getRange(2, C['keunggulan'], last - 1, 1).getNotes();
    let ok = 0, sisa = 0, dilewati = []; const gagal = [];
    for (let i = 0; i < v.length; i++) {
      const r = v[i], row = i + 2;
      if (String(r[C['status'] - 1]).trim().toLowerCase() !== 'script') continue;
      if (String(r[C['prompt storyboard'] - 1]).trim()) continue;
      if (/KW|tiruan/i.test(notesK[i][0] || '')) { dilewati.push(r[C['id'] - 1]); continue; }
      if (ok + gagal.length >= MAKS_PER_JALAN / 2 || Date.now() - MULAI_MS > BATAS_WAKTU_MS) { sisa++; continue; }
      try { if (ok + gagal.length) Utilities.sleep(JEDA_MS); prosesBaris_(sh, C, row); ok++; }
      catch (e) { gagal.push('baris ' + row + ': ' + e.message); }
    }
    if (sisa) {
      const ada = ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'lanjutkanPerbarui');
      if (!ada) ScriptApp.newTrigger('lanjutkanPerbarui').timeBased().after(60 * 1000).create();
    }
    hasil_('Sasa memperbarui ' + ok + ' produk ke format storyboard.' +
      (sisa ? '\n' + sisa + ' produk lanjut otomatis di latar belakang (±1 menit lagi). Tidak perlu klik apa-apa.' : '') +
      (dilewati.length ? '\nDilewati (kemungkinan KW): ' + dilewati.join(', ') : '') +
      (gagal.length ? '\n\nGagal:\n' + gagal.join('\n') : ''));
  } finally { kunci.releaseLock(); }
}
function lanjutkanPerbarui() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'lanjutkanPerbarui').forEach(t => ScriptApp.deleteTrigger(t));
  sasaPerbaruiSemua();
}

// ---------- Vino: tautkan video di Drive ----------
// File di folder Kantor AI/Siap Posting yang namanya diawali ID baris (mis. vid008.mp4, vid008-final.mp4)
// → isi kolom Link Video; Status naik ke "Video" kalau masih Riset/Script.
function sinkronVideo_() {
  const props = PropertiesService.getScriptProperties();
  const indukId = props.getProperty('FOLDER_INDUK');
  if (!indukId) return { tautan: 0, catatan: 'Folder Kantor AI belum dibuat (jalankan Mulai di sini).' };
  const it = DriveApp.getFolderById(indukId).getFoldersByName('Siap Posting');
  if (!it.hasNext()) return { tautan: 0, catatan: 'Folder Siap Posting tidak ditemukan.' };
  const files = {}, fi = it.next().getFiles();
  while (fi.hasNext()) {
    const f = fi.next(), m = f.getName().match(/^(vid\d+|uji\d+)/i);
    if (m && /^video\//.test(f.getMimeType())) files[m[1].toLowerCase()] = f.getUrl();
  }
  const sh = sheetKerja_(), C = kolom_(sh), last = sh.getLastRow();
  if (last < 2 || !C['link video']) return { tautan: 0, catatan: '' };
  const v = sh.getRange(2, 1, last - 1, sh.getLastColumn()).getValues();
  const naik = ['riset', 'script'], diisi = [];
  v.forEach((r, i) => {
    const id = String(r[C['id'] - 1]).trim().toLowerCase(), url = files[id];
    if (!url || String(r[C['link video'] - 1]).trim()) return;
    sh.getRange(i + 2, C['link video']).setValue(url);
    if (naik.indexOf(String(r[C['status'] - 1]).trim().toLowerCase()) > -1) sh.getRange(i + 2, C['status']).setValue('Video');
    diisi.push(r[C['id'] - 1]);
  });
  SpreadsheetApp.flush();
  return { tautan: diisi.length, ids: diisi, catatan: '' };
}
function vinoSinkronMenu() {
  const h = sinkronVideo_();
  hasil_(h.catatan || (h.tautan ? 'Vino menautkan ' + h.tautan + ' video: ' + h.ids.join(', ') + '.\nLink Video terisi dan Status jadi "Video". Review lalu ubah ke "Siap Posting".'
    : 'Tidak ada video baru. Simpan video di Drive/Kantor AI/Siap Posting dengan nama diawali ID (mis. vid008.mp4).'));
}

// ---------- Raka: baca foto ----------
function lengkapiBaris_(sh, C, row, timpa) {
  const v = sh.getRange(row, 1, 1, sh.getLastColumn()).getValues()[0];
  const get = k => (C[k] ? String(v[C[k] - 1]).trim() : '');
  const foto = get('foto produk');
  if (!foto) throw new Error('kolom Foto Produk kosong');
  const img = ambilGambar_(foto);
  const teks = 'Judul produk: ' + (get('produk') || '(tidak ada)') + (get('keyword') ? '\nKata kunci riset: ' + get('keyword') : '');
  const out = geminiJSON_(INSTRUKSI_RAKA, [{ inlineData: { mimeType: img.mime, data: img.b64 } }, { text: teks }], {
    type: 'OBJECT',
    properties: {
      harga: { type: 'NUMBER' }, komisi: { type: 'STRING' }, terjual: { type: 'STRING' },
      keunggulan: { type: 'ARRAY', items: { type: 'STRING' } }, targetPembeli: { type: 'STRING' },
      skorVideo: { type: 'INTEGER' }, catatan: { type: 'STRING' }
    },
    required: ['keunggulan', 'targetPembeli']
  });
  if (!out.keunggulan || !out.keunggulan.length) throw new Error('Raka tidak menemukan keunggulan dari foto/judul.');
  const tulis = (k, x) => { if (C[k] && x !== '' && x !== null && x !== undefined && x !== 0 && (timpa || !get(k))) sh.getRange(row, C[k]).setValue(x); };
  tulis('harga', out.harga ? Math.round(out.harga) : '');
  tulis('komisi', satuBaris_(out.komisi));
  tulis('terjual', satuBaris_(out.terjual));
  tulis('keunggulan', out.keunggulan.slice(0, 3).map(satuBaris_).join('; '));
  tulis('target pembeli', satuBaris_(out.targetPembeli));
  if (C['keunggulan']) sh.getRange(row, C['keunggulan']).setNote('Diisi Raka (Gemini) dari foto + judul' + (out.skorVideo ? ' · skor video ' + out.skorVideo + '/5' : '') + '.' +
    (out.catatan ? '\n' + out.catatan : '') + '\nCek ulang di halaman produk sebelum tayang.');
  SpreadsheetApp.flush();
  return out;
}

// Foto dari Google Drive (link /file/d/ID atau ?id=ID) atau URL gambar biasa → base64
function ambilGambar_(url) {
  const id = (url.match(/\/d\/([-\w]{20,})/) || url.match(/[?&]id=([-\w]{20,})/) || [])[1];
  let blob = null;
  if (id) {
    try { blob = DriveApp.getFileById(id).getBlob(); } catch (e) {
      const r = UrlFetchApp.fetch('https://drive.google.com/uc?export=download&id=' + id, { muteHttpExceptions: true, followRedirects: true });
      if (r.getResponseCode() === 200) blob = r.getBlob();
    }
  } else if (/^https?:\/\//.test(url)) {
    const r = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true });
    if (r.getResponseCode() === 200) blob = r.getBlob();
  }
  if (!blob) throw new Error('Foto tidak bisa dibuka (cek akses link Foto Produk).');
  const mime = String(blob.getContentType() || '').split(';')[0];
  if (!/^image\//.test(mime)) throw new Error('Link Foto Produk bukan gambar (' + (mime || 'tipe tidak dikenal') + ').');
  return { mime: mime, b64: Utilities.base64Encode(blob.getBytes()) };
}

// ---------- Sasa: tulis script ----------
function prosesBaris_(sh, C, row) {
  const v = sh.getRange(row, 1, 1, sh.getLastColumn()).getValues()[0];
  const get = k => (C[k] ? String(v[C[k] - 1]).trim() : '');
  if (!get('produk')) throw new Error('kolom Produk kosong');
  if (!get('keunggulan')) throw new Error('kolom Keunggulan kosong (isi dulu, atau isi Foto Produk supaya Raka bisa melengkapinya)');
  const input = [
    [get('id') || get('sub_id'), get('produk'), get('harga') && 'Rp' + get('harga'), get('komisi') && 'komisi ' + get('komisi')].filter(Boolean).join(' · '),
    'Keunggulan: ' + get('keunggulan'),
    get('target pembeli') && 'Target: ' + get('target pembeli'),
    get('keyword') && 'Kata kunci riset: ' + get('keyword')
  ].filter(Boolean).join('\n');

  const parts = [];
  if (get('foto produk')) { try { const img = ambilGambar_(get('foto produk')); parts.push({ inlineData: { mimeType: img.mime, data: img.b64 } }); } catch (e) { /* tanpa foto tetap jalan */ } }
  parts.push({ text: input });
  const out = geminiJSON_(INSTRUKSI + MODE_OTOMATIS, parts, {
    type: 'OBJECT',
    properties: {
      vo: { type: 'STRING' }, breakdown: { type: 'STRING' }, promptStoryboard: { type: 'STRING' },
      promptI2V: { type: 'STRING' }, caption: { type: 'STRING' }, catatanVino: { type: 'STRING' }
    },
    required: ['vo', 'breakdown', 'promptStoryboard', 'promptI2V', 'caption']
  });
  if (!out.vo || !out.promptI2V || !out.promptStoryboard || !out.caption) throw new Error('Jawaban Gemini tidak lengkap.');
  const note = [out.catatanVino && 'Catatan untuk Vino:\n' + out.catatanVino, get('foto produk') && 'Foto referensi: ' + get('foto produk')].filter(Boolean).join('\n\n');
  sh.getRange(row, C['script']).setValue(satuBaris_(out.vo)).setNote('Breakdown 4 scene (blok 10 detik):\n' + String(out.breakdown || '').trim());
  if (C['prompt storyboard']) sh.getRange(row, C['prompt storyboard']).setValue(String(out.promptStoryboard).trim());
  sh.getRange(row, C['prompt flow']).setValue(String(out.promptI2V).trim()).setNote(note);
  sh.getRange(row, C['caption']).setValue(satuBaris_(out.caption));
  sh.getRange(row, C['status']).setValue(STATUS_KE);
  SpreadsheetApp.flush();
}

// ---------- Gemini ----------
function geminiJSON_(system, parts, schema) {
  const props = PropertiesService.getScriptProperties();
  const key = props.getProperty('GEMINI_API_KEY');
  if (!key) throw new Error('API key belum diatur (menu Kantor AI → Atur Gemini API key)');
  const model = props.getProperty('GEMINI_MODEL') || MODEL_DEFAULT;
  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: parts }],
    generationConfig: { responseMimeType: 'application/json', responseSchema: schema }
  };
  // Model utama dulu; kalau sedang penuh (429/5xx) atau lambat, pindah ke cadangan.
  const urutan = [model].concat(MODEL_CADANGAN.filter(m => m !== model));
  let j = null, code = 0; const catatan = [];
  // Dua putaran: kalau semua model penuh (429/5xx), tunggu 15 detik lalu coba sekali lagi.
  for (let putaran = 0; putaran < 2 && code !== 200; putaran++) {
  if (putaran) { if (Date.now() - MULAI_MS > BATAS_WAKTU_MS) break; Utilities.sleep(15000); catatan.push('(coba lagi setelah 15 detik)'); }
  for (const m of urutan) {
    if (catatan.length && Date.now() - MULAI_MS > BATAS_KERAS_MS) { catatan.push('(waktu habis, model lain dicoba di jalan berikutnya)'); break; }
    try {
      const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + m + ':generateContent', {
        method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key },
        payload: JSON.stringify(body), muteHttpExceptions: true
      });
      code = res.getResponseCode();
      j = JSON.parse(res.getContentText() || '{}');
    } catch (e) { code = 0; j = { error: { message: e.message } }; }
    if (code === 200) break;
    catatan.push(m + ': ' + (code || 'timeout') + ' ' + ((j.error && j.error.message) || '').slice(0, 80));
    if (code !== 0 && code !== 404 && code !== 429 && code < 500) { putaran = 9; break; }   // error key/permintaan: jangan coba lagi
  }
  }
  if (code !== 200) throw new Error('Gemini API gagal.\n' + catatan.join('\n'));
  const text = (((j.candidates || [])[0] || {}).content || { parts: [] }).parts.map(p => p.text || '').join('');
  if (!text) throw new Error('Gemini tidak mengembalikan teks (mungkin diblokir filter keamanan).');
  return JSON.parse(text);
}

// ---------- uji coba & key ----------
// Menambah/memakai ulang 1 baris contoh bertanda [UJI] lalu langsung membuatkan script-nya.
function ujiCoba() {
  MULAI_MS = Date.now();
  const ui = SpreadsheetApp.getUi(), sh = sheetKerja_(), C = kolom_(sh);
  let row = sh.getLastRow() + 1;
  if (C['id'] && sh.getLastRow() >= 2) {
    const ids = sh.getRange(2, C['id'], sh.getLastRow() - 1, 1).getValues();
    const i = ids.findIndex(r => String(r[0]).trim() === 'uji001');
    if (i > -1) row = i + 2;
  }
  const isi = { 'id': 'uji001', 'produk': '[UJI] Lampu Tidur Sensor Gerak USB', 'harga': 32000, 'komisi': '12%',
    'keunggulan': 'Nyala otomatis saat ada gerakan; Tempel magnet tanpa bor; Isi ulang USB', 'sub_id': 'uji001', 'status': STATUS_DARI };
  Object.keys(isi).forEach(k => { if (C[k]) sh.getRange(row, C[k]).setValue(isi[k]); });
  sh.setActiveRange(sh.getRange(row, 1));
  SpreadsheetApp.flush();
  try {
    prosesBaris_(sh, C, row);
    ui.alert('Uji coba berhasil (baris ' + row + ').\n\nCek kolom Script, Prompt Flow, Caption. Arahkan kursor ke sel Prompt Flow untuk catatan Vino.\n\nHapus baris [UJI] ini setelah selesai, supaya dashboard hanya berisi data nyata.');
  } catch (e) { ui.alert('Uji coba gagal di baris ' + row + ':\n' + e.message); }
}

function aturApiKey() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('Gemini API key', 'Tempel API key dari aistudio.google.com/apikey.\nKey disimpan di Script Properties, tidak ditulis di sheet.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const key = r.getResponseText().trim();
  if (!/^[\w.\-]{20,}$/.test(key)) { ui.alert('Format key tidak dikenali. Salin ulang key dari aistudio.google.com/apikey (tanpa spasi).'); return; }
  PropertiesService.getScriptProperties().setProperty('GEMINI_API_KEY', key);
  ui.alert('Key tersimpan.');
}

// ---------- jalur data untuk dashboard ----------
// Web app: .../exec?k=<KUNCI> mengembalikan isi Papan Kerja sebagai CSV.
// KUNCI ada di Rahasia.gs (tidak ikut ke Git). Tanpa kunci yang benar: ditolak.
function doGet(e) {
  const kunci = typeof DASHBOARD_KEY === 'string' ? DASHBOARD_KEY : '';
  if (!kunci || !e || !e.parameter || e.parameter.k !== kunci)
    return ContentService.createTextOutput('akses ditolak').setMimeType(ContentService.MimeType.TEXT);
  const v = sheetKerja_().getDataRange().getDisplayValues();
  const csv = v.map(r => r.map(x => /[",\n\r]/.test(x) ? '"' + String(x).replace(/"/g, '""') + '"' : x).join(',')).join('\n');
  return ContentService.createTextOutput(csv).setMimeType(ContentService.MimeType.CSV);
}

// ---------- bantu ----------
function norm_(s) { return String(s == null ? '' : s).trim().toLowerCase().replace(/\s+/g, ' '); }
function sheetKerja_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheets().find(s => kolomMentah_(s).indexOf('status') > -1);
  if (!sh) throw new Error('Tidak ada sheet dengan kolom "Status". Jalankan Kantor AI → Mulai di sini.');
  return sh;
}
function kolomMentah_(sh) {
  if (sh.getLastColumn() < 1) return [];
  return sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(norm_);
}
function kolom_(sh) {
  const C = {};
  kolomMentah_(sh).forEach((h, i) => { if (h && !C[h]) C[h] = i + 1; });
  const wajib = ['id', 'produk', 'keunggulan', 'script', 'prompt flow', 'caption', 'status'];
  const kurang = wajib.filter(k => !C[k]);
  if (kurang.length) throw new Error('Kolom tidak ditemukan: ' + kurang.join(', ') + '. Jalankan Kantor AI → Mulai di sini.');
  return C;
}
function keTanggal_(x) {
  if (x instanceof Date) return x;
  const m = String(x || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  return m ? new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)) : null;
}
function satuBaris_(s) { return String(s == null ? '' : s).replace(/\s*\r?\n\s*/g, ' ').trim(); }
function hasil_(msg) {
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) { console.log(msg); }   // trigger tidak punya UI
}

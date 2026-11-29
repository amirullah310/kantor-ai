/**
 * Kantor AI — otomatisasi Sasa (Agent 2) di dalam Google Sheets "Kantor AI".
 * Baris berstatus "Riset" → Gemini API → isi kolom Script, Prompt Flow, Caption → Status "Script".
 *
 * JANGAN edit file ini langsung di repo: sumbernya Code.template.gs + prompts/gem-script-affiliate.md,
 * lalu jalankan  node automation/build-apps-script.mjs  untuk membuat Code.gs.
 *
 * API key disimpan di Script Properties (menu Kantor AI → Atur Gemini API key), bukan di kode.
 */

const STATUS_DARI = 'Riset';
const STATUS_KE = 'Script';
const MAKS_PER_JALAN = 5;            // batas baris per sekali proses (hemat kuota gratis)
const MODEL_DEFAULT = 'gemini-flash-latest';
// Dicoba berurutan kalau model utama sedang penuh. Nama model bisa berubah: cek aistudio.google.com.
const MODEL_CADANGAN = ['gemini-flash-latest', 'gemini-3.8-flash', 'gemini-flash-lite-latest'];

const INSTRUKSI = /*INSTRUKSI*/'';

const MODE_OTOMATIS = '\n\nMODE OTOMATIS (dipanggil dari Google Sheets): abaikan bagian FORMAT JAWABAN di atas. ' +
  'Jawab HANYA dengan JSON sesuai skema: script = voice-over per bagian digabung " / " (satu baris); ' +
  'promptFlow = "A1: ... || A2: ... || A3: ..." (satu baris, bahasa Inggris); caption = caption + hashtag (satu baris); ' +
  'catatanVino = maksimal 3 poin singkat. Semua aturan isi tetap berlaku.';

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Kantor AI')
    .addItem('▶ Mulai di sini (setup sekali)', 'mulaiDiSini')
    .addItem('🧪 Uji coba dengan produk contoh', 'ujiCoba')
    .addSeparator()
    .addItem('Buat script untuk baris terpilih', 'buatScriptBarisTerpilih')
    .addItem('Proses semua baris "Riset"', 'prosesSemuaRiset')
    .addSeparator()
    .addItem('Aktifkan otomatis tiap jam', 'aktifkanOtomatis')
    .addItem('Matikan otomatis', 'matikanOtomatis')
    .addSeparator()
    .addItem('Atur Gemini API key', 'aturApiKey')
    .addToUi();
}

// ---------- setup sekali ----------
const HEADER = ['ID', 'Produk', 'Harga', 'Komisi', 'Keunggulan', 'Link', 'Sub_id', 'Script', 'Prompt Flow', 'Caption', 'Link Video', 'Status', 'Tgl Tayang', 'Klik', 'Komisi Didapat'];
const STATUS_LIST = ['Riset', 'Script', 'Video', 'Siap Posting', 'Tayang'];

function mulaiDiSini() {
  const ui = SpreadsheetApp.getUi(), ss = SpreadsheetApp.getActiveSpreadsheet();
  // 1) kolom & format
  const sh = ss.getSheets()[0];
  if (sh.getLastRow() === 0 || !String(sh.getRange(1, 1).getValue()).trim()) {
    sh.setName('Papan Kerja');
    sh.getRange(1, 1, 1, HEADER.length).setValues([HEADER]).setFontWeight('bold').setBackground('#188038').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    const n = sh.getMaxRows() - 1;
    sh.getRange(2, 12, n, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUS_LIST, true).setAllowInvalid(false).build());
    sh.getRange(2, 13, n, 1).setNumberFormat('dd/mm/yyyy');
    sh.getRange(2, 3, n, 1).setNumberFormat('#,##0');
    sh.getRange(2, 14, n, 2).setNumberFormat('#,##0');
    sh.setColumnWidths(8, 3, 320);
    sh.getRange(2, 8, n, 3).setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);
  }
  // 2) folder Drive di sebelah file Sheets ini
  const props = PropertiesService.getScriptProperties();
  let info = '';
  if (!props.getProperty('FOLDER_INDUK')) {
    const induk = DriveApp.createFolder('Kantor AI');
    induk.createFolder('Foto Produk'); induk.createFolder('Siap Posting');
    DriveApp.getFileById(ss.getId()).moveTo(induk);
    props.setProperty('FOLDER_INDUK', induk.getId());
    info = '\nFolder Drive "Kantor AI" dibuat (berisi Foto Produk, Siap Posting, dan file Sheets ini):\n' + induk.getUrl();
  }
  // 3) API key
  if (!props.getProperty('GEMINI_API_KEY')) aturApiKey();
  ui.alert('Setup selesai.' + info + '\n\nLangkah berikut: isi 1 baris produk dengan Status "Riset", klik barisnya, lalu Kantor AI → Buat script untuk baris terpilih.');
}

// Menambah 1 baris contoh bertanda [UJI] lalu langsung membuatkan script-nya.
function ujiCoba() {
  const ui = SpreadsheetApp.getUi(), sh = sheetKerja_(), C = kolom_(sh);
  // pakai ulang baris uji001 yang sudah ada (mis. dari percobaan yang gagal)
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

// ---------- menu ----------
function aturApiKey() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('Gemini API key', 'Tempel API key dari aistudio.google.com/apikey.\nKey disimpan di Script Properties, tidak ditulis di sheet.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const key = r.getResponseText().trim();
  if (!/^[\w.\-]{20,}$/.test(key)) { ui.alert('Format key tidak dikenali. Salin ulang key dari aistudio.google.com/apikey (tanpa spasi).'); return; }
  PropertiesService.getScriptProperties().setProperty('GEMINI_API_KEY', key);
  ui.alert('Key tersimpan.');
}

function buatScriptBarisTerpilih() {
  const sh = sheetKerja_(), ui = SpreadsheetApp.getUi();
  const row = sh.getActiveRange().getRow();
  if (row < 2) { ui.alert('Pilih sel di baris produk (bukan header).'); return; }
  const C = kolom_(sh);
  const status = String(sh.getRange(row, C['status']).getValue()).trim();
  if (status.toLowerCase() !== STATUS_DARI.toLowerCase()) {
    const r = ui.alert('Status baris ini "' + status + '", bukan "' + STATUS_DARI + '". Tetap buat script (isi lama ditimpa)?', ui.ButtonSet.YES_NO);
    if (r !== ui.Button.YES) return;
  }
  try { prosesBaris_(sh, C, row); ui.alert('Selesai: baris ' + row + ' → Status "' + STATUS_KE + '". Cek hasilnya sebelum dipakai Vino.'); }
  catch (e) { ui.alert('Gagal di baris ' + row + ':\n' + e.message); }
}

function prosesSemuaRiset() {
  const sh = sheetKerja_(), C = kolom_(sh);
  const last = sh.getLastRow(); if (last < 2) return hasil_('Belum ada baris produk.');
  const statuses = sh.getRange(2, C['status'], last - 1, 1).getValues();
  const scripts = sh.getRange(2, C['script'], last - 1, 1).getValues();
  let ok = 0, gagal = [], sisa = 0;
  for (let i = 0; i < statuses.length; i++) {
    if (String(statuses[i][0]).trim().toLowerCase() !== STATUS_DARI.toLowerCase()) continue;
    if (String(scripts[i][0]).trim()) continue;              // sudah ada script, jangan timpa
    if (ok + gagal.length >= MAKS_PER_JALAN) { sisa++; continue; }
    try { prosesBaris_(sh, C, i + 2); ok++; }
    catch (e) { gagal.push('baris ' + (i + 2) + ': ' + e.message); }
  }
  hasil_(ok + ' baris dibuatkan script.' + (sisa ? ' ' + sisa + ' baris menunggu jalan berikutnya.' : '') + (gagal.length ? '\nGagal:\n' + gagal.join('\n') : ''));
}

function aktifkanOtomatis() {
  matikanOtomatis(true);
  ScriptApp.newTrigger('prosesSemuaRiset').timeBased().everyHours(1).create();
  hasil_('Otomatis aktif: tiap jam baris "' + STATUS_DARI + '" yang belum punya script akan diproses (maks ' + MAKS_PER_JALAN + ' per jam).');
}
function matikanOtomatis(diam) {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'prosesSemuaRiset').forEach(t => ScriptApp.deleteTrigger(t));
  if (diam !== true) hasil_('Otomatis dimatikan.');
}

// ---------- inti ----------
function prosesBaris_(sh, C, row) {
  const width = sh.getLastColumn();
  const v = sh.getRange(row, 1, 1, width).getValues()[0];
  const get = k => (C[k] ? String(v[C[k] - 1]).trim() : '');
  if (!get('produk')) throw new Error('kolom Produk kosong');
  if (!get('keunggulan')) throw new Error('kolom Keunggulan kosong (isi dulu dari Raka)');
  const input = [
    [get('id') || get('sub_id'), get('produk'), get('harga') && 'Rp' + get('harga'), get('komisi') && 'komisi ' + get('komisi')].filter(Boolean).join(' · '),
    'Keunggulan: ' + get('keunggulan')
  ].join('\n');

  const out = panggilGemini_(input);
  sh.getRange(row, C['script']).setValue(satuBaris_(out.script));
  sh.getRange(row, C['prompt flow']).setValue(satuBaris_(out.promptFlow)).setNote(out.catatanVino ? 'Catatan untuk Vino:\n' + out.catatanVino : '');
  sh.getRange(row, C['caption']).setValue(satuBaris_(out.caption));
  sh.getRange(row, C['status']).setValue(STATUS_KE);
  SpreadsheetApp.flush();
}

function panggilGemini_(input) {
  const props = PropertiesService.getScriptProperties();
  const key = props.getProperty('GEMINI_API_KEY');
  if (!key) throw new Error('API key belum diatur (menu Kantor AI → Atur Gemini API key)');
  const model = props.getProperty('GEMINI_MODEL') || MODEL_DEFAULT;
  const body = {
    systemInstruction: { parts: [{ text: INSTRUKSI + MODE_OTOMATIS }] },
    contents: [{ role: 'user', parts: [{ text: input }] }],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: { script: { type: 'STRING' }, promptFlow: { type: 'STRING' }, caption: { type: 'STRING' }, catatanVino: { type: 'STRING' } },
        required: ['script', 'promptFlow', 'caption']
      }
    }
  };
  // Model utama dulu; kalau sedang penuh (429/5xx) atau lambat, pindah ke cadangan.
  const urutan = [model].concat(MODEL_CADANGAN.filter(m => m !== model));
  let j = null, code = 0, catatan = [];
  for (const m of urutan) {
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
    if (code !== 0 && code !== 404 && code !== 429 && code < 500) break;   // error key/permintaan: jangan coba model lain
  }
  if (code !== 200) throw new Error('Gemini API gagal.\n' + catatan.join('\n'));
  const text = (((j.candidates || [])[0] || {}).content || { parts: [] }).parts.map(p => p.text || '').join('');
  if (!text) throw new Error('Gemini tidak mengembalikan teks (mungkin diblokir filter keamanan).');
  const out = JSON.parse(text);
  if (!out.script || !out.promptFlow || !out.caption) throw new Error('Jawaban Gemini tidak lengkap.');
  return out;
}

// ---------- bantu ----------
function sheetKerja_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheets().find(s => kolomMentah_(s).indexOf('status') > -1);
  if (!sh) throw new Error('Tidak ada sheet dengan kolom "Status". Pakai header dari sheets/template.csv.');
  return sh;
}
function kolomMentah_(sh) {
  if (sh.getLastColumn() < 1) return [];
  return sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(h => String(h).trim().toLowerCase().replace(/\s+/g, ' '));
}
function kolom_(sh) {
  const C = {};
  kolomMentah_(sh).forEach((h, i) => { if (h && !C[h]) C[h] = i + 1; });
  const wajib = ['produk', 'keunggulan', 'script', 'prompt flow', 'caption', 'status'];
  const kurang = wajib.filter(k => !C[k]);
  if (kurang.length) throw new Error('Kolom tidak ditemukan: ' + kurang.join(', '));
  return C;
}
function satuBaris_(s) { return String(s || '').replace(/\s*\r?\n\s*/g, ' ').trim(); }
function hasil_(msg) {
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) { console.log(msg); }   // trigger tidak punya UI
}

// Jalankan: node dashboard/test/sheets.test.js
const assert = require('assert');
const S = require('../sheets.js');

const csv = [
  'ID,Produk,Harga,Komisi,Keunggulan,Link,Sub_id,Script,Prompt Flow,Caption,Link Video,Status,Tgl Tayang,Klik,Komisi Didapat',
  'vid001,Lampu Sensor,32000,12%,"Nyala otomatis; Tanpa bor",https://s.shopee.co.id/x,vid001,"Masih meraba saklar?\nBaris dua, ada ""kutip""",A1: ...,Caption,https://drive/x,Tayang,27/11/2026,120,"Rp12.500"',
  'vid002,Botol 1L,45900,8%,a;b;c,,vid002,,,,,Siap Posting,,,',
  'vid003,Kipas Mini,55000,10%,a;b;c,,vid003,s,p,c,,video,,,',
  'vid004,Tas Lipat,30000,9%,a;b;c,,vid004,s,p,c,,Script,,,',
  'vid005,Rak Bumbu,40000,7%,a;b;c,,vid005,,,,,Riset,,,',
  'vid006,Salah Status,40000,7%,a;b;c,,vid006,,,,,Draft,,,',
  ',,,,,,,,,,,,,,',
  ''
].join('\r\n');

const rows = S.parseCSV(csv);
assert.strictEqual(rows[1][7], 'Masih meraba saklar?\nBaris dua, ada "kutip"', 'sel multi-baris + kutip');
assert.strictEqual(rows[1].length, 15);

const d = S.analyse(rows);
assert.deepStrictEqual(d.counts, [5, 4, 3, 1], 'hitungan kumulatif');
assert.deepStrictEqual(d.perStatus, [1, 1, 1, 1, 1]);
assert.strictEqual(d.unknown, 1, 'status "Draft" dilewati');
assert.strictEqual(d.klik, 120);
assert.strictEqual(d.komisi, 12500);
assert.deepStrictEqual(d.missing, []);
const t = new Date(d.items[0].tgl);
assert.deepStrictEqual([t.getFullYear(), t.getMonth() + 1, t.getDate()], [2026, 11, 27]);

// angka format Indonesia / internasional
assert.strictEqual(S.parseNum('Rp 1.234.567'), 1234567);
assert.strictEqual(S.parseNum('12,5'), 12.5);
assert.strictEqual(S.parseNum('1.234,50'), 1234.5);
assert.strictEqual(S.parseNum('1,234.50'), 1234.5);
assert.strictEqual(S.parseNum('12.500'), 12500);
assert.strictEqual(S.parseNum(''), 0);

// tanggal
assert.ok(S.parseDate('2026-11-27'));
assert.ok(S.parseDate('27-11-2026 19.30'));
assert.strictEqual(S.parseDate('31/02/2026'), null);
assert.strictEqual(S.parseDate('besok'), null);

// header salah
assert.throws(() => S.analyse(S.parseCSV('a,b\n1,2')), /Status/);
// template kosong
assert.deepStrictEqual(S.analyse(S.parseCSV(require('fs').readFileSync(__dirname + '/../../sheets/template.csv', 'utf8'))).counts, [0, 0, 0, 0]);

// link
assert.ok(S.checkUrl('https://docs.google.com/spreadsheets/d/abc/edit#gid=0'));
assert.strictEqual(S.checkUrl('https://docs.google.com/spreadsheets/d/e/2PACX-x/pub?gid=0&single=true&output=csv'), '');
assert.ok(S.checkUrl('http://contoh.com/a.csv'));

console.log('Semua tes sheets.js lulus.');

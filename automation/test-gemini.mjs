// Tes Gemini API key + instruksi Gem "Script Affiliate".
// Jalankan dari root project:  node automation/test-gemini.mjs
// Key dibaca dari .env (GEMINI_API_KEY) dan TIDAK pernah dicetak.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const env = Object.fromEntries(
  readFileSync(join(root, '.env'), 'utf8').split(/\r?\n/)
    .map(l => l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)).filter(Boolean)
    .map(m => [m[1], m[2].replace(/^["']|["']$/g, '')])
);
const KEY = env.GEMINI_API_KEY;
if (!KEY) { console.error('GEMINI_API_KEY kosong di .env'); process.exit(1); }
const API = 'https://generativelanguage.googleapis.com/v1beta';
const H = { 'x-goog-api-key': KEY, 'content-type': 'application/json' };

// 1) cek key + cari model "flash" yang tersedia
const lr = await fetch(`${API}/models?pageSize=200`, { headers: H });
if (!lr.ok) { console.error('Key ditolak:', lr.status, (await lr.text()).slice(0, 300)); process.exit(1); }
const models = (await lr.json()).models
  .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
  .map(m => m.name.replace('models/', ''));
const pick = env.GEMINI_MODEL || (models.includes('gemini-flash-latest') && 'gemini-flash-latest') || models.find(n => /^gemini-[\d.]+-flash$/.test(n)) || models.find(n => /flash/.test(n) && !/(image|tts|audio|live|exp|preview)/.test(n)) || models[0];
console.log('Key OK. Model teks tersedia:', models.filter(n => /^gemini/.test(n)).join(', '));
console.log('Dipakai:', pick, '\n');

// 2) tes instruksi Gem Sasa dengan contoh produk
const md = readFileSync(join(root, 'prompts', 'gem-script-affiliate.md'), 'utf8');
const instr = md.split('## INSTRUKSI')[1].match(/```\r?\n([\s\S]*?)```/)[1];
const input = `vid001 · Lampu Tidur Sensor Gerak USB · Rp32.000 · komisi 12%
Keunggulan: Nyala otomatis saat ada gerakan; Tempel magnet tanpa bor; Isi ulang USB
Target: anak kos / orang tua yang sering ke kamar mandi malam-malam dan tidak mau menyalakan lampu utama.`;
const r = await fetch(`${API}/models/${pick}:generateContent`, {
  method: 'POST', headers: H,
  body: JSON.stringify({ systemInstruction: { parts: [{ text: instr }] }, contents: [{ role: 'user', parts: [{ text: input }] }] })
});
const j = await r.json();
if (!r.ok) { console.error('Gagal generate:', r.status, JSON.stringify(j).slice(0, 400)); process.exit(1); }
console.log(j.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || JSON.stringify(j).slice(0, 400));

// Membuat automation/apps-script/Code.gs dari template + instruksi Gem Sasa.
// Jalankan ulang setiap kali prompts/gem-script-affiliate.md diubah:  node automation/build-apps-script.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const md = readFileSync(join(here, '..', 'prompts', 'gem-script-affiliate.md'), 'utf8');
const m = md.split('## INSTRUKSI')[1]?.match(/```\r?\n([\s\S]*?)```/);
if (!m) throw new Error('Blok INSTRUKSI tidak ditemukan di gem-script-affiliate.md');
const tpl = readFileSync(join(here, 'apps-script', 'Code.template.gs'), 'utf8');
const out = tpl
  .replace(/^ \* JANGAN edit[\s\S]*?Code\.gs\.\n/m, ' * File HASIL BUILD — salin seluruh isi file ini ke editor Apps Script.\n')
  .replace("/*INSTRUKSI*/''", JSON.stringify(m[1].trim()));
writeFileSync(join(here, 'apps-script', 'Code.gs'), out);
console.log('Code.gs dibuat (' + out.length + ' karakter).');

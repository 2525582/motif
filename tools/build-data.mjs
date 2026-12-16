// MOTIF data builder: extracts real data from AFTERIMAGE / ABYSS / PROMPT VAULT local sources.
// Run: node tools/build-data.mjs   (does not modify the source sites)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ws = path.resolve(root, '..');
const read = p => fs.readFileSync(p, 'utf8');

// Extract a JS literal assigned after `marker`, by bracket matching (string-aware).
function extractLiteral(src, marker) {
  const i = src.indexOf(marker);
  if (i < 0) throw new Error('marker not found: ' + marker);
  let j = i + marker.length;
  while (src[j] !== '[' && src[j] !== '{') j++;
  const open = src[j], close = open === '[' ? ']' : '}';
  let depth = 0, inStr = null, esc = false;
  for (let k = j; k < src.length; k++) {
    const c = src[k];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === inStr) inStr = null; continue; }
    if (c === '"' || c === "'" || c === '`') { inStr = c; continue; }
    if (c === open) depth++;
    else if (c === close) { depth--; if (depth === 0) return src.slice(j, k + 1); }
  }
  throw new Error('unbalanced literal: ' + marker);
}
const evalLit = (src, marker) => eval('(' + extractLiteral(src, marker) + ')');

const after = read(path.join(ws, 'afterimage-site/script.js'));
const charsRaw = evalLit(after, 'const characters =');
const wantedRaw = evalLit(after, 'const wantedList =');
const abyss = read(path.join(ws, 'abyss-site/index.html'));
const pixai = evalLit(abyss, 'var PIXAI_PROMPTS=');
const vault = read(path.join(ws, 'prompt-vault-site/index.html'));
const preset100 = evalLit(vault, 'const PRESET100=');
const presetNeg = evalLit(vault, 'const PRESET_NEG=');
console.log('source counts:', charsRaw.length, wantedRaw.length, Object.keys(pixai).length, preset100.length);

// ABYSS prompt key by character image basename (chrono.jpg -> chrono, core.jpg -> core, alias.jpg -> alias)
const pad = n => String(n).padStart(3, '0');
const DATE = '2026-12-16';
let seq = 0;
const characters = [], prompts = [], visuals = [];

// --- characters (18) ---
const allChars = [
  ...charsRaw.map(c => ({ ...c, _wanted: false })),
  ...wantedRaw.map(w => ({
    id: w.code, name: w.name, reading: w.reading, image: w.image, role: 'WANTED — ' + w.threat,
    quote: '', appearance: w.sighting, personality: '', background: (w.facts || []).join('\n'),
    ability: '', likes: '', dislikes: '', relationships: '', _wanted: true, threat: w.threat, facts: w.facts
  }))
];
allChars.forEach((c, idx) => {
  const key = path.basename(c.image).replace(/\.[^.]+$/, '');
  const isAbyss = !!pixai[key];
  const series = c._wanted ? 'WANTED' : (isAbyss ? 'ABYSS' : 'AFTERIMAGE');
  const id = 'CHR-' + pad(idx + 1);
  const imgName = path.basename(c.image);
  fs.copyFileSync(path.join(ws, 'afterimage-site', c.image), path.join(root, 'images/characters', imgName));
  characters.push({
    id, recordNo: c._wanted ? c.id : 'RECORD ' + c.id, name: c.name, reading: c.reading || '',
    series, role: c.role || '', quote: c.quote || '', color: c.color || '',
    description: c.appearance || '', appearance: c.appearance || '', personality: c.personality || '',
    background: c.background || '', ability: c.ability || '', likes: c.likes || '', dislikes: c.dislikes || '',
    relationships: c.relationships || '', facts: c.facts || [], threat: c.threat || '',
    source: c.source || '', image: 'images/characters/' + imgName,
    tags: [series], promptKey: isAbyss ? key : '',
    relatedCharacters: [], relatedPrompts: [], relatedVisuals: [],
    featured: [0, 1, 4, 14].includes(idx), addedAt: DATE, seq: ++seq
  });
});

// --- prompts: vault 100 ---
preset100.forEach((p, i) => {
  const [kind, folder, title, sub, tags, text] = p;
  const code = title.slice(0, 3); // C01 / B01
  const imgName = code.toLowerCase() + '.jpg';
  fs.copyFileSync(path.join(ws, 'prompt-vault-site/images/preset', imgName), path.join(root, 'images/prompts', imgName));
  prompts.push({
    id: 'PRM-' + pad(i + 1), code, title, category: kind === 'out' ? 'OUTFIT' : 'BACKGROUND',
    folder, prompt: text, negative: presetNeg[kind] || '', description: sub || '',
    image: 'images/prompts/' + imgName, tags: tags || [],
    relatedCharacters: [], relatedPrompts: [], relatedVisuals: [],
    featured: ['C01', 'C24', 'B01', 'B17'].includes(code), addedAt: DATE, seq: ++seq
  });
});

// --- prompts: ABYSS character 10 (single source; character detail reads from here) ---
characters.filter(c => c.promptKey).forEach(c => {
  const n = prompts.length + 1;
  prompts.push({
    id: 'PRM-' + pad(n), code: c.recordNo, title: c.name + '（' + c.reading + '）',
    category: 'CHARACTER', folder: 'ABYSS', prompt: pixai[c.promptKey], negative: '',
    description: c.role, image: c.image, tags: ['ABYSS', c.name],
    relatedCharacters: [c.id], relatedPrompts: [], relatedVisuals: [],
    featured: c.name === 'CHRONO', addedAt: DATE, seq: ++seq
  });
  c.relatedPrompts.push('PRM-' + pad(n));
});

// --- visuals: character images 18 + prompt examples 100 ---
characters.forEach(c => {
  const id = 'VIS-' + pad(visuals.length + 1);
  visuals.push({
    id, title: c.name + '（' + c.reading + '）', image: c.image, description: c.quote || c.appearance || '',
    category: 'CHARACTER', series: c.series, tags: [c.series, c.name],
    relatedCharacters: [c.id], relatedPrompts: [...c.relatedPrompts],
    featured: c.featured, addedAt: DATE, seq: ++seq
  });
  c.relatedVisuals.push(id);
  c.relatedPrompts.forEach(pid => prompts.find(p => p.id === pid).relatedVisuals.push(id));
});
prompts.slice(0, 100).forEach(p => {
  const id = 'VIS-' + pad(visuals.length + 1);
  visuals.push({
    id, title: p.title, image: p.image, description: p.description,
    category: p.category, series: p.folder, tags: [...p.tags],
    relatedCharacters: [], relatedPrompts: [p.id],
    featured: p.featured, addedAt: DATE, seq: ++seq
  });
  p.relatedVisuals.push(id);
});

// related characters = same series
characters.forEach(c => {
  c.relatedCharacters = characters.filter(o => o.id !== c.id && o.series === c.series).map(o => o.id);
});
// related prompts = same category+folder neighbours (vault) / same category (character)
prompts.forEach(p => {
  p.relatedPrompts = prompts.filter(o => o.id !== p.id && o.category === p.category && o.folder === p.folder).slice(0, 6).map(o => o.id);
});

// --- collections & tags ---
const collections = [
  { id: 'COL-001', title: 'ABYSS SUBJECTS', description: 'ABYSS組10人と、その生成プロンプト・画像。', items: [...characters.filter(c => c.series === 'ABYSS').map(c => c.id), ...prompts.filter(p => p.category === 'CHARACTER').map(p => p.id)] },
  { id: 'COL-002', title: 'WANTED', description: '指名手配3人。', items: characters.filter(c => c.series === 'WANTED').map(c => c.id) },
  { id: 'COL-003', title: 'OUTFIT LIBRARY', description: '衣装プロンプト50件。', items: prompts.filter(p => p.category === 'OUTFIT').map(p => p.id) },
  { id: 'COL-004', title: 'BACKGROUND LIBRARY', description: '背景プロンプト50件。', items: prompts.filter(p => p.category === 'BACKGROUND').map(p => p.id) }
];
const tagCount = new Map();
[...characters, ...prompts, ...visuals].forEach(x => (x.tags || []).forEach(t => tagCount.set(t, (tagCount.get(t) || 0) + 1)));
const tags = [...tagCount.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ja'))
  .map(([name, count], i) => ({ id: 'TAG-' + pad(i + 1), name, count }));

const write = (name, data) => fs.writeFileSync(path.join(root, 'data', name), JSON.stringify(data, null, 1) + '\n');
write('characters.json', characters); write('prompts.json', prompts); write('visuals.json', visuals);
write('collections.json', collections); write('tags.json', tags);
console.log('built:', characters.length, 'characters /', prompts.length, 'prompts /', visuals.length, 'visuals /', collections.length, 'collections /', tags.length, 'tags');
console.log('abyss prompts linked:', characters.filter(c => c.relatedPrompts.length).length, 'characters');

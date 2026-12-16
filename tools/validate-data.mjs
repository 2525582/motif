// MOTIF data validator: duplicate IDs, broken relations, missing images.
// Run: node tools/validate-data.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const load = n => JSON.parse(fs.readFileSync(path.join(root, 'data', n), 'utf8'));
const chars = load('characters.json'), prompts = load('prompts.json'), visuals = load('visuals.json');
const collections = load('collections.json'), tags = load('tags.json');
const all = [...chars, ...prompts, ...visuals];
const ids = new Set(); let errors = 0, warnings = 0;
const err = m => { console.log('ERROR', m); errors++; };
const warn = m => { console.log('WARN ', m); warnings++; };

all.forEach(x => { if (!x.id) err('missing id: ' + JSON.stringify(x).slice(0, 80)); else if (ids.has(x.id)) err('duplicate id: ' + x.id); ids.add(x.id); });
collections.forEach(c => { if (ids.has(c.id)) err('duplicate id: ' + c.id); ids.add(c.id); });
const checkRefs = (x, fields) => fields.forEach(f => (x[f] || []).forEach(r => { if (!ids.has(r)) err(`${x.id}.${f} -> broken ref ${r}`); }));
chars.forEach(c => checkRefs(c, ['relatedCharacters', 'relatedPrompts', 'relatedVisuals']));
prompts.forEach(p => checkRefs(p, ['relatedCharacters', 'relatedPrompts', 'relatedVisuals']));
visuals.forEach(v => checkRefs(v, ['relatedCharacters', 'relatedPrompts']));
collections.forEach(c => c.items.forEach(r => { if (!ids.has(r)) err(`${c.id}.items -> broken ref ${r}`); }));

all.forEach(x => {
  if (x.image) { if (!fs.existsSync(path.join(root, x.image))) err(`${x.id} image missing: ${x.image}`); }
  else warn(`${x.id} has no image (allowed)`);
  if (!x.addedAt) err(`${x.id} missing addedAt`);
  if (typeof x.featured !== 'boolean') err(`${x.id} featured is not boolean`);
});
prompts.forEach(p => { if (!p.prompt) err(`${p.id} empty prompt text`); });
const tagNames = new Set(tags.map(t => t.name));
all.forEach(x => (x.tags || []).forEach(t => { if (!tagNames.has(t)) err(`${x.id} tag not in tags.json: ${t}`); }));
// cross-reference symmetry character <-> prompt
chars.forEach(c => c.relatedPrompts.forEach(pid => {
  const p = prompts.find(x => x.id === pid);
  if (p && !p.relatedCharacters.includes(c.id)) err(`${c.id} -> ${pid} not linked back`);
}));

console.log(`\ncharacters=${chars.length} prompts=${prompts.length} (OUTFIT=${prompts.filter(p=>p.category==='OUTFIT').length} BACKGROUND=${prompts.filter(p=>p.category==='BACKGROUND').length} CHARACTER=${prompts.filter(p=>p.category==='CHARACTER').length}) visuals=${visuals.length} collections=${collections.length} tags=${tags.length}`);
console.log(`characters with prompt: ${chars.filter(c=>c.relatedPrompts.length).length} / without: ${chars.filter(c=>!c.relatedPrompts.length).length}`);
console.log(errors === 0 ? `VALIDATION PASSED (errors=0, warnings=${warnings})` : `VALIDATION FAILED (errors=${errors}, warnings=${warnings})`);
process.exit(errors ? 1 : 0);

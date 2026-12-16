'use strict';
/* MOTIF — THE CREATIVE COLLECTION / app.js v1
   Data lives in data/*.json (separated from display). Hash routing. */
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => [...(el || document).querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const app = $('#app');

let DB = null;           // {characters, prompts, visuals, collections, tags}
const byId = new Map();
const kindOf = id => id.startsWith('CHR-') ? 'character' : id.startsWith('PRM-') ? 'prompt' : id.startsWith('VIS-') ? 'visual' : 'collection';
const KIND = {
  character: { label: 'CHARACTER', cls: 'red', route: 'characters', no: '01' },
  prompt:    { label: 'PROMPT',    cls: 'blue', route: 'prompts', no: '02' },
  visual:    { label: 'VISUAL',    cls: 'silver', route: 'visuals', no: '03' }
};
const titleOf = x => x.name || x.title || x.id;
const subOf = x => x.reading || x.description || x.folder || '';

/* ---------- storage ---------- */
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem('motif-' + k)); return v ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('motif-' + k, JSON.stringify(v)); } catch {} },
  sget(k, d) { try { const v = JSON.parse(sessionStorage.getItem('motif-' + k)); return v ?? d; } catch { return d; } },
  sset(k, v) { try { sessionStorage.setItem('motif-' + k, JSON.stringify(v)); } catch {} }
};
let favorites = new Set(store.get('favorites', []));
let recent = store.get('recent', []);
let bulkSel = new Set(store.sget('bulk', []));
function saveFavs() { store.set('favorites', [...favorites]); updateFavCount(); }
function updateFavCount() { $('#favCount').textContent = favorites.size ? String(favorites.size) : ''; }
function touchRecent(id) {
  recent = [id, ...recent.filter(x => x !== id)].slice(0, 24);
  store.set('recent', recent);
}
let toastTimer = 0;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 2200);
}
async function copyText(text, label) {
  try { await navigator.clipboard.writeText(text); toast((label || 'COPIED') + ' — コピーしました'); return true; }
  catch {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.appendChild(ta); ta.focus(); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch {}
    ta.remove();
    toast(ok ? (label || 'COPIED') + ' — コピーしました' : 'コピーできませんでした');
    return ok;
  }
}

/* ---------- shared pieces ---------- */
function favBtn(id) {
  const on = favorites.has(id);
  return `<button type="button" class="fav-btn${on ? ' on' : ''}" data-fav="${id}" aria-label="お気に入り${on ? '解除' : '登録'} ${id}" aria-pressed="${on}">${on ? '★' : '☆'}</button>`;
}
function mediaHTML(x, wide) {
  const k = KIND[kindOf(x.id)];
  const img = x.image
    ? `<img src="${esc(x.image)}" alt="${esc(titleOf(x))}" loading="lazy" decoding="async">`
    : `<div class="noimg">NO IMAGE<br>REGISTERED</div>`;
  return `<div class="card-media${wide ? ' wide' : ''}"><span class="card-id ${k.cls}">${x.id}</span>${img}</div>`;
}
function tagsHTML(tags, max) {
  return (tags || []).slice(0, max || 4).map(t =>
    `<a class="tag" href="#/tag/${encodeURIComponent(t)}">${esc(t)}</a>`).join('');
}
function cardHTML(x, i) {
  const k = KIND[kindOf(x.id)];
  const cat = x.category || x.series || '';
  let actions = '';
  if (kindOf(x.id) === 'prompt') {
    actions = `<div class="card-actions">
      <button type="button" class="btn small blue" data-copy-prompt="${x.id}">COPY</button>
      <label class="select-check"><input type="checkbox" data-bulk="${x.id}" ${bulkSel.has(x.id) ? 'checked' : ''}>選択</label>
    </div>`;
  }
  return `<article class="card reveal" style="--i:${Math.min(i || 0, 14)}">
    ${favBtn(x.id)}
    <a href="#/${k.route}/${x.id}" aria-label="${esc(titleOf(x))} 詳細">${mediaHTML(x, kindOf(x.id) !== 'character')}</a>
    <div class="card-body">
      <a class="card-name" href="#/${k.route}/${x.id}">${esc(titleOf(x))}</a>
      <div class="card-sub">${esc(subOf(x))}</div>
      <div class="card-meta"><span class="chip-cat ${k.cls}">${esc(cat || k.label)}</span>${tagsHTML(x.tags, 2)}</div>
      ${actions}
    </div>
  </article>`;
}
function gridHTML(list) {
  return list.length ? `<div class="grid">${list.map(cardHTML).join('')}</div>`
    : `<div class="empty">該当する素材がありません。<br><span class="coord">NO RECORDS FOUND</span></div>`;
}
function relSection(title, ids, no) {
  const list = (ids || []).map(id => byId.get(id)).filter(Boolean);
  if (!list.length) return '';
  return `<section class="section"><div class="sec-head"><span class="sec-no">${no || ''}</span><h2 class="sec-title">${title}</h2></div>${gridHTML(list)}</section>`;
}
function pageHead(no, cls, title, lead) {
  return `<div class="page-head"><div class="page-no">PAGE <span class="${cls}">${no}</span> — MOTIF ARCHIVE</div>
    <h1 class="page-title">${title}</h1>${lead ? `<p class="page-lead">${lead}</p>` : ''}<div class="rule ${cls === 'blue' ? 'blue' : ''}"></div></div>`;
}
const shuffle = a => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const bySeqDesc = (a, b) => (b.seq || 0) - (a.seq || 0);
function matches(x, q) {
  if (!q) return true;
  const hay = [x.id, x.name, x.title, x.reading, x.series, x.category, x.folder, x.role, x.description, x.prompt, ...(x.tags || [])]
    .filter(Boolean).join(' ').toLowerCase();
  return q.toLowerCase().split(/\s+/).every(w => hay.includes(w));
}
function sortList(list, mode) {
  const r = [...list];
  if (mode === 'name') r.sort((a, b) => titleOf(a).localeCompare(titleOf(b), 'ja'));
  else if (mode === 'random') return shuffle(r);
  else r.sort(bySeqDesc);
  return r;
}

/* ---------- HOME ---------- */
function viewHome() {
  const { characters: C, prompts: P, visuals: V } = DB;
  const featured = [...C, ...P, ...V].filter(x => x.featured).sort(bySeqDesc).slice(0, 8);
  const latest = [...C, ...P, ...V].sort(bySeqDesc).slice(0, 8);
  const strip = shuffle(C).slice(0, 8);
  const abyss = C.find(c => c.relatedPrompts.length);
  const abyssPrompt = abyss && byId.get(abyss.relatedPrompts[0]);
  const abyssVisual = abyss && byId.get(abyss.relatedVisuals[0]);
  const sameSeries = abyss && C.find(c => c.id !== abyss.id && c.series === abyss.series);
  app.innerHTML = `<div class="wrap">
    <section class="hero">
      <span class="hero-coord tl">X:000 / Y:000</span><span class="hero-coord tr">ARCHIVE No.01<br>EST. 2026.12</span>
      <p class="hero-eyebrow"><span class="red">●</span> THE CREATIVE COLLECTION</p>
      <h1 class="hero-title">MOTIF<span class="dot">.</span></h1>
      <p class="hero-sub">CHARACTERS. PROMPTS. VISUALS.</p>
      <div class="hero-line" aria-hidden="true"><i class="r"></i><i class="b"></i><i class="w"></i></div>
      <p class="hero-lead">オリジナルキャラクター・画像生成プロンプト・イラストを収集し、相互に繋げる総合クリエイティブアーカイブ。どの素材から入っても、関連する素材へ辿れる。</p>
      <div class="hero-stats">
        <a class="hero-stat c" href="#/characters"><b>${C.length}</b><span>CHARACTERS</span></a>
        <a class="hero-stat p" href="#/prompts"><b>${P.length}</b><span>PROMPTS</span></a>
        <a class="hero-stat" href="#/visuals"><b>${V.length}</b><span>VISUALS</span></a>
        <a class="hero-stat" href="#/collections"><b>${DB.collections.length}</b><span>COLLECTIONS</span></a>
      </div>
      <div class="hero-strip">${strip.map(c => `<a href="#/characters/${c.id}" aria-label="${esc(c.name)}"><img src="${esc(c.image)}" alt="${esc(c.name)}" loading="lazy"></a>`).join('')}</div>
    </section>

    <section class="section">
      <div class="sec-head"><span class="sec-no">INDEX — 01</span><h2 class="sec-title">ARCHIVE INDEX</h2></div>
      <div class="index-rows">
        <a class="index-row r" href="#/characters"><span class="no red">01</span><div><h3>CHARACTERS</h3><p>オリジナルキャラクターと、その紹介・プロンプト。</p></div><div class="count">${C.length}<span>RECORDS</span></div></a>
        <a class="index-row b" href="#/prompts"><span class="no blue">02</span><div><h3>PROMPTS</h3><p>衣装・背景・キャラクターの画像生成プロンプト。</p></div><div class="count">${P.length}<span>RECORDS</span></div></a>
        <a class="index-row w" href="#/visuals"><span class="no">03</span><div><h3>VISUALS</h3><p>キャラクター画像とプロンプト使用例のギャラリー。</p></div><div class="count">${V.length}<span>RECORDS</span></div></a>
        <a class="index-row" href="#/discovery"><span class="no">04</span><div><h3>DISCOVERY</h3><p>ランダム・コレクション・タグから新しい素材を見つける。</p></div><div class="count">✧<span>EXPLORE</span></div></a>
      </div>
    </section>

    <section class="section">
      <div class="sec-head"><span class="sec-no">FEATURED — 02</span><h2 class="sec-title">FEATURED COLLECTION</h2><a class="sec-more" href="#/collections">COLLECTIONS →</a></div>
      ${gridHTML(featured)}
    </section>

    <section class="section">
      <div class="sec-head"><span class="sec-no">LATEST — 03</span><h2 class="sec-title">LATEST ADDITIONS</h2></div>
      ${gridHTML(latest)}
    </section>

    <section class="section">
      <div class="sec-head"><span class="sec-no">DISCOVER — 04</span><h2 class="sec-title">DISCOVER</h2><a class="sec-more" href="#/discovery">DISCOVERY ROOM →</a></div>
      <div class="room" id="homeRoom"></div>
      <div class="detail-actions"><button type="button" class="btn" id="homeShuffle">✧ ランダムに引き直す</button>
      <a class="btn" href="#/search">横断検索 SEARCH</a></div>
    </section>

    <section class="section">
      <div class="sec-head"><span class="sec-no">CROSS REFERENCE — 05</span><h2 class="sec-title">CROSS REFERENCE</h2></div>
      <p class="page-lead" style="margin-bottom:18px">MOTIFの中心機能。キャラクター・プロンプト・画像を固有IDで相互に関連付け、辿れるようにする。</p>
      <div class="cross-flow">
        ${abyss ? `<a class="cross-step" href="#/characters/${abyss.id}"><span class="step-no red">CHARACTER</span><span>${esc(abyss.name)}（${esc(abyss.reading)}）</span><span class="arrow">→</span></a>` : ''}
        ${abyssPrompt ? `<a class="cross-step" href="#/prompts/${abyssPrompt.id}"><span class="step-no blue">PROMPT</span><span>${esc(abyssPrompt.title)}</span><span class="arrow">→</span></a>` : ''}
        ${abyssVisual ? `<a class="cross-step" href="#/visuals/${abyssVisual.id}"><span class="step-no">VISUAL</span><span>${esc(abyssVisual.title)}</span><span class="arrow">→</span></a>` : ''}
        ${sameSeries ? `<a class="cross-step" href="#/characters/${sameSeries.id}"><span class="step-no red">SAME SERIES</span><span>${esc(sameSeries.name)}（${esc(sameSeries.series)}）</span><span class="arrow">→</span></a>` : ''}
      </div>
    </section>

    <section class="section">
      <div class="sec-head"><span class="sec-no">ABOUT — 06</span><h2 class="sec-title">ABOUT MOTIF</h2><a class="sec-more" href="#/about">ABOUT →</a></div>
      <p class="about-lead">実用性と、眺めているだけでも楽しいビジュアル体験を両立した、総合クリエイティブアーカイブ。</p>
      <p class="coord" style="margin-top:18px">A COLLECTION OF CREATIVE POSSIBILITIES. — BY ぱんだ</p>
    </section>
  </div>`;
  const drawRoom = () => { $('#homeRoom').innerHTML = roomHTML(); };
  drawRoom();
  $('#homeShuffle').addEventListener('click', drawRoom);
}
function roomHTML() {
  const c = DB.characters[Math.floor(Math.random() * DB.characters.length)];
  const p = DB.prompts[Math.floor(Math.random() * DB.prompts.length)];
  const v = DB.visuals[Math.floor(Math.random() * DB.visuals.length)];
  const slot = (label, cls, x) => `<div class="room-slot"><div class="slot-label ${cls}">${label} — ${x.id}</div>${cardHTML(x, 0)}</div>`;
  return slot('CHARACTER', 'red', c) + slot('PROMPT', 'blue', p) + slot('VISUAL', '', v);
}

/* ---------- list views with preserved filters ---------- */
const listState = store.sget('listState', {});
function getState(key, init) { if (!listState[key]) listState[key] = init; return listState[key]; }
function saveListState() { store.sset('listState', listState); }

function toolbarHTML(key, st, opts) {
  const sel = (name, label, values) => `<select class="select" data-filter="${name}" aria-label="${label}">
    <option value="">${label}: ALL</option>${values.map(v => `<option value="${esc(v)}" ${st[name] === v ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>`;
  return `<div class="toolbar" data-toolbar="${key}">
    <div class="toolbar-row">
      <label class="search-box"><span aria-hidden="true">⌕</span><input type="search" data-filter="q" placeholder="キーワード検索" value="${esc(st.q || '')}" aria-label="キーワード検索"></label>
      ${opts.series ? sel('series', 'SERIES', opts.series) : ''}
      ${opts.category ? sel('category', 'CATEGORY', opts.category) : ''}
      ${opts.tag ? sel('tag', 'TAG', opts.tag) : ''}
      <select class="select" data-filter="sort" aria-label="並び替え">
        <option value="new" ${st.sort === 'new' ? 'selected' : ''}>新着順</option>
        <option value="name" ${st.sort === 'name' ? 'selected' : ''}>名前順</option>
        <option value="random" ${st.sort === 'random' ? 'selected' : ''}>ランダム</option>
      </select>
    </div>
    ${opts.chips ? `<div class="chip-row">${opts.chips.map(c =>
      `<button type="button" class="chip ${opts.chipCls || ''} ${st[opts.chipKey] === c ? 'on' : ''}" data-chip="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}
    <div class="result-count" data-count></div>
  </div>`;
}
function bindToolbar(key, render) {
  const bar = $(`[data-toolbar="${key}"]`); if (!bar) return;
  const st = listState[key];
  bar.addEventListener('input', e => {
    const f = e.target.dataset.filter; if (!f) return;
    st[f] = e.target.value; saveListState(); render();
  });
  bar.addEventListener('click', e => {
    const chip = e.target.closest('[data-chip]'); if (!chip) return;
    const chipKey = bar.dataset.chipKey || 'category';
    st[chipKey] = st[chipKey] === chip.dataset.chip ? '' : chip.dataset.chip;
    saveListState();
    $$('[data-chip]', bar).forEach(c => c.classList.toggle('on', c.dataset.chip === st[chipKey]));
    render();
  });
}
function applyFilters(list, st) {
  let r = list.filter(x => matches(x, st.q));
  if (st.series) r = r.filter(x => x.series === st.series || x.folder === st.series);
  if (st.category) r = r.filter(x => x.category === st.category);
  if (st.tag) r = r.filter(x => (x.tags || []).includes(st.tag));
  return sortList(r, st.sort || 'new');
}
function setCount(key, n, total) {
  const el = $(`[data-toolbar="${key}"] [data-count]`);
  if (el) el.textContent = `SHOWING ${n} / ${total} RECORDS`;
}

function viewCharacters() {
  const st = getState('characters', { q: '', series: '', tag: '', sort: 'new' });
  const series = [...new Set(DB.characters.map(c => c.series))];
  const tags = [...new Set(DB.characters.flatMap(c => c.tags))];
  app.innerHTML = `<div class="wrap">${pageHead('01', 'red', 'CHARACTERS', 'オリジナルキャラクターのアーカイブ。紹介と、登録済みの生成プロンプトを置く。')}
    ${toolbarHTML('characters', st, { series, tag: tags, chips: series, chipKey: 'series', chipCls: 'red' })}
    <div id="listResults"></div></div>`;
  $('[data-toolbar="characters"]').dataset.chipKey = 'series';
  const render = () => {
    const r = applyFilters(DB.characters, st);
    $('#listResults').innerHTML = gridHTML(r); setCount('characters', r.length, DB.characters.length);
  };
  bindToolbar('characters', render); render();
}

function viewPrompts() {
  const st = getState('prompts', { q: '', category: '', tag: '', sort: 'new' });
  const cats = [...new Set(DB.prompts.map(p => p.category))];
  const tags = DB.tags.filter(t => DB.prompts.some(p => p.tags.includes(t.name))).slice(0, 60).map(t => t.name);
  app.innerHTML = `<div class="wrap">${pageHead('02', 'blue', 'PROMPTS', '画像生成プロンプトのライブラリ。衣装・背景・キャラクター。コピーとまとめコピーに対応。')}
    ${toolbarHTML('prompts', st, { category: cats, tag: tags, chips: cats, chipKey: 'category', chipCls: 'blue' })}
    <div id="listResults"></div>
    <div class="bulk-bar" id="bulkBar" ${bulkSel.size ? '' : 'hidden'}>
      <span class="n" id="bulkN">${bulkSel.size} SELECTED</span>
      <button type="button" class="btn small blue" id="bulkCopy">まとめコピー</button>
      <button type="button" class="btn small" id="bulkClear">選択解除</button>
    </div></div>`;
  $('[data-toolbar="prompts"]').dataset.chipKey = 'category';
  const render = () => {
    const r = applyFilters(DB.prompts, st);
    $('#listResults').innerHTML = gridHTML(r); setCount('prompts', r.length, DB.prompts.length);
  };
  bindToolbar('prompts', render); render();
  $('#bulkCopy').addEventListener('click', () => {
    const texts = [...bulkSel].map(id => byId.get(id)).filter(Boolean).map(p => p.prompt);
    if (texts.length) copyText(texts.join(', '), texts.length + ' PROMPTS COPIED');
  });
  $('#bulkClear').addEventListener('click', () => { bulkSel.clear(); store.sset('bulk', []); updateBulkBar(); render(); });
}
function updateBulkBar() {
  const bar = $('#bulkBar'); if (!bar) return;
  bar.hidden = !bulkSel.size;
  const n = $('#bulkN'); if (n) n.textContent = bulkSel.size + ' SELECTED';
}

function viewVisuals() {
  const st = getState('visuals', { q: '', series: '', category: '', tag: '', sort: 'new' });
  const cats = [...new Set(DB.visuals.map(v => v.category))];
  const series = [...new Set(DB.visuals.map(v => v.series))];
  app.innerHTML = `<div class="wrap">${pageHead('03', '', 'VISUALS', 'キャラクター画像とプロンプト使用例のギャラリー。')}
    ${toolbarHTML('visuals', st, { category: cats, series, chips: cats, chipKey: 'category' })}
    <div id="listResults"></div></div>`;
  $('[data-toolbar="visuals"]').dataset.chipKey = 'category';
  const render = () => {
    const r = applyFilters(DB.visuals, st);
    $('#listResults').innerHTML = r.length ? `<div class="vgrid">${r.map((v, i) => {
      const cls = i % 9 === 0 ? 'big' : i % 9 === 4 ? 'tall' : i % 9 === 7 ? 'wide' : '';
      return `<a class="vitem ${cls} reveal" style="--i:${Math.min(i, 14)}" href="#/visuals/${v.id}" aria-label="${esc(v.title)}">
        ${v.image ? `<img src="${esc(v.image)}" alt="${esc(v.title)}" loading="lazy" decoding="async">` : '<div class="noimg">NO IMAGE</div>'}
        <span class="vcap"><span class="coord">${v.id} — ${esc(v.category)}</span>${esc(v.title)}</span></a>`;
    }).join('')}</div>` : `<div class="empty">該当する画像がありません。</div>`;
    setCount('visuals', r.length, DB.visuals.length);
  };
  bindToolbar('visuals', render); render();
}

/* ---------- detail views ---------- */
function promptBoxHTML(p) {
  return `<div class="prompt-box">
    <div class="prompt-box-head"><span class="t">PROMPT — ${p.id}</span>
      <span class="chip-cat blue">${esc(p.category)}</span>
      <button type="button" class="btn small blue" data-copy-prompt="${p.id}" style="flex:none;margin-left:auto">COPY PROMPT</button></div>
    <div class="prompt-text">${esc(p.prompt)}</div>
    ${p.negative ? `<div class="prompt-neg">NEGATIVE: ${esc(p.negative)}</div>` : ''}
  </div>`;
}
function profileBlock(title, text, open) {
  if (!text) return '';
  const long = text.length > 220;
  if (long && !open) return `<details class="profile-block"><summary>${title} — 開く</summary><p>${esc(text)}</p></details>`;
  return `<div class="profile-block"><h3>${title}</h3><p>${esc(text)}</p></div>`;
}
function detailShell(x, inner) {
  const k = KIND[kindOf(x.id)];
  return `<div class="wrap">
    <a class="back-link" href="#/${k.route}">← ${k.label} INDEX</a>
    ${inner}
  </div>`;
}
function viewCharacter(id) {
  const c = byId.get(id); if (!c) return viewNotFound(id);
  touchRecent(id);
  const prompt = c.relatedPrompts.map(x => byId.get(x)).filter(Boolean)[0];
  app.innerHTML = detailShell(c, `
    <div class="detail-hero">
      <div class="detail-media"><span class="card-id red">${c.id}</span>${favBtn(c.id)}
        ${c.image ? `<img src="${esc(c.image)}" alt="${esc(c.name)}">` : '<div class="noimg">NO IMAGE REGISTERED</div>'}<span class="scan"></span></div>
      <div>
        <div class="page-no">CHARACTER <span class="red">${c.id}</span> — ${esc(c.recordNo || '')}</div>
        <h1 class="detail-name">${esc(c.name)}</h1>
        <div class="detail-reading">${esc(c.reading)}</div>
        ${c.role ? `<div class="detail-role red">${esc(c.role)}</div>` : ''}
        ${c.quote ? `<blockquote class="quote">${esc(c.quote)}</blockquote>` : ''}
        <dl class="kv">
          <dt>ID</dt><dd>${c.id}</dd>
          <dt>SERIES</dt><dd><a href="#/characters" data-goto-series="${esc(c.series)}">${esc(c.series)}</a></dd>
          ${c.threat ? `<dt>THREAT</dt><dd>${esc(c.threat)}</dd>` : ''}
          <dt>PROMPT</dt><dd>${prompt ? `<a class="blue" href="#/prompts/${prompt.id}">${prompt.id} — 登録済み</a>` : '未登録（後から追加予定）'}</dd>
          <dt>ADDED</dt><dd>${esc(c.addedAt)}</dd>
        </dl>
        <div class="card-meta" style="margin-top:14px">${tagsHTML(c.tags, 8)}</div>
        <div class="detail-actions">
          <button type="button" class="btn red" data-fav="${c.id}">${favorites.has(c.id) ? '★ FAVORITE' : '☆ FAVORITE'}</button>
          ${c.source ? `<a class="btn" href="${esc(c.source)}" target="_blank" rel="noopener">SOURCE SITE ↗</a>` : ''}
        </div>
      </div>
    </div>
    ${profileBlock('APPEARANCE — 外見', c.appearance, true)}
    ${profileBlock('PERSONALITY — 性格', c.personality)}
    ${profileBlock('BACKGROUND — 設定', c.background)}
    ${profileBlock('ABILITY — 能力', c.ability)}
    ${profileBlock('LIKES / DISLIKES — 好き・苦手', [c.likes && '好き：' + c.likes, c.dislikes && '苦手：' + c.dislikes].filter(Boolean).join('\n'))}
    ${profileBlock('RELATIONSHIPS — 関係', c.relationships)}
    <section class="section">
      <div class="sec-head"><span class="sec-no blue">PROMPT — CROSS REFERENCE</span><h2 class="sec-title">CHARACTER PROMPT</h2></div>
      ${prompt ? promptBoxHTML(prompt) + `<div class="detail-actions"><a class="btn blue" href="#/prompts/${prompt.id}">プロンプト詳細へ →</a></div>`
        : `<div class="unregistered"><b>プロンプト未登録</b>このキャラクターの生成プロンプトは、後から追加される予定です。<br><span class="coord">PROMPT NOT REGISTERED YET</span></div>`}
    </section>
    ${relSection('RELATED VISUALS', c.relatedVisuals, 'VISUAL — CROSS REFERENCE')}
    ${relSection('RELATED CHARACTERS', c.relatedCharacters.slice(0, 8), 'SAME SERIES — ' + esc(c.series))}
  `);
}
function viewPrompt(id) {
  const p = byId.get(id); if (!p) return viewNotFound(id);
  touchRecent(id);
  app.innerHTML = detailShell(p, `
    <div class="detail-hero">
      <div class="detail-media"><span class="card-id blue">${p.id}</span>${favBtn(p.id)}
        ${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.title)}">` : '<div class="noimg">NO IMAGE REGISTERED</div>'}<span class="scan"></span></div>
      <div>
        <div class="page-no">PROMPT <span class="blue">${p.id}</span> — ${esc(p.code || '')}</div>
        <h1 class="detail-name" style="font-size:clamp(30px,8vw,52px)">${esc(p.title)}</h1>
        ${p.description ? `<div class="detail-reading">${esc(p.description)}</div>` : ''}
        <dl class="kv" style="margin-top:20px">
          <dt>ID</dt><dd>${p.id}</dd>
          <dt>CATEGORY</dt><dd>${esc(p.category)}</dd>
          ${p.folder ? `<dt>FOLDER</dt><dd>${esc(p.folder)}</dd>` : ''}
          <dt>ADDED</dt><dd>${esc(p.addedAt)}</dd>
        </dl>
        <div class="card-meta" style="margin-top:14px">${tagsHTML(p.tags, 8)}</div>
        <div class="detail-actions">
          <button type="button" class="btn blue" data-copy-prompt="${p.id}">COPY PROMPT</button>
          <button type="button" class="btn" data-fav="${p.id}">${favorites.has(p.id) ? '★ FAVORITE' : '☆ FAVORITE'}</button>
          <label class="select-check"><input type="checkbox" data-bulk="${p.id}" ${bulkSel.has(p.id) ? 'checked' : ''}>まとめコピー用に選択</label>
        </div>
      </div>
    </div>
    ${promptBoxHTML(p)}
    ${relSection('RELATED CHARACTERS', p.relatedCharacters, 'CHARACTER — CROSS REFERENCE')}
    ${relSection('RELATED VISUALS', p.relatedVisuals, 'VISUAL — CROSS REFERENCE')}
    ${relSection('RELATED PROMPTS', p.relatedPrompts, 'SAME CATEGORY')}
  `);
}
function viewVisual(id) {
  const v = byId.get(id); if (!v) return viewNotFound(id);
  touchRecent(id);
  app.innerHTML = detailShell(v, `
    <div class="detail-hero">
      <div class="detail-media"><span class="card-id">${v.id}</span>${favBtn(v.id)}
        ${v.image ? `<img src="${esc(v.image)}" alt="${esc(v.title)}">` : '<div class="noimg">NO IMAGE REGISTERED</div>'}<span class="scan"></span></div>
      <div>
        <div class="page-no">VISUAL ${v.id} — ${esc(v.category)}</div>
        <h1 class="detail-name" style="font-size:clamp(30px,8vw,52px)">${esc(v.title)}</h1>
        ${v.description ? `<blockquote class="quote" style="border-left-color:var(--silver)">${esc(v.description)}</blockquote>` : ''}
        <dl class="kv">
          <dt>ID</dt><dd>${v.id}</dd>
          <dt>CATEGORY</dt><dd>${esc(v.category)}</dd>
          <dt>SERIES</dt><dd>${esc(v.series || '')}</dd>
          <dt>ADDED</dt><dd>${esc(v.addedAt)}</dd>
        </dl>
        <div class="card-meta" style="margin-top:14px">${tagsHTML(v.tags, 8)}</div>
        <div class="detail-actions">
          <button type="button" class="btn" data-fav="${v.id}">${favorites.has(v.id) ? '★ FAVORITE' : '☆ FAVORITE'}</button>
          ${v.image ? `<a class="btn" href="${esc(v.image)}" target="_blank" rel="noopener">画像を大きく開く ↗</a>` : ''}
        </div>
      </div>
    </div>
    ${relSection('RELATED CHARACTERS', v.relatedCharacters, 'CHARACTER — CROSS REFERENCE')}
    ${relSection('RELATED PROMPTS', v.relatedPrompts, 'PROMPT — CROSS REFERENCE')}
  `);
}

/* ---------- discovery / search / favorites / etc ---------- */
function viewDiscovery() {
  const recentItems = recent.map(id => byId.get(id)).filter(Boolean).slice(0, 8);
  app.innerHTML = `<div class="wrap">${pageHead('04', '', 'DISCOVERY', 'キャラクター・プロンプト・画像を組み合わせて、新しい素材を発見する。')}
    <section class="section" style="padding-top:6px">
      <div class="sec-head"><span class="sec-no">DISCOVERY ROOM</span><h2 class="sec-title">DISCOVERY ROOM</h2></div>
      <div class="room" id="room"></div>
      <div class="detail-actions">
        <button type="button" class="btn solid" id="roomShuffle">✧ 組み合わせを引き直す</button>
        <a class="btn" href="#/search">GLOBAL SEARCH</a>
        <a class="btn" href="#/collections">COLLECTIONS</a>
      </div>
    </section>
    <section class="section">
      <div class="sec-head"><span class="sec-no">RANDOM</span><h2 class="sec-title">RANDOM DISCOVERY</h2></div>
      <div id="randomGrid"></div>
      <div class="detail-actions"><button type="button" class="btn" id="randomAgain">✧ もう一度ランダム表示</button></div>
    </section>
    ${recentItems.length ? `<section class="section"><div class="sec-head"><span class="sec-no">HISTORY</span><h2 class="sec-title">RECENTLY VIEWED</h2></div>${gridHTML(recentItems)}</section>` : ''}
    <section class="section">
      <div class="sec-head"><span class="sec-no">TAG INDEX</span><h2 class="sec-title">TAGS</h2></div>
      <div class="tag-cloud">${DB.tags.slice(0, 48).map(t => `<a href="#/tag/${encodeURIComponent(t.name)}">${esc(t.name)}<span class="c">${t.count}</span></a>`).join('')}</div>
    </section>
  </div>`;
  const drawRoom = () => { $('#room').innerHTML = roomHTML(); };
  const drawRandom = () => { $('#randomGrid').innerHTML = gridHTML(shuffle([...DB.characters, ...DB.prompts, ...DB.visuals]).slice(0, 8)); };
  drawRoom(); drawRandom();
  $('#roomShuffle').addEventListener('click', drawRoom);
  $('#randomAgain').addEventListener('click', drawRandom);
}
function viewSearch(params) {
  const q0 = params.get('q') || '';
  app.innerHTML = `<div class="wrap">
    <div class="search-hero">
      <div class="page-no">PAGE 05 — GLOBAL SEARCH</div>
      <h1 class="page-title">SEARCH</h1>
      <p class="page-lead">キャラクター・プロンプト・画像を横断して検索する。</p>
      <div class="search-big" style="margin-top:22px"><span aria-hidden="true">⌕</span>
        <input id="globalQ" type="search" placeholder="名前・タグ・プロンプト…" value="${esc(q0)}" aria-label="横断検索"></div>
      <div class="result-count" id="searchCount" style="margin-top:12px"></div>
    </div>
    <div id="searchResults"></div>
  </div>`;
  const render = q => {
    const C = DB.characters.filter(x => matches(x, q));
    const P = DB.prompts.filter(x => matches(x, q));
    const V = DB.visuals.filter(x => matches(x, q));
    $('#searchCount').textContent = q ? `RESULTS ${C.length + P.length + V.length} — CHARACTER ${C.length} / PROMPT ${P.length} / VISUAL ${V.length}` : 'キーワードを入力してください';
    $('#searchResults').innerHTML = !q ? '' :
      (C.length ? `<section class="section"><div class="sec-head"><span class="sec-no red">CHARACTER</span><h2 class="sec-title">CHARACTERS</h2></div>${gridHTML(C.slice(0, 24))}</section>` : '') +
      (P.length ? `<section class="section"><div class="sec-head"><span class="sec-no blue">PROMPT</span><h2 class="sec-title">PROMPTS</h2></div>${gridHTML(P.slice(0, 24))}</section>` : '') +
      (V.length ? `<section class="section"><div class="sec-head"><span class="sec-no">VISUAL</span><h2 class="sec-title">VISUALS</h2></div>${gridHTML(V.slice(0, 24))}</section>` : '') +
      (!C.length && !P.length && !V.length ? `<div class="empty" style="margin-top:26px">「${esc(q)}」に一致する素材がありません。</div>` : '');
  };
  let timer = 0;
  $('#globalQ').addEventListener('input', e => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const q = e.target.value.trim();
      history.replaceState(null, '', '#/search' + (q ? '?q=' + encodeURIComponent(q) : ''));
      currentRoute = location.hash; render(q);
    }, 180);
  });
  render(q0);
  if (!q0) setTimeout(() => $('#globalQ').focus(), 60);
}
function viewFavorites() {
  const list = [...favorites].map(id => byId.get(id)).filter(Boolean);
  app.innerHTML = `<div class="wrap">${pageHead('06', 'red', 'FAVORITES', 'お気に入りに登録した素材。この端末のブラウザ内に保存される。')}
    ${list.length ? gridHTML(list) : `<div class="empty">お気に入りはまだありません。<br>カードの ☆ を押すと登録できます。<br><span class="coord">NO FAVORITES YET</span></div>`}
  </div>`;
}
function viewCollections() {
  app.innerHTML = `<div class="wrap">${pageHead('07', '', 'COLLECTIONS', 'テーマ別に素材をまとめたコレクション。')}
    <div class="index-rows">${DB.collections.map(c => `
      <a class="index-row" href="#/collections/${c.id}"><span class="no">${c.id}</span>
      <div><h3>${esc(c.title)}</h3><p>${esc(c.description)}</p></div>
      <div class="count">${c.items.length}<span>ITEMS</span></div></a>`).join('')}
    </div></div>`;
}
function viewCollection(id) {
  const c = DB.collections.find(x => x.id === id); if (!c) return viewNotFound(id);
  const items = c.items.map(x => byId.get(x)).filter(Boolean);
  app.innerHTML = `<div class="wrap"><a class="back-link" href="#/collections">← COLLECTIONS</a>
    ${pageHead(c.id, '', esc(c.title), esc(c.description))}
    ${gridHTML(items)}</div>`;
}
function viewTag(name) {
  const list = [...DB.characters, ...DB.prompts, ...DB.visuals].filter(x => (x.tags || []).includes(name));
  const C = list.filter(x => kindOf(x.id) === 'character');
  const P = list.filter(x => kindOf(x.id) === 'prompt');
  const V = list.filter(x => kindOf(x.id) === 'visual');
  app.innerHTML = `<div class="wrap">${pageHead('TAG', 'blue', esc(name), `タグ「${esc(name)}」を持つ素材 ${list.length} 件。`)}
    ${C.length ? `<section class="section"><div class="sec-head"><span class="sec-no red">CHARACTER</span><h2 class="sec-title">CHARACTERS</h2></div>${gridHTML(C)}</section>` : ''}
    ${P.length ? `<section class="section"><div class="sec-head"><span class="sec-no blue">PROMPT</span><h2 class="sec-title">PROMPTS</h2></div>${gridHTML(P.slice(0, 48))}</section>` : ''}
    ${V.length ? `<section class="section"><div class="sec-head"><span class="sec-no">VISUAL</span><h2 class="sec-title">VISUALS</h2></div>${gridHTML(V.slice(0, 48))}</section>` : ''}
    ${!list.length ? '<div class="empty">このタグの素材はありません。</div>' : ''}
  </div>`;
}
function viewAbout() {
  app.innerHTML = `<div class="wrap">${pageHead('08', '', 'ABOUT', '')}
    <p class="about-lead">MOTIFは、オリジナルキャラクター・画像・画像生成プロンプトを収集、整理、検索、閲覧できる総合クリエイティブアーカイブ。</p>
    <div class="rule"></div>
    <p class="page-lead" style="max-width:720px">単なる作品展示サイトやプロンプト集ではなく、3種類の創作素材が相互に繋がることが最大の特徴。キャラクターからその生成プロンプトへ、プロンプトから使用例画像へ、画像から関連キャラクターへ——固有IDによるCROSS REFERENCEで辿れる。</p>
    <div class="hero-stats" style="margin-top:30px">
      <a class="hero-stat c" href="#/characters"><b>${DB.characters.length}</b><span>CHARACTERS</span></a>
      <a class="hero-stat p" href="#/prompts"><b>${DB.prompts.length}</b><span>PROMPTS</span></a>
      <a class="hero-stat" href="#/visuals"><b>${DB.visuals.length}</b><span>VISUALS</span></a>
    </div>
    <dl class="kv" style="margin-top:30px">
      <dt>PROJECT</dt><dd>MOTIF — THE CREATIVE COLLECTION</dd>
      <dt>CONCEPT</dt><dd>DARK LUXURY × GRAPH PAPER × EDITORIAL</dd>
      <dt>AUTHOR</dt><dd>ぱんだ</dd>
      <dt>VERSION</dt><dd>1.0 / 2026.12</dd>
    </dl>
    <p class="coord" style="margin-top:26px">CHARACTERS. PROMPTS. VISUALS. — A COLLECTION OF CREATIVE POSSIBILITIES.</p>
  </div>`;
}
function viewCredits() {
  app.innerHTML = `<div class="wrap">${pageHead('09', '', 'CREDITS', '')}
    <dl class="kv">
      <dt>SITE</dt><dd>MOTIF — THE CREATIVE COLLECTION</dd>
      <dt>AUTHOR</dt><dd>ぱんだ</dd>
      <dt>CHARACTERS</dt><dd>AFTERIMAGE RECORD 001–015 ＋ WANTED 3名（計${DB.characters.length}名）</dd>
      <dt>PROMPTS</dt><dd>PROMPT VAULT 衣装50件・背景50件 ＋ ABYSSキャラクタープロンプト10件（計${DB.prompts.length}件）</dd>
      <dt>VISUALS</dt><dd>キャラクター画像・プロンプト使用例画像（計${DB.visuals.length}件）</dd>
    </dl>
  </div>`;
}
function viewNotFound(id) {
  app.innerHTML = `<div class="wrap">${pageHead('404', 'red', 'NOT FOUND', `「${esc(id || '')}」は見つかりませんでした。`)}
    <a class="btn" href="#/">HOMEへ戻る</a></div>`;
}

/* ---------- router: hash, back/forward, scroll restore, transition ---------- */
const ROUTES = [
  [/^#?\/?$/, '00', 'HOME', () => viewHome()],
  [/^#\/characters$/, '01', 'CHARACTERS', () => viewCharacters()],
  [/^#\/characters\/(CHR-\d+)$/, '01', 'CHARACTER', m => viewCharacter(m[1])],
  [/^#\/prompts$/, '02', 'PROMPTS', () => viewPrompts()],
  [/^#\/prompts\/(PRM-\d+)$/, '02', 'PROMPT', m => viewPrompt(m[1])],
  [/^#\/visuals$/, '03', 'VISUALS', () => viewVisuals()],
  [/^#\/visuals\/(VIS-\d+)$/, '03', 'VISUAL', m => viewVisual(m[1])],
  [/^#\/discovery$/, '04', 'DISCOVERY', () => viewDiscovery()],
  [/^#\/search(?:\?(.*))?$/, '05', 'SEARCH', m => viewSearch(new URLSearchParams(m[1] || ''))],
  [/^#\/favorites$/, '06', 'FAVORITES', () => viewFavorites()],
  [/^#\/collections$/, '07', 'COLLECTIONS', () => viewCollections()],
  [/^#\/collections\/(COL-\d+)$/, '07', 'COLLECTION', m => viewCollection(m[1])],
  [/^#\/tag\/(.+)$/, 'TAG', 'TAG INDEX', m => viewTag(decodeURIComponent(m[1]))],
  [/^#\/about$/, '08', 'ABOUT', () => viewAbout()],
  [/^#\/credits$/, '09', 'CREDITS', () => viewCredits()]
];
let currentRoute = null;
let navStack = store.sget('navStack', []);
const scrollPos = store.sget('scrollPos', {});
let transitioning = false, pendingRoute = null;

function saveScroll() {
  if (currentRoute) { scrollPos[currentRoute] = window.scrollY; store.sset('scrollPos', scrollPos); }
}
addEventListener('scroll', () => { saveScroll(); }, { passive: true });

function renderRoute(hash, isBack) {
  const route = ROUTES.map(([re, no, title, fn]) => {
    const m = hash.match(re); return m ? { no, title, fn, m } : null;
  }).find(Boolean);
  closeMenu();
  if (!route) { viewNotFound(hash); }
  else route.fn(route.m);
  document.title = (route && route.title !== 'HOME' ? route.title + ' — ' : '') + 'MOTIF — THE CREATIVE COLLECTION';
  const seg = hash.replace(/^#\//, '').split('/')[0];
  $$('.header-nav a').forEach(a => a.classList.toggle('active', a.dataset.nav === seg));
  const restore = isBack ? (scrollPos[hash] || 0) : 0;
  requestAnimationFrame(() => window.scrollTo(0, restore));
  return route;
}
function navigate(hash, first) {
  if (!DB && !first) return; // boot() navigates to the current hash once data is ready
  if (hash === currentRoute) return;
  if (transitioning && !first) { pendingRoute = hash; return; }
  saveScroll();
  const isBack = navStack.length > 1 && navStack[navStack.length - 2] === hash;
  if (isBack) navStack.pop();
  else if (navStack[navStack.length - 1] !== hash) navStack.push(hash);
  if (navStack.length > 60) navStack = navStack.slice(-60);
  store.sset('navStack', navStack);
  const prev = currentRoute;
  currentRoute = hash;
  if (first || reduced || !prev) { renderRoute(hash, isBack); return; }
  const route = ROUTES.map(([re, no, title]) => hash.match(re) ? { no, title } : null).find(Boolean);
  const tr = $('#transition');
  $('#trNo').textContent = 'PAGE ' + (route ? route.no : '—');
  $('#trTitle').textContent = route ? route.title : 'MOTIF';
  tr.classList.toggle('back', isBack);
  transitioning = true;
  tr.classList.remove('on'); void tr.offsetWidth; tr.classList.add('on');
  setTimeout(() => renderRoute(hash, isBack), 250);
  setTimeout(() => {
    tr.classList.remove('on'); transitioning = false;
    if (pendingRoute && pendingRoute !== currentRoute) { const p = pendingRoute; pendingRoute = null; navigate(p); }
    else pendingRoute = null;
  }, 640);
}
addEventListener('hashchange', () => navigate(location.hash || '#/'));

/* ---------- menu ---------- */
function openMenu() {
  $('#menuOverlay').hidden = false;
  $('#menuBtn').setAttribute('aria-expanded', 'true');
  document.body.style.overflow = 'hidden';
}
function closeMenu() {
  const m = $('#menuOverlay'); if (m.hidden) return;
  m.hidden = true;
  $('#menuBtn').setAttribute('aria-expanded', 'false');
  document.body.style.overflow = '';
}
$('#menuBtn').addEventListener('click', openMenu);
$('#menuClose').addEventListener('click', closeMenu);
addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

/* ---------- global actions (fav / copy / bulk / series jump) ---------- */
document.addEventListener('click', e => {
  const fav = e.target.closest('[data-fav]');
  if (fav) {
    e.preventDefault();
    const id = fav.dataset.fav;
    if (favorites.has(id)) { favorites.delete(id); toast('FAVORITE REMOVED — ' + id); }
    else { favorites.add(id); toast('FAVORITE ADDED — ' + id); }
    saveFavs();
    $$(`[data-fav="${id}"]`).forEach(b => {
      const on = favorites.has(id);
      if (b.classList.contains('fav-btn')) { b.classList.toggle('on', on); b.textContent = on ? '★' : '☆'; b.setAttribute('aria-pressed', on); }
      else b.textContent = on ? '★ FAVORITE' : '☆ FAVORITE';
    });
    if ((location.hash || '') === '#/favorites') renderRoute('#/favorites', false);
    return;
  }
  const cp = e.target.closest('[data-copy-prompt]');
  if (cp) {
    const p = byId.get(cp.dataset.copyPrompt);
    if (p) copyText(p.prompt, 'PROMPT COPIED — ' + p.id);
    return;
  }
  const gs = e.target.closest('[data-goto-series]');
  if (gs) {
    const st = getState('characters', { q: '', series: '', tag: '', sort: 'new' });
    st.series = gs.dataset.gotoSeries; saveListState();
  }
});
document.addEventListener('change', e => {
  const b = e.target.closest('[data-bulk]'); if (!b) return;
  if (b.checked) bulkSel.add(b.dataset.bulk); else bulkSel.delete(b.dataset.bulk);
  store.sset('bulk', [...bulkSel]);
  updateBulkBar();
  toast(bulkSel.size + ' PROMPTS SELECTED');
});

/* ---------- intro ---------- */
function endIntro() {
  const intro = $('#intro');
  if (!intro || intro.classList.contains('done')) return;
  intro.classList.add('done');
  setTimeout(() => intro.remove(), 550);
}
$('#intro').addEventListener('click', endIntro);
$('#intro').addEventListener('keydown', endIntro);

/* ---------- boot ---------- */
async function boot() {
  app.innerHTML = '<div class="loading">LOADING ARCHIVE…</div>';
  const v = '?v=1';
  const [characters, prompts, visuals, collections, tags] = await Promise.all(
    ['characters', 'prompts', 'visuals', 'collections', 'tags'].map(n =>
      fetch('data/' + n + '.json' + v).then(r => { if (!r.ok) throw new Error(n); return r.json(); })));
  DB = { characters, prompts, visuals, collections, tags };
  [...characters, ...prompts, ...visuals, ...collections].forEach(x => byId.set(x.id, x));
  $('#footCounts').textContent = `CHR ${characters.length} / PRM ${prompts.length} / VIS ${visuals.length}`;
  updateFavCount();
  if (!location.hash) history.replaceState(null, '', '#/');
  navigate(location.hash || '#/', true);
  setTimeout(endIntro, reduced ? 0 : 1500);
}
boot().catch(err => {
  app.innerHTML = `<div class="wrap"><div class="empty" style="margin-top:60px">
    データを読み込めませんでした。<br><span class="coord">${esc(err.message)}</span><br>
    ローカルで開く場合は簡易サーバー経由で開いてください。</div></div>`;
  endIntro();
});

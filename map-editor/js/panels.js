/* HARİTA EDİTÖRÜ · Paneller
   Soldaki parça paleti, nesne listesi ve bot araçları; sağdaki seçim, harita ayarları ve denetim. */
'use strict';

(function () {
  const A = MapEd.app, T = MapEd.types, S = MapEd.shape, $ = id => document.getElementById(id), esc = MapEd.esc;
  const el = (tag, o, kids) => { const e = Object.assign(document.createElement(tag), o || {}); (kids || []).forEach(k => k && e.append(k)); return e; };
  const btn = (text, fn, o) => el('button', Object.assign({ type: 'button', textContent: text, onclick: fn }, o));
  MapEd.el = el; MapEd.btn = btn;

  MapEd.toast = function (s, kind) { const t = el('div', { textContent: s, className: kind || '' }); $('toasts').append(t); setTimeout(() => t.remove(), kind === 'err' ? 7000 : 3500); while ($('toasts').children.length > 4) $('toasts').firstChild.remove(); };

  // ---------- sekmeler ----------
  MapEd.showTab = function (side, tab) {
    const box = document.querySelector('[data-tabs="' + side + '"]');
    box.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    box.parentNode.querySelectorAll('.tab').forEach(p => { p.hidden = p.dataset.pane !== tab; });
    if (tab === 'list') outline();
  };
  document.querySelectorAll('[data-tabs]').forEach(t => t.addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) MapEd.showTab(t.dataset.tabs, b.dataset.tab); }));

  // ---------- palet ----------
  const pal = $('palette'), open = { cover: 1 };
  function palette() {
    const q = $('palFind').value.trim().toLocaleLowerCase('tr'); pal.textContent = '';
    for (const c in MapEd.cats) {
      const L = Object.values(T).filter(t => t.cat === c && !t.hidden && c !== 'room' && (!q || t.label.toLocaleLowerCase('tr').includes(q))); if (!L.length) continue;
      const chips = el('div', { className: 'chips' });
      L.forEach(t => { const b = btn(t.label, () => { if (t.shape === 'none') { MapEd.view.placeCenter(t.id); return; } A.toolSet = null; A.setTool(A.tool === t.id ? null : t.id); }, { title: t.hint || '' }); b.dataset.type = t.id; b.style.setProperty('--c', MapEd.cats[c][1]); chips.append(b); });
      const d = el('details', { open: !!q || !!open[c] }, [el('summary', { textContent: MapEd.cats[c][0] }), chips]); d.addEventListener('toggle', () => { if (!q) open[c] = d.open; }); pal.append(d);
    }
    tools();
  }
  function tools() { document.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('on', (A.tool || '') === b.dataset.tool)); pal.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.type === A.tool)); }
  $('palFind').addEventListener('input', palette);
  document.querySelectorAll('[data-tool]').forEach(b => b.addEventListener('click', () => { A.toolSet = null; A.setTool(b.dataset.tool || null); }));

  // ---------- liste ----------
  function title(e) {
    const t = T[e.t], side = e.team ? (e.team === 'blue' ? 'mavi' : 'kırmızı') : e.site ? (e.site === 'mid' ? 'orta' : e.site) : '';
    return (e.t === 'room' ? e.name || 'Oda' : e.t === 'label' || e.t === 'decal' && e.kind !== 'tex' ? t.label + ': ' + e.text : e.t === 'lane' ? 'Hat ' + e.key : t.label) + (side && e.t !== 'lane' ? ' · ' + side : '');
  }
  MapEd.title = title;
  const listOpen = { room: 1 };
  function outline() {
    const box = $('outline'); if (box.closest('.tab').hidden || !A.M) return;
    const q = $('listFind').value.trim().toLocaleLowerCase('tr'), top = box.parentNode.scrollTop; box.textContent = '';
    for (const c in MapEd.cats) {
      const L = A.M.ents.filter(e => T[e.t].cat === c && (!q || title(e).toLocaleLowerCase('tr').includes(q))); if (!L.length) continue;
      const l = A.layers[c], flip = (k, a, b) => btn(l[k] ? a : b, ev => { ev.preventDefault(); l[k] = !l[k]; A.sel = new Set(A.selected().filter(A.free).map(e => e.id)); A.emit('sel'); A.emit('view'); outline(); }, { className: 'mini' + ((k === 'show') === l[k] ? '' : ' off') });
      const sum = el('summary', {}, [el('span', { className: 'laytop', style: 'display:inline-flex;width:calc(100% - 18px)' }, [el('b', { textContent: MapEd.cats[c][0] + ' (' + L.length + ')' }), flip('show', 'Görünür', 'Gizli'), flip('lock', 'Kilitli', 'Açık')])]);
      const d = el('details', { open: !!q || !!listOpen[c] }, [sum]); d.addEventListener('toggle', () => { if (!q && listOpen[c] !== d.open) { listOpen[c] = d.open; if (d.open && d.children.length < 2) rows(d, L); } });
      if (d.open) rows(d, L); box.append(d);
    }
    box.parentNode.scrollTop = top;
  }
  function rows(d, L) {
    L.forEach(e => { const p = S.center(e), g = e.g && A.M.groups[e.g]; const r = btn('', ev => { A.pick([e.id], ev.shiftKey || ev.ctrlKey); }, { className: 'row' + (A.sel.has(e.id) ? ' on' : '') }); r.append(el('span', { textContent: (g ? g + ' › ' : '') + title(e) }), el('small', { textContent: p ? p.map(v => Math.round(v * 10) / 10).join(', ') : '' })); r.ondblclick = () => A.emitFit([e]); d.append(r); });
  }
  A.emitFit = L => { MapEd.view.fit(L); MapEd.view3.focus(L); };
  $('listFind').addEventListener('input', outline);

  // ---------- alan girişleri ----------
  function num(v, set, o) {
    o = o || {}; const i = el('input', { type: 'number', step: o.step || 0.1, value: v === null || v === undefined ? '' : v, placeholder: o.ph || '' }); if (o.min !== undefined) i.min = o.min;
    i.addEventListener('change', () => { let n = parseFloat(i.value); if (!isFinite(n)) { if (o.empty) set(null); else i.value = v; return; } if (o.min !== undefined) n = Math.max(o.min, n); set(n); }); return i;
  }
  const hexs = c => '#' + ((c === null || c === undefined ? 0xffffff : c) >>> 0).toString(16).padStart(6, '0');
  function color(c, set) { const i = el('input', { type: 'color', value: hexs(c), title: 'Renk' }); i.addEventListener('change', () => set(parseInt(i.value.slice(1), 16))); return i; }
  function select(v, opts, set) { const s = el('select'); for (const k in opts) s.append(el('option', { value: k, textContent: opts[k] })); s.value = v === null || v === undefined ? '' : String(v); s.addEventListener('change', () => set(s.value)); return s; }
  const TEX = { texAshlar: 'Kesme taş', texPlaster: 'Sıva', texPlasterGrey: 'Gri sıva', texPlasterOchre: 'Aşı sıva', texPlasterRust: 'Pas sıva', texPlasterYellow: 'Sarı sıva', texConcrete: 'Beton', texConcreteClean: 'Temiz beton', texBrickRed: 'Kırmızı tuğla', texStraw: 'Saman', texTileFloor: 'Karo', texRoofTile: 'Kiremit', texDoorWood: 'Ahşap', texLegoPlate: 'Lego plaka', texWeaponDecal: 'Silah çizimi', texGrate: 'Mazgal', texSandbag: 'Çuval', texWoodBarrel: 'Ahşap varil' };
  const WORLD = { wall: 'Duvar', crate: 'Kasa', crateMetal: 'Çelik kasa', barrel: 'Varil', floor: 'Zemin', door: 'Kapı', frame: 'Çerçeve', goldSide: 'Lego altın', goldTop: 'Lego altın üst', gold: 'Düz altın', trim: 'Lego kenar', ladder: 'Lego merdiven' };
  const KIT = { bmWood: 'Ahşap', bmAshlarTint: 'Koyu taş', bmIron: 'Demir', bmLampGlow: 'Lamba ışığı', bmTrunk: 'Ağaç gövdesi', bmLeaf: 'Yaprak', bmSoil: 'Toprak', bmCrop: 'Ekin' };
  function material(m, set, none) {
    const box = el('div', { className: 'matrow' }), s = el('select');
    s.append(el('option', { value: '', textContent: none || 'Varsayılan (tema kasası)' }));
    const add = (label, o) => { const g = el('optgroup', { label }); for (const k in o) g.append(el('option', { value: k, textContent: o[k] })); s.append(g); };
    const pre = (p, o, ok) => Object.keys(o).filter(ok || (() => true)).reduce((r, k) => { r[p + k] = o[k]; return r; }, {});
    add('Haritanın teması', pre('world:', WORLD, k => worldMats[k])); add('Doku + renk', pre('tex:', TEX, k => MapEd.texNames.includes(k))); add('Hazır', pre('kit:', KIT)); add('Düz renk', { 'tex:': 'Işıklı düz renk', 'basic:': 'Parlak (gölgesiz)' });
    const isO = m && typeof m === 'object' && !Array.isArray(m), key = !m ? '' : typeof m === 'string' ? m : Array.isArray(m) ? '' : m.l === 'basic' && !m.tex ? 'basic:' : 'tex:' + m.tex;
    if (Array.isArray(m)) s.options[0].textContent = 'Yüz yüz ayrı malzeme';
    s.value = key; if (s.value !== key) { s.append(el('option', { value: key, textContent: key })); s.value = key; }
    s.addEventListener('change', () => { const v = s.value, i = v.indexOf(':'), k = v.slice(0, i), n = v.slice(i + 1); set(!v ? null : k === 'world' || k === 'kit' ? v : { l: k === 'basic' ? 'basic' : 'lambert', tex: k === 'tex' ? n : '', color: isO ? m.color : n ? 0xffffff : 0xb9b7b0 }); });
    box.append(s); if (isO) box.append(color(m.color, c => set(Object.assign({}, m, { color: c })))); return box;
  }
  function json(v, set, rows) { const t = el('textarea', { rows: rows || 3, value: v === null || v === undefined ? '' : JSON.stringify(v), spellcheck: false }); t.addEventListener('change', () => { try { set(t.value.trim() ? JSON.parse(t.value) : null); } catch (e) { MapEd.toast('Yazım hatası: ' + e.message, 'err'); t.focus(); } }); return t; }
  const field = (label, input, tall) => { const l = el('label', { textContent: label }), id = 'f' + (field.n = (field.n || 0) + 1), t = input.matches('input,select,textarea') ? input : input.querySelector('input,select,textarea'); if (t) { t.id = id; l.htmlFor = id; } return el('div', { className: 'f' + (tall ? ' tall' : '') }, [l, input]); };
  function check(v, set) { const i = el('input', { type: 'checkbox', checked: !!v }); i.addEventListener('change', () => set(i.checked)); return i; }
  const text = (v, set) => { const i = el('input', { type: 'text', value: v || '' }); i.addEventListener('change', () => set(i.value)); return i; };

  function input(q, v, set, e) {
    switch (q.kind) {
      case 'num': return num(v, set, { step: T[e.t].int ? 1 : 0.1 });
      case 'size': return num(v, set, { step: T[e.t].int ? 1 : 0.1, min: T[e.t].int ? 1 : 0.02 });
      case 'int': return num(v, n => set(Math.round(n)), { step: 1, min: 0 });
      case 'yaw': return num(Math.round(v * 180 / Math.PI * 10) / 10, n => set(MapEd.r4(n * Math.PI / 180)), { step: 15 });
      case 'bool': return check(v, set);
      case 'text': return text(v, set);
      case 'color': return color(v, set);
      case 'colstr': return color(parseInt(String(v).slice(1), 16) || 0, c => set(hexs(c)));
      case 'mat': return material(v, set);
      case 'tex': return select(v, TEX, set);
      case 'sel': return select(v, q.sel, s => set(s !== '' && !isNaN(+s) ? +s : s));
      case 'ro': return el('span', { textContent: v });
      case 'pts': return el('span', { className: 'dim', textContent: v.length + ' nokta' });
      case 'code': return el('textarea', { rows: 4, value: v || '', readOnly: true });
      default: return json(v, set);
    }
  }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  // ---------- seçim paneli ----------
  let live = false;
  function propsPanel() {
    const box = $('props'); if (live) return; const act = document.activeElement; if (box.contains(act) && act.type === 'text' && !act.dataset.done) act.blur();
    box.textContent = ''; if (!A.M) return;
    const L = A.selected();
    if (!L.length) {
      box.append(el('p', { textContent: 'Seçili nesne yok.' }), el('p', { className: 'dim', innerHTML: 'Soldan bir parça seçip haritaya tıkla ya da sürükleyerek boyutunu çiz.<br><br><b>Fare</b><br>Sol: seç, taşı · boşta sürükle: kutu ile seç<br>Sağ ya da boşluk: kaydır · tekerlek: yakınlaş<br>Shift: seçime ekle · Alt ile sürükle: kopyala<br>Üst üste nesnelerde yeniden tıkla: alttakini seç<br><br><b>Klavye</b><br>Oklar: ızgara kadar taşı · Page Up/Down: yükselt, alçalt<br>R: 90° döndür · Del: sil · Ctrl+D: çoğalt<br>Ctrl+C / Ctrl+V: kopyala, yapıştır · Ctrl+G: grupla<br>V seç · O oda · X kes · M ölç · F sığdır' })); return;
    }
    const one = L[0], t = T[one.t], all = L.every(e => e.t === one.t), g = one.g && A.M.groups[one.g];
    box.append(el('div', { className: 'head' }, [el('h2', { textContent: L.length > 1 ? L.length + ' nesne' + (all ? ' · ' + t.label : '') : t.label })]));
    if (MapEd.errors[one.id]) box.append(el('p', { className: 'ok', style: 'color:var(--err)', textContent: 'Kurulamadı: ' + MapEd.errors[one.id] }));
    if (t.hint && L.length === 1) box.append(el('p', { className: 'hint', textContent: t.hint }));
    if (g && L.every(e => e.g === one.g)) box.append(field('Grup adı', text(g, v => { if (v.trim()) { A.M.groups[one.g] = v === g ? v : A.groupName(v.trim()); A.commit(); } })), el('p', { className: 'hint', textContent: 'Gruptan tek parça seçmek için Ctrl ile tıkla.' }));
    if (all) t.fields.forEach(q => {
      if (L.length > 1 && ['x', 'z', 'pts', 'lx', 'lz', 'x0', 'x1', 'zA', 'zB', 'key', 'code'].includes(q.k)) return;
      const mixed = L.some(e => !same(e[q.k], one[q.k]));
      const set = v => { if (T[one.t].int && typeof v === 'number') v = Math.round(v); L.forEach(e => { e[q.k] = v !== null && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v; }); if (one.t === 'base' && q.k === 'team') A.M.ents.forEach(e => { if (e.t === 'base' && !L.includes(e)) e.team = v === 'blue' ? 'red' : 'blue'; }); A.commit(); propsPanel(); };
      const f = field(q.label + (q.kind === 'yaw' ? ' °' : ''), input(q, one[q.k], set, one), q.kind === 'json' || q.kind === 'code'); if (mixed) { f.title = 'Seçili nesnelerde farklı; yazarsan hepsine uygulanır'; f.firstChild.textContent += ' *'; } box.append(f);
      if (q.kind === 'code' && one.code) box.append(btn('Elle yazılmış kuralı kaldır', () => set('')));
    });
    if (L.length > 1 && !all) {
      const mats = L.filter(e => T[e.t].fields.some(q => q.kind === 'mat')); if (mats.length) box.append(field('Malzeme', material(mats[0].mat, v => { mats.forEach(e => { e.mat = v && typeof v === 'object' ? Object.assign({}, v) : v; }); A.commit(); propsPanel(); })));
    }
    if (one.pts && L.length === 1) {
      box.append(el('p', { className: 'hint', textContent: 'Noktaları sürükle. Çizgiye çift tık araya nokta ekler. Noktayı seçip Del ile sil.' }));
      box.append(el('div', { className: 'acts' }, [btn('Yönünü ters çevir', () => { one.pts.reverse(); if (one.t === 'lane') one.stage = Math.max(0, one.pts.length - 1 - one.stage); A.commit(); propsPanel(); })]));
      box.append(field('Noktalar', json(one.pts, v => { if (Array.isArray(v) && v.length > 1 && v.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite))) { one.pts = v; A.commit(); } else MapEd.toast('En az iki [x, z] noktası gerekli.', 'err'); propsPanel(); }, 5), true));
    }
    box.append(el('h3', { textContent: 'İşlemler' }), el('div', { className: 'acts' }, [btn('Çoğalt', () => A.duplicate(1, 1)), btn('Sil', A.remove, { className: 'bad' }), btn('90° döndür', () => A.turn('r90')), btn('Ayna: doğu-batı', () => A.turn('mx')), btn('Ayna: kuzey-güney', () => A.turn('mz')), btn('Odakla', () => A.emitFit(L))]));
    box.append(el('div', { className: 'acts' }, [btn('Karşı takıma eşini koy (180°)', () => A.symmetric('r180'), { title: 'Seçimi haritanın ortasına göre yarım tur çevirip kopyalar; takımlar yer değiştirir' }), btn('Ayna eşini koy', () => A.symmetric('mz'), { title: 'Kuzey-güney aynası' })]));
    if (L.length > 1) box.append(el('div', { className: 'acts' }, [btn('Grupla', A.group), one.g ? btn('Grubu dağıt', A.ungroup) : null, btn('Sola hizala', () => A.align('l')), btn('Sağa', () => A.align('r')), btn('Üste', () => A.align('t')), btn('Alta', () => A.align('b'))]));
  }

  // ---------- harita ayarları ----------
  const THEME = { sand: 'Çöl', village: 'Köy', warehouse: 'Depo', kaldrix: 'Tuğla fabrikası', legofield: 'Lego sahası', concrete: 'Beton', lego: 'Lego' };
  MapEd.themeNames = THEME;
  const GUN = { rifle: 'AK-47', rifle2: 'M4A4', sniper: 'AWP' }, PIS = { pistol: 'USP-S', pistol2: 'Deagle', glock: 'Glock' };
  let panelM = null;                                  // paneldeki alanların yazdığı harita; geri alınca değişir
  function mapPanel() {
    const box = $('mapProps'), M = A.M; box.textContent = ''; if (!M) return;
    panelM = M; const set = (k, fix) => v => { M[k] = fix ? fix(v) : v; A.commit(); mapPanel(); };
    box.append(field('Ad', text(M.name, set('name'))), field('Dosya adı', text(M.id, v => { v = v.trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_'); if (!/^[a-z_]/.test(v)) v = 'harita_' + v; M.id = v; A.commit(); mapPanel(); })), field('Açıklama', text(M.desc, set('desc'))));
    box.append(field('Tema', select(M.theme, THEME, set('theme'))), field('Duvar boyu', num(M.wallH || 4.6, set('wallH'), { min: 2, step: 0.1 })));
    box.append(el('h3', { textContent: 'Mod' }));
    const c = M.casual, mode = M.duel ? 'duel' : 'dm';
    box.append(field('Harita türü', select(mode, { dm: 'Takım haritası', duel: '1v1 düello' }, v => { M.duel = v === 'duel'; if (M.duel) M.casual = null; A.commit(); mapPanel(); })));
    if (!M.duel) {
      box.append(field('Casual oynanır', check(c, v => { M.casual = v ? { bomb: false, money: false } : null; A.commit(); mapPanel(); })));
      if (c) {
        const cs = (k, v) => { if (v === null || v === false && k !== 'bomb' && k !== 'money') delete c[k]; else c[k] = v; A.commit(); mapPanel(); };
        box.append(field('Bomba', check(c.bomb, v => cs('bomb', v))), field('Para', check(c.money, v => cs('money', v))), field('Tur başı, sn', num(c.freeze, v => cs('freeze', v), { step: 1, min: 1, empty: true, ph: '8 (ilk tur 14)' })), field('Tur süresi, sn', num(c.time, v => cs('time', v), { step: 10, min: 30, empty: true, ph: '120' })));
      }
    }
    box.append(field('Yalnız AWP + Deagle', check(M.restricted, set('restricted'))));
    if (!M.restricted) {
      box.append(el('h3', { textContent: 'Seçim yapmayana verilen silah' }));
      const b = M.buy || { blue: ['rifle', 'pistol'], red: ['rifle2', 'pistol'] };
      ['blue', 'red'].forEach(t => { const put = i => v => { const n = JSON.parse(JSON.stringify(b)); n[t][i] = v; M.buy = n; A.commit(); mapPanel(); }; box.append(field(t === 'blue' ? 'Mavi' : 'Kırmızı', el('div', { className: 'matrow' }, [select(b[t][0], GUN, put(0)), select(b[t][1], PIS, put(1))]))); });
    }
    box.append(el('h3', { textContent: 'Görünüm' }));
    [['wall', 'Duvar'], ['crate', 'Kasa'], ['barrel', 'Varil']].forEach(([k, n]) => box.append(field(n, material(M.mats[k] || null, v => { if (v && v !== 'world:' + k) M.mats[k] = typeof v === 'string' && v.startsWith('world:') ? null : v; else delete M.mats[k]; if (!M.mats[k]) delete M.mats[k]; A.commit(); mapPanel(); }, 'Temanın kendisi'))));
    const fl = el('div', { className: 'matrow' }, [color(M.floorColor === null ? worldMats.floor && worldMats.floor.color.getHex() : M.floorColor, set('floorColor')), M.floorColor !== null ? btn('Temaya dön', () => set('floorColor')(null)) : null]);
    box.append(field('Zemin rengi', fl)); if (M.theme === 'village') box.append(field('Sokak taşı zemin', check(M.street, set('street'))));
    if (Object.keys(M.extra || {}).length) box.append(el('h3', { textContent: 'Dosyadaki öbür alanlar' }), json(M.extra, set('extra', v => v || {}), 4));
  }

  // ---------- botlar ----------
  function botPanel() {
    const box = $('botPane'), M = A.M; box.textContent = ''; if (!M) return;
    const count = (t, f) => M.ents.filter(e => e.t === t && (!f || f(e))).length;
    const run = (fn, ok) => () => { try { const n = fn(); A.sel = new Set(); A.commit(); A.emit('sel'); MapEd.toast(ok(n)); } catch (e) { MapEd.toast(e.message, 'err'); } };
    const draw = (label, type, set) => btn(label, () => { A.setTool(null); A.toolSet = set || null; A.setTool(type); });
    box.append(el('h2', { style: 'font-size:15px;margin:0', textContent: 'Doğuşlar' }), el('p', { className: 'dim', textContent: 'Mavi ' + count('spawn', e => e.team === 'blue') + ', kırmızı ' + count('spawn', e => e.team === 'red') + ' nokta. Nokta yoksa oyun üssün arkasına dizer.' }));
    box.append(el('div', { className: 'acts' }, [draw('Mavi nokta koy', 'spawn', { team: 'blue' }), draw('Kırmızı nokta koy', 'spawn', { team: 'red' }), btn('İki takıma 15 nokta diz', run(() => MapEd.autoSpawns(M, 'blue') + MapEd.autoSpawns(M, 'red'), n => n + ' doğuş noktası dizildi.'))]));
    box.append(el('h3', { textContent: 'Bot yolları' }), el('p', { className: 'dim', textContent: 'Mavi ' + count('route', e => e.team === 'blue') + ', kırmızı ' + count('route', e => e.team === 'red') + ' yol. Botlar bu yolları gezer; her takıma en az bir yol gerekir.' }));
    box.append(el('div', { className: 'acts' }, [draw('Mavi yol çiz', 'route', { team: 'blue' }), draw('Kırmızı yol çiz', 'route', { team: 'red' }), btn('Yolları üret', run(() => MapEd.autoRoutes(M), n => 'Her takıma ' + n + ' yol üretildi; eski yollar silindi.'), { title: 'Eski yolların yerine üsler arasında farklı yollar bulur' })]));
    box.append(el('h3', { textContent: 'Bomba bölgeleri ve taktik' }), el('p', { className: 'dim', textContent: count('site') + ' bölge, ' + count('lane') + ' saldırı hattı, ' + count('guard') + ' savunma yeri. Yalnız bombalı casual kullanır.' }));
    box.append(el('div', { className: 'acts' }, [draw('A bölgesi çiz', 'site', { site: 'A' }), draw('B bölgesi çiz', 'site', { site: 'B' }), btn('Taktikleri üret', run(() => MapEd.autoTactics(M), n => n + ' taktik noktası üretildi; eskileri silindi.'), { title: 'Hat, savunma, kurma ve imha yerlerini haritaya bakarak çıkarır' })]));
    ['A', 'B', 'mid'].forEach(s => { const L = s === 'mid' ? ['guard', 'peek'] : ['lane', 'guard', 'peek', 'plant', 'post', 'nade', 'retake']; box.append(el('details', {}, [el('summary', { textContent: s === 'mid' ? 'Ortaya elle ekle' : s + ' bölgesine elle ekle' }), el('div', { className: 'chips' }, L.map(t => { const b = draw(T[t].label, t, { site: s }); b.style.setProperty('--c', MapEd.cats.tactic[1]); return b; }))])); });
    box.append(el('p', { className: 'hint', textContent: 'Botlar yalnız yerde yürür; rampa, basamak ve merdiven çıkmaz.' }));
  }

  // ---------- denetim ----------
  function checks() {
    const box = $('checks'), L = A.issues, e = L.filter(i => i[0] === 'err').length, n = $('issueN'); n.textContent = L.length || ''; n.className = e ? 'err' : 'warn'; box.textContent = '';
    if (!L.length) box.append(el('p', { className: 'ok', textContent: 'Sorun bulunamadı.' }));
    else box.append(el('p', { className: 'dim', textContent: e + ' hata, ' + (L.length - e) + ' uyarı. Tıklayınca ilgili nesne seçilir.' }));
    L.slice().sort((a, b) => (a[0] === 'err' ? 0 : 1) - (b[0] === 'err' ? 0 : 1)).slice(0, 80).forEach(i => box.append(btn(i[1], () => { const o = i[2] && A.get(i[2]); if (o) { A.pick([o.id]); A.emitFit([o]); } }, { className: 'issue ' + i[0] })));
  }

  // ---------- alt satır ----------
  MapEd.status = p => { $('fPos').textContent = 'x ' + p[0].toFixed(1) + '   z ' + p[1].toFixed(1); };
  const HINT = { cut: 'Kesilecek alanı sürükleyerek çiz.', measure: 'Ölçmek için sürükle. Esc: çık.' };
  function foot() {
    if (!A.M) return; const t = A.tool && T[A.tool], s = t && (t.alias ? T[t.alias] : t).shape;
    $('fHint').textContent = HINT[A.tool] || (!t ? '' : s === 'path' ? 'Tıkla: nokta ekle · Backspace: son noktayı sil · Enter ya da sağ tık: bitir · Esc: vazgeç' : t.label + ': tıkla ya da sürükle · Shift basılı: araç açık kalır · Esc: vazgeç');
    $('fSel').textContent = A.sel.size ? A.sel.size + ' seçili' : A.M.ents.length + ' nesne';
    $('fBuild').textContent = A.buildError ? 'Kurulamadı' : 'Önizleme ' + (A.buildMs || 0) + ' ms';
  }
  function titleBar() {
    if (!A.M) return; $('mapTitle').firstChild.textContent = A.M.name; $('mapTitle').lastChild.textContent = 'maps/' + A.M.id + '.js' + (A.dirty ? ' · taslak' : '');
    $('bUndo').disabled = !A.undo.length; $('bRedo').disabled = !A.redo.length; document.title = A.M.name + ' · Harita Editörü';
  }
  A.on(w => {
    if (w === 'sel' || w === 'open') { propsPanel(); outline(); if (w === 'sel' && A.sel.size && !$('mapProps').hidden) MapEd.showTab('right', 'props'); }
    if (w === 'model') { if (panelM !== A.M) { mapPanel(); botPanel(); } const inside = $('props').contains(document.activeElement); if (!inside) propsPanel(); outline(); titleBar(); }
    if (w === 'open' || w === 'build') { if (!$('mapProps').contains(document.activeElement)) mapPanel(); botPanel(); checks(); }
    if (w === 'tool') tools();
    if (w === 'draft') titleBar();
    foot();
  });
  palette();
})();

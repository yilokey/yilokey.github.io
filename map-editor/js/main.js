/* HARİTA EDİTÖRÜ · Başlangıç
   Pencereler (haritalar, yeni harita, dışa aktar), kısayollar, dosya alma ve çizim döngüsü. */
'use strict';

(function () {
  const A = MapEd.app, el = MapEd.el, btn = MapEd.btn, $ = id => document.getElementById(id), sheet = $('modal').firstChild;

  // ---------- pencere ----------
  let back = null;
  function modal(title, kids) { if ($('modal').hidden) back = document.activeElement; sheet.textContent = ''; sheet.append(el('div', { className: 'head' }, [el('h2', { textContent: title }), btn('Kapat', close)]), ...kids.filter(Boolean)); $('modal').hidden = false; const f = sheet.querySelector('input,button.main,.card') || sheet.querySelector('button'); f.focus(); }
  function close() { if (!A.M) return; $('modal').hidden = true; if (back) back.focus(); }
  $('modal').addEventListener('pointerdown', ev => { if (ev.target === $('modal')) close(); });
  const ask = q => window.confirm(q);

  // ---------- harita aç ----------
  function openGame(id) {
    const draft = A.drafts()[id] && A.loadDraft(id);
    if (draft && ask('"' + draft.name + '" için kaydedilmiş bir taslağın var.\nTamam: taslaktan devam et\nİptal: oyundaki dosyayı aç (taslağın yerini, değişiklik yaptığında yenisi alır)')) { A.open(draft); A.dirty = true; done(); return; }
    fromDef(id, window.BS_MAPS[id]); done();
  }
  function fromDef(id, def, dirty) {
    const M = MapEd.toModel(id, def); A.open(M, { dirty });
    if (MapEd.importNotes.length) MapEd.toast(MapEd.importNotes.join(' '), 'err');
  }
  function done() { $('modal').hidden = true; $('view2d').focus(); }
  function safe(fn) { try { fn(); } catch (e) { console.error(e); MapEd.toast(e.message, 'err'); } }

  function mapsDialog() {
    const cards = el('div', { className: 'cards' });
    Object.keys(window.BS_MAPS || {}).forEach(id => {
      const im = el('img', { src: '../previews/' + id + '.jpg', alt: '' }); im.onerror = () => { im.style.visibility = 'hidden'; };
      const b = el('button', { type: 'button', className: 'card', onclick: () => safe(() => openGame(id)) }, [im, el('span', {}, [BS_MAPS[id].name, el('small', { textContent: 'maps/' + id + '.js' })])]); cards.append(b);
    });
    const D = A.drafts(), ids = Object.keys(D).sort((a, b) => D[b].at - D[a].at);
    const drafts = ids.map(id => el('div', { className: 'line' }, [el('span', {}, [D[id].name + ' ', el('small', { className: 'dim', textContent: id + ' · ' + new Date(D[id].at).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' }) })]), btn('Devam et', () => safe(() => { const m = A.loadDraft(id); if (!m) throw new Error('Taslak bulunamadı.'); A.open(m); A.dirty = true; done(); })), btn('Sil', () => { if (ask('"' + D[id].name + '" taslağı silinsin mi? Bu geri alınamaz.')) { A.dropDraft(id); mapsDialog(); } }, { className: 'bad' })]));
    modal('Haritalar', [el('div', { className: 'acts' }, [btn('Yeni harita', newDialog, { className: 'main' }), btn('JS dosyası aç', () => $('fileIn').click())]), drafts.length ? el('h3', { textContent: 'Taslakların (bu tarayıcıda)' }) : null, ...drafts, el('h3', { textContent: 'Oyundaki haritalar' }), cards]);
  }

  function newDialog() {
    const row = (label, i) => { const l = el('label', { textContent: label }); i.id = 'n' + label.length + Math.floor(Math.random() * 1e6); l.htmlFor = i.id; return el('div', { className: 'f' }, [l, i]); };
    const opt = o => { const s = el('select'); for (const k in o) s.append(el('option', { value: k, textContent: o[k] })); return s; };
    const name = el('input', { value: 'Yeni Harita' }), theme = opt(MapEd.themeNames), mode = opt({ casual: 'Ölüm maçı + casual', bomb: 'Bombalı casual (A ve B bölgesi)', dm: 'Yalnız ölüm maçı', duel: '1v1 düello' });
    const w = el('input', { type: 'number', value: 40, min: 12, max: 200 }), d = el('input', { type: 'number', value: 56, min: 16, max: 200 }), sample = el('input', { type: 'checkbox', checked: true });
    modal('Yeni harita', [row('Ad', name), row('Tema', theme), row('Mod', mode), row('En, metre (doğu-batı)', w), row('Boy, metre (kuzey-güney)', d), row('Örnek siperlerle başla', sample),
      el('p', { className: 'dim', textContent: 'Tek odalı bir arena, iki takımın üssü ve bot yolları hazır gelir. Mavi güneyde, kırmızı kuzeyde doğar.' }),
      el('div', { className: 'acts' }, [btn('Haritayı kur', () => safe(() => {
        const n = name.value.trim() || 'Yeni Harita', tr = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' };
        let id = n.toLocaleLowerCase('tr').replace(/[çğıöşü]/g, c => tr[c]).replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'harita'; if (!/^[a-z]/.test(id)) id = 'harita_' + id;
        const used = Object.assign({}, window.BS_MAPS, A.drafts()); let k = id, i = 2; while (used[k]) k = id + '_' + i++;
        const lim = (v, a, b) => Math.max(a, Math.min(b, Math.round(+v || a)));
        A.saveDraft();
        A.open(MapEd.blank({ id: k, name: n, theme: theme.value, mode: mode.value, w: lim(w.value, 12, 200), d: lim(d.value, 16, 200), sample: sample.checked }), { dirty: true }); done();
      }), { className: 'main' }), btn('Geri', mapsDialog)])]);
    name.select();
  }

  // ---------- içe aktar ----------
  MapEd.importText = function (code, file) {
    let defs; try { defs = MapEd.evalMaps(code); } catch (e) { throw new Error((file || 'Dosya') + ' çalıştırılamadı: ' + e.message); }
    const ids = Object.keys(defs); if (!ids.length) throw new Error((file || 'Dosya') + ' içinde harita yok. Dosya window.BS_MAPS içine bir harita eklemeli.');
    const go = id => { if (A.drafts()[id] && !(A.M && A.M.id === id && !A.dirty) && !ask('"' + id + '" adlı bir taslağın var. İçe aktarılan dosya onun yerini alsın mı?')) return; safe(() => { fromDef(id, defs[id], true); done(); MapEd.toast(defs[id].name + ' açıldı: ' + A.M.ents.length + ' nesne.'); }); };
    if (ids.length === 1) go(ids[0]); else modal('Hangi harita?', [el('div', { className: 'acts' }, ids.map(id => btn(defs[id].name || id, () => go(id))))]);
  };
  async function files(L) { for (const f of L) { if (!/\.js$/i.test(f.name)) { MapEd.toast(f.name + ' bir JS dosyası değil.', 'err'); continue; } const t = await f.text(); safe(() => MapEd.importText(t, f.name)); } }
  $('fileIn').addEventListener('change', ev => { files(Array.from(ev.target.files)); ev.target.value = ''; });
  let over = 0; const hasFile = ev => ev.dataTransfer && Array.from(ev.dataTransfer.types).includes('Files');
  window.addEventListener('dragenter', ev => { if (hasFile(ev)) { over++; document.body.classList.add('drop'); } });
  window.addEventListener('dragleave', ev => { if (hasFile(ev) && --over <= 0) { over = 0; document.body.classList.remove('drop'); } });
  window.addEventListener('dragover', ev => { if (hasFile(ev)) ev.preventDefault(); });
  window.addEventListener('drop', ev => { if (!hasFile(ev)) return; ev.preventDefault(); over = 0; document.body.classList.remove('drop'); files(Array.from(ev.dataTransfer.files)); });

  // ---------- dışa aktar ----------
  function save(name, blob) { const a = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  function exportDialog() {
    if (!A.M) return; if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); A.commit(); A.build(true);
    const M = A.M, bad = A.issues.filter(i => i[0] === 'err'), code = MapEd.generate(M), shot = MapEd.view3.shot(1600, 900), inGame = !!(window.BS_MAPS || {})[M.id];
    const area = el('textarea', { id: 'code', value: code, readOnly: true, spellcheck: false }), withShot = el('input', { type: 'checkbox', checked: !inGame, id: 'withShot' }), log = el('p', { className: 'dim' });
    const inst = btn(MapEd.install.dir ? 'Oyuna ekle' : 'Oyun klasörünü seç ve ekle', async () => {
      const I = MapEd.install; inst.disabled = true;
      try {
        if (!I.dir) await I.pick();
        if (await I.exists(M.id) && !ask('Oyunda "' + M.id + '" haritası zaten var. Üzerine yazılsın mı?\nEskisi _yedek/harita-editoru/ altına kopyalanır.')) return;
        const r = await I.run({ id: M.id, name: M.name, code, shot: withShot.checked ? shot : null });
        log.className = 'ok'; log.textContent = 'Eklendi: ' + r.done.join(', ') + '.' + (r.backup ? ' Eski dosyalar: ' + r.backup + '.' : '') + ' Oyunu açıksa sayfasını yenile.';
      } catch (e) { if (e.name !== 'AbortError') { log.className = ''; log.style.color = 'var(--err)'; log.textContent = e.name === 'NotAllowedError' ? 'Klasöre yazma izni verilmedi.' : e.message; } } finally { inst.disabled = false; }
    });
    const manual = '<script src="maps/' + M.id + '.js"><\/script>\n<button type="button" class="mcard" data-map="' + M.id + '"><span class="mthumb"><img src="previews/' + M.id + '.jpg" alt="' + MapEd.esc(M.name) + '"></span><span class="mname">' + MapEd.esc(M.name) + '</span></button>';
    modal('Dışa aktar: ' + M.name, [
      bad.length ? el('p', { style: 'color:var(--err)', textContent: bad.length + ' hata var; harita oyunda düzgün çalışmayabilir. İlki: ' + bad[0][1] }) : null,
      el('div', { className: 'acts' }, [btn('JS dosyasını indir', () => save(M.id + '.js', new Blob([code], { type: 'text/javascript' })), { className: 'main' }), btn('Kodu kopyala', async () => { try { await navigator.clipboard.writeText(code); } catch (e) { area.select(); document.execCommand('copy'); } MapEd.toast('Kod kopyalandı.'); }), btn('Önizleme resmini indir', () => save(M.id + '.jpg', MapEd.install.blob(shot)))]),
      area,
      el('h3', { textContent: 'Oyuna ekle' }),
      MapEd.install.can() ? el('p', { className: 'dim', textContent: 'Haritayı maps/ klasörüne yazar, index.html içindeki listeye ve OYNA ekranına ekler. Değişen dosyaların eskisi yedeklenir.' }) : el('p', { className: 'dim', textContent: 'Bu tarayıcı klasöre yazamıyor. Chrome ya da Edge kullan ya da aşağıdaki gibi elle ekle.' }),
      MapEd.install.can() ? el('div', { className: 'acts' }, [inst, el('label', { className: 'inl' }, [withShot, 'Önizleme resmini de yaz'])]) : null, log,
      el('div', { className: 'line' }, [el('img', { src: shot, alt: 'Önizleme', style: 'width:220px;border-radius:4px' }), el('span', { className: 'dim', textContent: 'Resim, 3B görünüşteki kameranın şu anki yerinden çekildi. Beğenmediysen kamerayı taşıyıp pencereyi yeniden aç.' })]),
      el('details', {}, [el('summary', { textContent: 'Elle eklemek' }), el('p', { className: 'dim', textContent: 'Dosyayı maps/ içine, resmi previews/ içine ' + M.id + '.jpg ve ' + M.id + '_hero.jpg adıyla koy. index.html içinde birinci satırı "Haritalar" grubuna, ikincisini öbür harita kartlarının yanına ekle:' }), el('textarea', { rows: 5, readOnly: true, value: manual })])
    ]);
  }

  // ---------- üst çubuk ----------
  $('bOpen').onclick = mapsDialog; $('bImport').onclick = () => $('fileIn').click(); $('bExport').onclick = exportDialog;
  $('bUndo').onclick = A.doUndo; $('bRedo').onclick = A.doRedo; $('bFit').onclick = () => A.emitFit(A.selected());
  $('bWalk').onclick = () => { if ($('views').dataset.l === '2d') layout('split'); $('bWalk').blur(); MapEd.view3.walk(true); };
  $('snapSel').value = '0.5'; $('snapSel').onchange = ev => { A.snap = +ev.target.value; };
  $('fogChk').onchange = ev => { MapEd.view3.fog = ev.target.checked; MapEd.view3.redraw(); };
  function layout(l) { $('views').dataset.l = l; document.querySelectorAll('#layoutSeg button').forEach(b => b.classList.toggle('on', b.dataset.l === l)); sizes(); }
  function sizes() { MapEd.view.resize(); MapEd.view3.resize(); }
  document.querySelectorAll('#layoutSeg button').forEach(b => { b.onclick = () => layout(b.dataset.l); });
  new ResizeObserver(sizes).observe($('views'));

  // ---------- kısayollar ----------
  window.addEventListener('keydown', ev => {
    const c = ev.ctrlKey || ev.metaKey, k = ev.key.toLowerCase(), typing = /^(INPUT|SELECT|TEXTAREA)$/.test(ev.target.tagName) && ev.target.type !== 'checkbox';
    if (!$('modal').hidden) { if (ev.key === 'Escape') close(); else if (ev.key === 'Tab') { const F = Array.from(sheet.querySelectorAll('button,input,select,textarea,summary')).filter(e => !e.disabled && e.offsetParent), i = F.indexOf(document.activeElement); if (ev.shiftKey ? i <= 0 : i === F.length - 1) { ev.preventDefault(); F[ev.shiftKey ? F.length - 1 : 0].focus(); } } return; }
    if (MapEd.view3.walking) { if (ev.key === 'Escape') MapEd.view3.walk(false); if (c) ev.preventDefault(); return; }
    if (c && k === 's') { ev.preventDefault(); exportDialog(); return; }
    if (c && k === 'o') { ev.preventDefault(); mapsDialog(); return; }
    if (typing) { if (ev.key === 'Escape') ev.target.blur(); return; }
    const V = MapEd.view, run = fn => { ev.preventDefault(); fn(); };
    if (c) {
      if (k === 'z') run(ev.shiftKey ? A.doRedo : A.doUndo); else if (k === 'y') run(A.doRedo); else if (k === 'c' && !String(getSelection())) run(A.copy); else if (k === 'x') run(() => { A.copy(); A.remove(); });
      else if (k === 'v') run(() => A.paste(document.activeElement === $('view2d') ? V.mouse() : null)); else if (k === 'd') run(() => A.duplicate(1, 1)); else if (k === 'g') run(ev.shiftKey ? A.ungroup : A.group);
      else if (k === 'a') run(() => A.pick(A.M.ents.filter(A.free).map(e => e.id)));
      return;
    }
    const onBtn = ev.target.tagName === 'BUTTON' || ev.target.tagName === 'SUMMARY';
    if (ev.code === 'Space') { if (!onBtn) run(() => V.space(true)); return; }
    const s = ev.shiftKey ? 1 : A.snap || 0.1, arrows = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[ev.key];
    if (arrows && A.sel.size) { const r = A.selected().some(e => MapEd.types[e.t].int) ? 1 / s : 1; run(() => A.nudge(arrows[0] * Math.max(1, r), arrows[1] * Math.max(1, r))); return; }
    if (ev.key === 'PageUp' || ev.key === 'PageDown') { run(() => A.nudge(0, 0, (ev.key === 'PageUp' ? 1 : -1) * (ev.shiftKey ? 0.5 : 0.1))); return; }
    if (ev.key === 'Backspace' && V.popPoint()) { ev.preventDefault(); return; }
    if (ev.key === 'Delete' || ev.key === 'Backspace') run(A.remove);
    else if (ev.key === 'Enter' && V.drafting()) run(V.finishPath);
    else if (ev.key === 'Escape') { if (V.cancel()) return; if (A.tool) A.setTool(null); else A.pick([]); }
    else if (k === 'r') A.turn('r90'); else if (k === 'f') A.emitFit(A.selected());
    else if (k === 'v') A.setTool(null); else if (k === 'o') A.setTool('room'); else if (k === 'x') A.setTool('cut'); else if (k === 'm') A.setTool('measure');
  });
  window.addEventListener('keyup', ev => { if (ev.code === 'Space') MapEd.view.space(false); });
  window.addEventListener('blur', () => MapEd.view.space(false));

  // ---------- başla ----------
  layout('split');
  let last = performance.now();
  (function loop(t) { requestAnimationFrame(loop); const dt = Math.max(0, (t - last) / 1000); last = t; MapEd.view.tick(); MapEd.view3.tick(dt || 0); })(last);
  const id = A.lastDraft(); let M = null;
  if (id) try { M = A.loadDraft(id); } catch (e) {}
  if (M) safe(() => { A.open(M); A.dirty = true; A.emit('draft'); MapEd.toast('"' + M.name + '" taslağı açıldı.'); });
  if (!A.M) mapsDialog();
})();

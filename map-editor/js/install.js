/* HARİTA EDİTÖRÜ · Oyuna ekle
   Seçilen oyun klasörüne haritayı yazar: maps/<id>.js, istenirse previews/ resimleri, index.html satırları ve editörün listesi.
   Üzerine yazılan her dosyanın eskisi önce _yedek/harita-editoru/ altına kopyalanır. */
'use strict';

(function () {
  const I = MapEd.install = { dir: null };
  I.can = () => !!window.showDirectoryPicker;

  async function sub(dir, path, create) { for (const p of path) dir = await dir.getDirectoryHandle(p, { create: !!create }); return dir; }
  async function read(dir, name) { try { return await (await dir.getFileHandle(name)).getFile(); } catch (e) { if (e.name === 'NotFoundError') return null; throw e; } }
  async function write(dir, name, data) { const w = await (await dir.getFileHandle(name, { create: true })).createWritable(); await w.write(data); await w.close(); }

  // oyun klasörünü sor
  I.pick = async function () {
    const d = await showDirectoryPicker({ id: 'basic-strike', mode: 'readwrite' });
    await I.use(d); return d;
  };
  I.use = async function (d) {
    const f = await read(d, 'index.html'); let ok = f && /maps\/[\w-]+\.js/.test(await f.text());
    if (ok) try { await sub(d, ['maps']); } catch (e) { ok = false; }
    if (!ok) throw new Error('Bu, oyunun klasörü değil. İçinde index.html ve maps olan basic-strike klasörünü seç.');
    I.dir = d;
  };
  I.exists = async id => !!await read(await sub(I.dir, ['maps']), id + '.js');

  // index.html'e harita satırı ve seçim kartı ekler; varsa adını tazeler
  I.patchIndex = function (html, id, name, stamp) {
    const esc = MapEd.esc(name), nl = html.indexOf('\r\n') >= 0 ? '\r\n' : '\n';
    const tag = new RegExp('(<script src="maps/' + id + '\\.js)(\\?v=[^"]*)?(")');
    if (tag.test(html)) html = html.replace(tag, (m, a, v, c) => a + '?v=' + stamp + c);
    else {
      const all = Array.from(html.matchAll(/^[ \t]*<script src="maps\/(?!parts\/)[^"]+"><\/script>/gm)), last = all[all.length - 1];
      if (!last) throw new Error('index.html içinde harita satırları bulunamadı.');
      const at = last.index + last[0].length; html = html.slice(0, at) + nl + '<script src="maps/' + id + '.js?v=' + stamp + '"></script>' + html.slice(at);
    }
    const card = new RegExp('^([ \\t]*)<button[^>]*class="mcard"[^>]*data-map="' + id + '".*?</button>', 'm');
    const make = pad => pad + '<button type="button" class="mcard" data-map="' + id + '"><span class="mthumb"><img src="previews/' + id + '.jpg?v=' + stamp + '" alt="' + esc + '"></span><span class="mname">' + esc + '</span></button>';
    if (card.test(html)) html = html.replace(card, (m, pad) => make(pad));
    else {
      const all = Array.from(html.matchAll(/^([ \t]*)<button[^>]*class="mcard".*?<\/button>/gm)), last = all[all.length - 1];
      if (!last) throw new Error('index.html içinde harita kartları bulunamadı.');
      const at = last.index + last[0].length; html = html.slice(0, at) + nl + make(last[1]) + html.slice(at);
    }
    return html;
  };
  I.patchList = function (js, id) {
    if (new RegExp("'" + id + "'").test(js)) return js;
    return js.replace(/(\r?\n)\];\s*$/, (m, nl) => ',' + nl + "  '" + id + "'" + nl + '];' + nl);
  };
  const blob = url => { const b = atob(url.split(',')[1]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Blob([a], { type: 'image/jpeg' }); };
  I.blob = blob;

  // o: { id, name, code, shot: jpeg adresi ya da null } → yazılan dosyaların listesi
  I.run = async function (o) {
    const d = I.dir, now = new Date(), two = n => String(n).padStart(2, '0');
    const stamp = now.getFullYear() + two(now.getMonth() + 1) + two(now.getDate()) + two(now.getHours()) + two(now.getMinutes()) + two(now.getSeconds());
    const maps = await sub(d, ['maps']), done = [], jobs = [];
    const html = await (await read(d, 'index.html')).text(), html2 = I.patchIndex(html, o.id, o.name, stamp);      // önce hesapla: hata varsa hiçbir şey yazılmaz
    jobs.push([maps, o.id + '.js', o.code, 'maps/']);
    if (o.shot) { const pv = await sub(d, ['previews'], true), b = blob(o.shot); jobs.push([pv, o.id + '.jpg', b, 'previews/'], [pv, o.id + '_hero.jpg', b, 'previews/']); }
    if (html2 !== html) jobs.push([d, 'index.html', html2, '']);
    try { const ed = await sub(d, ['map-editor']), f = await read(ed, 'maps-list.js'); if (f) { const a = await f.text(), b = I.patchList(a, o.id); if (a !== b) jobs.push([ed, 'maps-list.js', b, 'map-editor/']); } } catch (e) { if (e.name !== 'NotFoundError') throw e; }
    let back = null;
    for (const [dir, name] of jobs) { const old = await read(dir, name); if (!old) continue; back = back || await sub(d, ['_yedek', 'harita-editoru', stamp], true); await write(back, name, old); }
    for (const [dir, name, data, path] of jobs) { await write(dir, name, data); done.push(path + name); }
    return { done, backup: back ? '_yedek/harita-editoru/' + stamp : '' };
  };
})();

/* HARİTA EDİTÖRÜ · Dışa aktarma ve önizleme
   Model, maps/ klasöründeki dosyalarla aynı düzende bir JS dosyasına çevrilir. Editördeki 3B görüntü de bu dosyanın
   çalıştırılmasıyla kurulur; yani önizlemede ne görüyorsan oyunda o olur. */
'use strict';

(function () {
  const T = MapEd.types, C = MapEd.composites;
  const str = s => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n').replace(/[\u2028\u2029]/g, ' ') + "'";
  const say = s => 'txt(' + str(s) + ')';
  const hex = c => '0x' + (c >>> 0).toString(16).padStart(6, '0');
  const n = v => String(MapEd.r4(+v || 0));
  function ang(v) {                                 // 1.5708 yerine Math.PI / 2
    for (const [k, s] of [[1, 'Math.PI'], [0.5, 'Math.PI / 2'], [0.25, 'Math.PI / 4'], [0.75, 'Math.PI * 0.75']])
      if (Math.abs(Math.abs(v) - Math.PI * k) < 2e-5) return (v < 0 ? '-' : '') + s;
    return n(v);
  }
  // sade değer → kod; tek tırnaklı, kısa listeler tek satırda
  function lit(v) {
    if (v === null || v === undefined) return 'null';
    if (typeof v === 'number') return n(v);
    if (typeof v === 'string') return str(v);
    if (Array.isArray(v)) return '[' + v.map(lit).join(', ') + ']';
    if (typeof v === 'object') return '{ ' + Object.keys(v).map(k => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : str(k)) + ': ' + lit(v[k])).join(', ') + ' }';
    return String(v);
  }
  MapEd.lit = lit; MapEd.str = str;

  // mark: önizleme için her nesnenin önüne işaret koyar
  MapEd.generate = function (M, o) {
    const mark = o && o.mark, mats = {}, matLines = [], used = {}, parts = {}, postParts = {};      // parts: build'de, postParts: duvarlardan sonra kullanılan parça dosyaları
    function matVar(m) {
      if (!m) return 'null';
      if (Array.isArray(m)) return '[' + m.map(matVar).join(', ') + ']';
      if (typeof m === 'string') {
        const k = m.split(':');
        if (k[0] === 'kit') return 'K.' + k[1];
        return /^(wall|floor|crate|barrel|door|frame)$/.test(k[1]) ? 'K.worldMats.' + k[1] : '(K.worldMats.' + k[1] + ' || K.worldMats.crate)';
      }
      const key = JSON.stringify([m.l, m.tex, m.color, m.op, m.two, m.rep]);
      if (!mats[key]) { mats[key] = 'm' + (Object.keys(mats).length + 1); matLines.push('var ' + mats[key] + ' = ' + matNew(m) + ';'); }
      return mats[key];
    }
    function matNew(m) {
      const a = [];
      if (m.tex) { if (m.rep) used.$rep = 1; a.push('map: ' + (m.rep ? 'repeated(K.' + m.tex + ', ' + n(m.rep[0]) + ', ' + n(m.rep[1]) + ')' : 'K.' + m.tex)); }
      if (!m.tex || (m.color !== 0xffffff && m.color !== undefined)) a.push('color: ' + hex(m.color === undefined ? 0xffffff : m.color));
      if (m.op !== undefined && m.op !== null) a.push('transparent: true, opacity: ' + n(m.op));
      if (m.two) a.push('side: THREE.DoubleSide');
      return 'new THREE.Mesh' + (m.l === 'basic' ? 'Basic' : 'Lambert') + 'Material({ ' + a.join(', ') + ' })';
    }
    function val(q, v) {
      switch (q.kind) {
        case 'mat': return matVar(v);
        case 'color': return hex(v);
        case 'yaw': return ang(v);
        case 'text': return say(v);
        case 'num': case 'size': case 'int': return n(v);
        default: return lit(v);
      }
    }
    function line(e) {
      const t = T[e.t];
      if (e.t === 'decal') return 'K.groundDecal(' + (e.kind === 'tex' ? 'K.' + e.tex : 'K.' + e.kind + 'Texture(' + say(e.text) + ')') + ', ' + n(e.size) + ', ' + n(e.x) + ', ' + n(e.z) + ', ' + ang(e.rot) + ', ' + !!e.lit + ');';
      if (e.t === 'solid') return 'K.props.push({ x0: ' + n(e.x) + ', x1: ' + n(e.x + e.w) + ', z0: ' + n(e.z) + ', z1: ' + n(e.z + e.d) + ', y0: ' + n(e.y0) + ', y1: ' + n(e.y0 + e.h) + (e.roof ? ', roof: true' : '') + ' });';
      if (t.arr) return 'K.' + t.arr + '.push({ ' + t.fields.map(q => q.k + ': ' + n(e[q.k])).join(', ') + ' });';
      if (e.t === 'site') return e.paint ? (parts.dust = 'dust.site(SITES.' + e.site + ', ' + str(e.site) + ');') : '';
      if (t.data) return '';
      if (e.t === 'd_trims') { parts.dust = 1; return 'dust.trims(noWindow);'; }
      if (t.src === 'C') {
        used[t.fn] = 1;
        const a = t.fields.filter(q => !('opt' in q && JSON.stringify(e[q.k]) === JSON.stringify(q.opt))).map(q => q.k + ': ' + val(q, e[q.k]));
        return 'ED(K, ' + str(t.fn) + ', { ' + a.join(', ') + ' }, ' + t.fn + ');';
      }
      const a = t.fields.slice();
      while (a.length && 'opt' in a[a.length - 1] && JSON.stringify(e[a[a.length - 1].k]) === JSON.stringify(a[a.length - 1].opt)) a.pop();
      if (t.src !== 'K') (t.post && t.src !== 'dust' ? postParts : parts)[t.src] = 1;
      return (t.src === 'K' ? 'K' : t.src) + '.' + t.fn + '(' + a.map(q => val(q, e[q.k])).join(', ') + ');';
    }

    // sıra: odalar, sonra gruplar halinde öbürleri
    const by = {}, build = [], post = [], catLine = {};
    M.ents.forEach((e, i) => {
      const s = line(e);
      if (!s) return;
      const p = T[e.t].post, k = (p ? 'p' : 'b') + (e.g && M.groups[e.g] ? 'g:' + e.g : T[e.t].cat);
      (by[k] = by[k] || []).push(mark ? 'ED(K, "#", ' + i + '); try { ' + s + ' } catch (e) { ED(K, "!", [' + i + ', e]); }' : s);
    });
    Object.keys(MapEd.cats).forEach(c => {
      if (by['b' + c]) build.push('', '// ' + MapEd.cats[c][0].toLocaleLowerCase('tr'), ...by['b' + c]);
      if (by['p' + c]) post.push(...by['p' + c]);
    });
    Object.keys(M.groups).forEach(g => ['b', 'p'].forEach(k => {
      const L = by[k + 'g:' + g]; if (!L) return;
      (k === 'b' ? build : post).push(...(k === 'b' ? [''] : []), 'ED(K, ' + "'group', " + str(M.groups[g]) + ');', ...L, "ED(K, 'group', '');");
    }));
    if (mark) { build.push('ED(K, "#", -1);'); post.push('ED(K, "#", -1);'); }

    const of = t => M.ents.filter(e => e.t === t), out = [], sites = of('site');
    const hasLego = M.theme !== 'legofield' && M.ents.some(e => /^l_/.test(e.t));
    out.push('/* BASIC-STRIKE · Harita: ' + M.name.replace(/\*\//g, '') + '\n   Harita editörüyle (map-editor/) üretildi; elle de düzenlenebilir, editör bu dosyayı yeniden açar.\n   build: yerleşim (oda, kasa, duvar) · spawns: doğuş noktaları · routes: bot devriye yolları */');
    out.push('(function () {', '  var M = window.BS_MAPS = window.BS_MAPS || {};');
    if (Object.keys(used).some(k => k !== '$rep') || mark || build.concat(post).some(s => /^ED\(/.test(s)))
      out.push('  // editör hazır yapıları ve grupları buradan tanır; oyunda yalnız fonksiyonu çalıştırır', '  var ED = window.BS_EDITOR_HOOK || function (K, type, o, fn) { if (fn) fn(K, o); };');
    if (sites.length) out.push('  // bombanın kurulabildiği yerler', '  var SITES = {', sites.map(s => '    ' + s.site + ': { x: ' + n(s.x) + ', z: ' + n(s.z) + ', w: ' + n(s.w) + ', d: ' + n(s.d) + ' }').join(',\n'), '  };');
    if (parts.dust) out.push('  var dust = null;');
    out.push('');
    Object.keys(used).filter(k => C[k]).forEach(k => {
      const src = C[k].toString().replace(/^function\s*\w*/, 'function ' + k).replace(/\r/g, '').split('\n');
      out.push('  ' + src[0], ...src.slice(1).map(l => l.replace(/^ {2}/, '  ')), '');
    });
    const trims = of('d_trims')[0];
    if (trims) {
      out.push('  // çöl duvar süslerinde pencere konmayacak yerler');
      if (trims.code) out.push('  var baseRule = ' + trims.code + ';');
      out.push('  function noWindow(x, z) {', '    return ' + (trims.code ? '!!baseRule(x, z) || ' : '') + 'noWindow.rects.some(function (r) { return x > r[0] && x < r[2] && z > r[1] && z < r[3]; });', '  }', '  noWindow.rects = ' + lit(trims.rects || []) + ';');
      if (trims.code) out.push('  noWindow.base = baseRule;');
      out.push('');
    }
    if (used.$rep) out.push('  function repeated(t, x, y) { t = t.clone(); t.needsUpdate = true; t.repeat.set(x, y); return t; }', '');

    out.push('  function build(K) {');
    const head = [];
    Object.keys(M.mats).forEach(k => { if (M.mats[k]) head.push('K.worldMats.' + k + ' = ' + (typeof M.mats[k] === 'string' ? matVar(M.mats[k]) : matNew(M.mats[k])) + ';'); });
    if (M.floorColor !== null && M.floorColor !== undefined) head.push('K.worldMats.floor.color.setHex(' + hex(M.floorColor) + ');');
    if (hasLego) head.push('// Lego parçalarının malzemeleri yalnız "legofield" temasında hazır gelir', 'if (!K.worldMats.gold) {', '  K.worldMats.gold = K.worldMats.trim = new THREE.MeshLambertMaterial({ color: 0xd9a72a });', '  K.worldMats.goldSide = K.worldMats.goldTop = new THREE.MeshLambertMaterial({ map: K.texLegoPlate, color: 0xe3b32e });', '  K.worldMats.ladder = new THREE.MeshLambertMaterial({ color: 0x7c1d1d });', '}');
    Object.keys(parts).filter(p => p !== 'dust').forEach(p => head.push('var ' + p + ' = window.BS_MAP_PARTS.' + p + '(K);'));
    if (parts.dust) head.push('dust = window.BS_MAP_PARTS.dust(K);');
    head.concat(matLines, build).forEach(l => out.push(l ? '    ' + l : ''));
    out.push('  }', '');
    const hasPost = post.length > (mark ? 1 : 0) || parts.dust;
    if (hasPost) {
      out.push('  // duvarlar kurulduktan sonra', '  function postBuild(K) {');
      Object.keys(postParts).forEach(p => out.push('    var ' + p + ' = window.BS_MAP_PARTS.' + p + '(K);'));
      post.forEach(l => out.push('    ' + l));
      if (parts.dust) out.push('    dust.finish();', '    dust = null;');
      out.push('  }', '');
    }
    const spawns = of('spawn'), base = t => of('base').find(e => e.team === t) || { x: 0, z: 0, yaw: 0, name: '' };
    const spot = e => '{ x: ' + n(e.x) + ', z: ' + n(e.z) + ', yaw: ' + ang(e.yaw);
    const wrapList = (L, pad, per) => { const r = []; for (let i = 0; i < L.length; i += per) r.push(pad + L.slice(i, i + per).join(', ')); return r.join(',\n'); };
    if (spawns.length && !M.duel) {
      out.push('  function spawnList(K) {', '    return {');
      out.push(['blue', 'red'].map(t => {
        const L = spawns.filter(e => e.team === t).map(e => spot(e) + ' }');
        return '      ' + t + ': ' + (L.length ? '[\n' + wrapList(L, '        ', 3) + '\n      ]' : 'K.makeSpawnList(M.' + M.id + '.spawns.' + t + ', 15)');
      }).join(',\n'), '    };', '  }', '');
    }
    const pt = p => '[' + n(p[0]) + ', ' + n(p[1]) + ']', way = p => '[' + p.map(pt).join(', ') + ']';
    const tact = ['lane', 'guard', 'peek', 'plant', 'post', 'nade', 'retake'].some(t => of(t).length);
    if (tact) {
      const group = (t, f) => { const m = {}; of(t).forEach(e => { (m[e.site] = m[e.site] || []).push(f(e)); }); return '{\n' + Object.keys(m).map(k => '      ' + k + ': [' + m[k].join(', ') + ']').join(',\n') + '\n    }'; };
      const look = e => '[' + [e.x, e.z, e.lx, e.lz].map(n).join(', ') + ']', at = e => pt([e.x, e.z]);
      out.push('  /* casual botlarının bildiği yerler (game/bots/tactics.js). [x, z] yer, [x, z, bakX, bakZ] yer ve baktığı nokta',
        '     lanes: mavinin yolları, stage o yolda beklenen sıra · guard: kırmızının savunma yerleri · peek: erken bakılan yerler',
        '     plant: kurma noktaları · post: kurulduktan sonra tutulan yerler · nades: girişte atılan bombalar · retake: imhaya toplanma */',
        '  var TACTICS = {', '    lanes: {', of('lane').map(e => '      ' + (/^[a-z_]\w*$/i.test(e.key) ? e.key : str(e.key)) + ': { site: ' + str(e.site) + ', stage: ' + n(e.stage) + ', way: ' + way(e.pts) + ' }').join(',\n'), '    },',
        '    guard: ' + group('guard', look) + ',', '    peek: ' + group('peek', look) + ',', '    plant: ' + group('plant', at) + ',',
        '    post: ' + group('post', look) + ',', '    nades: ' + group('nade', e => '[' + str(e.kind) + ', ' + n(e.x) + ', ' + n(e.z) + ']') + ',', '    retake: ' + group('retake', at), '  };', '');
    }

    const D = [];
    D.push('name: ' + say(M.name), 'desc: ' + say(M.desc), 'theme: ' + str(M.theme));
    if (M.wallH) D.push('wallH: ' + n(M.wallH));
    D.push('restricted: ' + !!M.restricted + ', duel: ' + !!M.duel + ', street: ' + !!M.street);
    if (M.buy) D.push('buy: ' + lit(M.buy));
    if (M.casual) D.push('casual: ' + lit(M.casual));
    if (sites.length) D.push('sites: SITES');
    if (tact) D.push('tactics: TACTICS');
    if (M.menu) D.push('menu: ' + lit(M.menu));
    Object.keys(M.extra || {}).forEach(k => D.push((/^[A-Za-z_$][\w$]*$/.test(k) ? k : str(k)) + ': ' + lit(M.extra[k])));
    D.push('build: build' + (hasPost ? ', postBuild: postBuild' : '') + (spawns.length && !M.duel ? ', spawnsFn: spawnList' : ''));
    D.push('spawns: {\n' + ['blue', 'red'].map(t => '      ' + t + ': ' + spot(base(t)) + ', name: ' + say(base(t).name) + ' }').join(',\n') + '\n    }');
    D.push('miniLabels: [' + of('label').map(e => '{ t: ' + say(e.text) + ', x: ' + n(e.x) + ', z: ' + n(e.z) + ' }').join(', ') + ']');
    D.push('routes: {\n' + ['blue', 'red'].map(t => '      ' + t + ': [\n' + of('route').filter(e => e.team === t).map(e => '        ' + way(e.pts)).join(',\n') + '\n      ]').join(',\n') + '\n    }');
    out.push('  M.' + M.id + ' = {', D.map(s => '    ' + s).join(',\n'), '  };', '})();', '');
    return out.join('\n');
  };

  // ---------- önizleme ----------
  MapEd.bounds = {}; MapEd.errors = {};
  MapEd.preview = function (M) {
    const code = MapEd.generate(Object.assign({}, M, { id: 'preview' }), { mark: true });
    const def = MapEd.evalMaps(code).preview, meas = MapEd.meas, B = {}, E = {};
    let at = -1;
    function close() {
      const e = M.ents[at], b = meas.cur; meas.cur = null;
      if (!e || !b) return;
      if (b.isEmpty() && T[e.t].bb) { const q = T[e.t].bb(e); b.set(new THREE.Vector3(e.x - q[0], 0, e.z - q[0]), new THREE.Vector3(e.x + q[0], q[1], e.z + q[0])); }
      if (!b.isEmpty()) { const o = B[e.id]; if (o) b.union(o); B[e.id] = b; }
    }
    meas.onMark = i => { close(); at = i; if (i >= 0) meas.cur = new THREE.Box3(); };
    meas.onError = (i, err) => { E[M.ents[i].id] = err.message; };
    try { MapEd.buildWorld(def); } finally { close(); meas.cur = meas.onMark = meas.onError = null; }
    // çöl binaları en sonda topluca çizilir, yerleri kendi ölçüsünden bilinir
    M.ents.forEach(e => { if (e.t === 'd_house') B[e.id] = new THREE.Box3(new THREE.Vector3(e.x, 0, e.z), new THREE.Vector3(e.x + e.w, e.h + 1, e.z + e.d)); });
    MapEd.bounds = B; MapEd.errors = E;
    return def;
  };
})();

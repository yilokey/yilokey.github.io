/* BASIC-STRIKE · Çok oyunculu: konum paketleri
   Konumlar saniyede NET_HZ kez, kısa sayılar hâlinde ve kaybolanı beklemeyen ayrı bir kanaldan gider.
   İsim, takım, öldürme ve skor yalnız değişince, güvenli kanaldan gider ('wi').
   Her konum paketi, o ana kadar güvenli kanaldan kaç mesaj yollandığını taşır. Alan taraf sayıyı tutturamazsa
   (biri yolda gecikmiş) paketten yalnız konumu alır; can, silah ve ölüm sırası bozulmaz. */
'use strict';

var NET_HZ = 60;                 // saniyede kaç konum paketi
var NET_VER = 15;                 // paket biçimi; değişirse artır: farklı sürümler aynı odaya giremez
var NET_LINE = 90;               // konum kanalının numarası, iki tarafta aynı
var NET_STEP_MS = 1500;          // mesaj sayısı bu kadar süre tutmazsa beklemeyi bırak
var NET_ITEMS = ['rifle', 'pistol', 'sniper', 'rifle2', 'pistol2', 'glock', 'knife', 'smoke', 'flash', 'he', 'c4', 'smg', 'smg2', 'shotgun'];
var NET_PARTS = ['body', 'head', 'leg'];
var NET_STATES = ['alive', 'falling', 'down', 'rising'];

// ---------- kanal ----------
function mpFastOpen(conn) {
  if (conn.mpFast !== undefined) return;
  var pc = conn.peerConnection || (mpPeer && mpPeer.createDataChannel ? mpPeer : null), ch = null;
  conn.mpFast = null;
  try { ch = pc.createDataChannel('konum', { negotiated: true, id: NET_LINE, ordered: false, maxRetransmits: 0 }); } catch (e) { return; }
  ch.binaryType = 'arraybuffer';
  ch.onopen = function () { mpConnSend(conn, { t: 'fast' }); };      // karşı taraf artık bu kanala yazabilir
  ch.onmessage = function (ev) {
    var m = mpReadFast(conn, ev.data);
    if (m) conn.mpOnFast(m);
  };
  conn.mpFast = ch;
}
// kanalın kendi mesajları: oyuna ulaşmaz
function mpWireMessage(conn, m) {
  if (!m) return false;
  if (m.t === 'fast') { conn.mpFastOk = true; return true; }
  if (m.t !== 'wi') return false;
  var info = { p: {}, b: {}, sc: { blue: m.sc[0], red: m.sc[1] } }, i;
  for (i = 0; i < m.p.length; i++) info.p[m.p[i][0]] = m.p[i];
  for (i = 0; i < m.b.length; i++) info.b[m.b[i][0]] = m.b[i];
  conn.mpInfo = info;
  return true;
}
function mpFastReady(conn) {
  var ch = conn && conn.mpFast;
  return !!ch && !!conn.mpFastOk && ch.readyState === 'open' && ch.bufferedAmount < 4000;     // hat tıkalıysa bayat konum biriktirme
}

// ---------- yazma ----------
var netBuf = new Uint8Array(8192), netView = new DataView(netBuf.buffer), netAt = 0;

function putU8(v) { netView.setUint8(netAt, Math.max(0, Math.min(255, Math.round(v) || 0))); netAt++; }
function putU16(v) { netView.setUint16(netAt, v & 65535); netAt += 2; }
function putI16(v) { netView.setInt16(netAt, Math.max(-32767, Math.min(32767, Math.round(v) || 0))); netAt += 2; }
function putTurn(a) { putU16(Math.round((a || 0) / (Math.PI * 2) * 65536)); }
function putHit(h) {                                  // packHit dizisi: nokta, yön, silah, bölge
  var i;
  for (i = 0; i < 3; i++) putI16(h[i] * 100);
  for (i = 3; i < 6; i++) putU8(h[i] * 100 + 127);
  putU8(NET_ITEMS.indexOf(h[6]) + 1);
  putU8(Math.max(0, NET_PARTS.indexOf(h[7])));
}
function putHead(kind, conn, now) {
  netAt = 0;
  putU8(kind);
  conn.mpSeq = ((conn.mpSeq || 0) + 1) & 65535;
  putU16(conn.mpSeq);
  putU16(conn.mpSent || 0);
  netView.setUint32(netAt, Math.round(now * 10) % 4294967296); netAt += 4;
}
function putPlayer(p) {
  putI16(p.x * 100); putI16(p.y * 100); putI16(p.z * 100);
  putTurn(p.ya); putI16(p.pi * 10000);
  putU8(p.hp); putU8(p.ar); putU8(Math.max(0, NET_ITEMS.indexOf(p.w)));
  putU8((p.c > 0.5 ? 1 : 0) | (p.rl & 3) << 1 | (p.fb ? 8 : 0) | (p.bz ? 16 : 0) | (p.pn ? 32 : 0) | (p.dh ? 64 : 0) | (p.rp ? 128 : 0));      // rp: turun numarası tek mi (casual)
  if (p.rl) { putU8(p.rt * 50); putU8(p.rn); }      // rn: pompalıya girecek fişek sayısı
  if (p.dh) putHit(p.dh);
}
function putBot(b) {
  putI16(b.x * 100); putI16(b.z * 100); putTurn(b.ya);
  putU8(b.hp); putU8(b.ar); putU8(b.sh & 255);
  putU8(Math.max(0, NET_STATES.indexOf(b.st)) | (b.rl & 3) << 2 | (b.se ? 16 : 0) | (b.dh ? 32 : 0) | (b.bz ? 64 : 0) | (b.pn ? 128 : 0));      // bz: bomba kuruyor ya da imha ediyor
  putU8(Math.max(0, NET_ITEMS.indexOf(b.w)));
  if (b.rl) { putU8(b.rt * 50); putU8(b.rn); }
  if (b.se) { putI16(b.se.x * 100); putI16(b.se.y * 100); putI16(b.se.z * 100); }
  if (b.dh) putHit(b.dh);
}
function mpFastSend(conn) {
  try { conn.mpFast.send(netBuf.slice(0, netAt)); } catch (e) {}
}
function mpSendState(st) {
  if (!mpFastReady(mpHostConn)) return;
  putHead(1, mpHostConn, performance.now());
  putPlayer(st);
  mpFastSend(mpHostConn);
}

// her oyuncu ve bot pakette kimlik yerine kısa bir numarayla anılır
var mpSlots = {}, mpSlotNext = 0;
function mpSlotOf(key) {
  if (mpSlots[key] === undefined) {
    var used = {};
    for (var k in mpSlots) used[mpSlots[k]] = 1;
    while (used[mpSlotNext]) mpSlotNext = (mpSlotNext + 1) & 255;
    mpSlots[key] = mpSlotNext;
    mpSlotNext = (mpSlotNext + 1) & 255;          // bırakılan numara hemen başkasına verilmesin
  }
  return mpSlots[key];
}
// players, bots: game/multiplayer/sync.js. Kimseye kendi konumu gitmez
function mpSendWorld(players, bots) {
  var now = performance.now(), live = {}, info = { t: 'wi', p: [], b: [], sc: [matchScore.blue, matchScore.red] }, i, id;
  for (i = 0; i < players.length; i++) {
    var p = players[i];
    live['p' + p.id] = 1;
    p.slot = mpSlotOf('p' + p.id);
    info.p.push([p.slot, p.id, p.name, p.team, p.k, p.d, p.as, p.zm | 0, p.kn | 0, p.ag | 0]);          // zm: AWP dürbünü 0, 1, 2 · kn: bıçağının görünüşü · ag: iki takım için seçtiği ajanlar
  }
  for (i = 0; i < bots.length; i++) {
    var b = bots[i];
    live['b' + b.id] = 1;
    b.slot = mpSlotOf('b' + b.id);
    info.b.push([b.slot, b.id, b.nm, b.tm, b.k, b.d, b.as, b.zm | 0]);
  }
  for (id in mpSlots) if (!live[id]) delete mpSlots[id];
  var text = JSON.stringify(info);
  for (id in mpGuests) {
    var conn = mpGuests[id].conn;
    if (conn.mpInfoSent !== text && mpConnSend(conn, info)) conn.mpInfoSent = text;
    if (!mpFastReady(conn)) continue;
    putHead(2, conn, now);
    putU16(casualOn() ? Math.round((bomb.st === 'planted' ? bomb.left : round.left) * 100) : timeLimit > 0 ? Math.round(matchTimeLeft * 10) : 0);
    var countAt = netAt, n = 0;
    putU8(0);
    for (i = 0; i < players.length; i++) {
      if (players[i].id === id) continue;
      putU8(players[i].slot);
      putU8(players[i].at ? (now - players[i].at) * 2 : 0);      // konum kaç yarım ms önce ölçüldü
      putPlayer(players[i]);
      n++;
    }
    netView.setUint8(countAt, n);
    for (i = 0; i < bots.length; i++) { putU8(bots[i].slot); putBot(bots[i]); }
    mpFastSend(conn);
  }
}

// ---------- okuma ----------
var inView = null, inAt = 0;

function getU8() { return inView.getUint8(inAt++); }
function getU16() { inAt += 2; return inView.getUint16(inAt - 2); }
function getI16() { inAt += 2; return inView.getInt16(inAt - 2); }
function getTurn() { return getU16() / 65536 * Math.PI * 2; }
function getHit() {
  var a = [getI16() / 100, getI16() / 100, getI16() / 100, (getU8() - 127) / 100, (getU8() - 127) / 100, (getU8() - 127) / 100];
  a.push(NET_ITEMS[getU8() - 1] || 'rifle', NET_PARTS[getU8()] || 'body');
  return a;
}
function getPlayer() {
  var p = { x: getI16() / 100, y: getI16() / 100, z: getI16() / 100, ya: getTurn(), pi: getI16() / 10000,
    hp: getU8(), ar: getU8(), w: NET_ITEMS[getU8()] || 'rifle' }, f = getU8();
  p.c = f & 1; p.rl = f >> 1 & 3; p.fb = f >> 3 & 1; p.bz = f >> 4 & 1; p.pn = f >> 5 & 1; p.rp = f >> 7 & 1;
  p.rt = p.rl ? getU8() / 50 : 0; p.rn = p.rl ? getU8() : 0;
  if (f & 64) p.dh = getHit();
  return p;
}
function getBot() {
  var b = { x: getI16() / 100, z: getI16() / 100, ya: getTurn(), hp: getU8(), ar: getU8(), sh: getU8() }, f = getU8();
  b.st = NET_STATES[f & 3]; b.rl = f >> 2 & 3; b.bz = f >> 6 & 1; b.pn = f >> 7 & 1;
  b.w = NET_ITEMS[getU8()] || 'rifle';
  b.rt = b.rl ? getU8() / 50 : 0; b.rn = b.rl ? getU8() : 0;
  if (f & 16) b.se = [getI16() / 100, getI16() / 100, getI16() / 100];
  if (f & 32) b.dh = getHit();
  return b;
}
// sıra: güvenli kanaldan gelen mesajların sayısı pakettekiyle aynı mı
function mpInStep(conn, sent, now) {
  if (sent === (conn.mpGot || 0) || !conn.mpStepAt) conn.mpStepAt = now;
  return sent === (conn.mpGot || 0) || now - conn.mpStepAt > NET_STEP_MS;
}
function mpReadFast(conn, data) {
  try {
    inView = new DataView(data); inAt = 0;
    var now = performance.now(), kind = getU8(), seq = getU16(), ahead = conn.mpSeqIn === undefined ? 1 : (seq - conn.mpSeqIn) & 65535;
    if (!ahead || ahead > 32767) return null;                 // eski ya da yinelenen paket
    if (kind !== (mpRole === 'host' ? 1 : 2)) return null;
    conn.mpSeqIn = seq;
    var ok = mpInStep(conn, getU16(), now);
    inAt += 4;
    var T = inView.getUint32(inAt - 4) / 10, clk = netClock(conn, T, now), m;
    if (kind === 1) {
      m = getPlayer();
      m.t = 'st'; m.ok = ok; m.T = T; m.clk = clk; m.at = T + clk.off;
      return m;
    }
    return mpReadWorld(conn, ok, T, clk);
  } catch (e) { return null; }
}
function mpReadWorld(conn, ok, T, clk) {
  var info = conn.mpInfo, m = { t: 'wd', ok: ok && !!info, tl: getU16() / (casualOn() ? 100 : 10), players: [], bots: [], sc: info && info.sc }, n = getU8(), r, i, e;
  for (i = 0; i < n; i++) {
    r = info && info.p[getU8()];
    if (!info) inAt++;
    var age = getU8() / 2;
    e = getPlayer();
    if (!r) continue;
    e.id = r[1]; e.name = r[2]; e.team = r[3]; e.k = r[4]; e.d = r[5]; e.as = r[6]; e.zm = r[7] | 0; e.kn = r[8] | 0; e.ag = r[9] | 0;
    e.T = T - age; e.clk = clk;
    m.players.push(e);
  }
  while (inAt < inView.byteLength) {
    r = info && info.b[getU8()];
    if (!info) inAt++;
    e = getBot();
    if (!r) continue;
    e.id = r[1]; e.nm = r[2]; e.tm = r[3]; e.k = r[4]; e.d = r[5]; e.as = r[6]; e.zm = r[7] | 0;
    e.T = T; e.clk = clk;
    m.bots.push(e);
  }
  for (i in info && info.p) {                       // kendi satırın: yalnız sayılar
    r = info.p[i];
    if (r[1] === mpSelfId) m.players.push({ id: r[1], k: r[4], d: r[5] });
  }
  return m;
}

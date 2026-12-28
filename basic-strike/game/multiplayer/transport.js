/* BASIC-STRIKE · Çok oyunculu: bağlantı
   Mesaj gönderme/alma ve PeerJS yükleme. */
'use strict';

function mpSetStatus(text, err) {
  if (mpStatusEl) {
    mpStatusEl.textContent = txtOpen(text);
    mpStatusEl.classList.toggle('err', !!err);
  }
  mpSyncRoomView();
}
function mpConnOpen(c) {
  if (!c) return false;
  if (c.readyState !== undefined) return c.readyState === 'open';
  return c.open === true;
}
function mpConnSend(c, obj) {
  if (!mpConnOpen(c)) return false;
  try { c.send(JSON.stringify(obj)); } catch (e) { return false; }
  c.mpSent = ((c.mpSent || 0) + 1) & 65535;       // konum paketleri bu sayıyla sıraya girer (packets.js)
  return true;
}
function mpConnClose(c) {
  if (!c) return;
  try { c.close(); } catch (e) {}
}
function mpSendHost(obj) {
  if (mpRole !== 'guest') return;
  mpConnSend(mpHostConn, obj);
}
function mpSendTo(cid, obj) {
  if (mpRole !== 'host') return;
  var rec = mpGuests[cid];
  if (rec) mpConnSend(rec.conn, obj);
}
function mpBroadcast(obj, exceptCid) {
  if (mpRole !== 'host') return;
  for (var id in mpGuests) {
    if (exceptCid && id === exceptCid) continue;
    mpConnSend(mpGuests[id].conn, obj);
  }
}
function mpSend(obj) {
  if (mpRole === 'guest') mpSendHost(obj);
  else mpBroadcast(obj);
}

// --- tek kod modu (PeerJS buluşma sunucusu; internet ister) ---
var mpPeerJsQueue = null;

function loadPeerJS(cb) {
  if (window.Peer) { cb(null); return; }
  if (mpPeerJsQueue) { mpPeerJsQueue.push(cb); return; }
  mpPeerJsQueue = [cb];
  var s = document.createElement('script');
  s.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
  s.onload = function () {
    var q = mpPeerJsQueue; mpPeerJsQueue = null;
    for (var i = 0; i < q.length; i++) q[i](window.Peer ? null : new Error('load'));
  };
  s.onerror = function () {
    var q = mpPeerJsQueue; mpPeerJsQueue = null;
    for (var i = 0; i < q.length; i++) q[i](new Error('offline'));
  };
  document.head.appendChild(s);
}
function mpGenCode() {
  var abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', out = '';
  for (var i = 0; i < 6; i++) out += abc[Math.floor(Math.random() * abc.length)];
  return out;
}
function mpAttachEvents(conn, opened, onMessage, onClose) {
  if (!conn) return;
  var onOpen = function () { mpFastOpen(conn); opened(); };
  var onData = function (d) {
    var m = mpParse(d);
    conn.mpGot = ((conn.mpGot || 0) + 1) & 65535;
    if (!mpWireMessage(conn, m)) onMessage(m);
  };
  conn.mpOnFast = onMessage;
  if (conn.on) {
    conn.on('open', onOpen);
    conn.on('data', function (d) { onData(d); });
    conn.on('close', onClose);
    conn.on('error', function () {});
  } else {
    conn.onopen = onOpen;
    conn.onmessage = function (ev) { onData(ev.data); };
    conn.onclose = onClose;
  }
  if (mpConnOpen(conn)) setTimeout(onOpen, 0);
}
function mpParse(data) {
  try { return typeof data === 'string' ? JSON.parse(data) : data; } catch (e) { return null; }
}

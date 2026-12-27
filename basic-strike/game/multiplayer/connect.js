/* BASIC-STRIKE · Çok oyunculu: oda aç / katıl / ayrıl
   Tek kod modu ve manuel LAN kod değişimi. */
'use strict';

function mpCleanup() {
  if (mpAskMode === 'pass') mpAskClose();
  var hostConn = mpHostConn;
  mpHostConn = null;               // kapanışı kopma sanıp beklemeye geçmesin
  mpWaitEnd();
  mpHoldEnd();
  if (mpPeer) {
    try { if (mpPeer.destroy) mpPeer.destroy(); else mpPeer.close(); } catch (e) {}
  }
  for (var gid in mpGuests) mpConnClose(mpGuests[gid].conn);
  mpConnClose(hostConn);
  mpPeer = null;
  mpRoomCode = ''; mpRoomBusy = ''; mpRoomTry++;
  mpConnected = false;
  mpClearAvatars();
  mpBotGhosts = {};
  mpGuests = {};
  mpKnown = {};
  mpRosterCache = [];
  mpAssignedTeam = null;
  mpHostId = null;
  mpName = null;
  mpRoomName = '';
  mpRoomPass = '';
  mpJoinPassVal = '';
  mpRoomNameView = '';
  mpRoomLockedView = false;
  mpRole = null;
  mpStarted = false;
  mpMatchEntered = false;
  mpAllowGuestStart = false;
  mpPingMs = null;
  mpPingMap = {};
  mpPingAcc = 1.2;
  mpApplyMpLocks();
  mpRenderRoster();
}
function mpLeave() {
  if (mpRole === 'guest') mpSendHost({ t: 'bye' });
  else if (mpRole === 'host') mpBroadcast({ t: 'bye' });
  var msg = mpRoomState() !== 'room' ? '' : (mpRole === 'host' ? 'Oda kapatıldı.' : 'Odadan ayrıldın.');
  mpCleanup();
  if (startedOnce && overlayMode === 'playing') toLobby();
  mpSetStatus(msg);
}
function mpOnDisconnect(msg) {
  if (!mpRole) return;
  if (mpRole === 'guest') chatAddSystem('Ana makine oyundan ayrıldı');
  var inMatch = startedOnce && (overlayMode === 'playing' || overlayMode === 'pause');
  mpCleanup();
  if (inMatch) toLobby();
  mpSetStatus(msg || 'Ağ bağlantısı kesildi.');
}
function mpHostAnnounce() {
  if (mpRole !== 'host') return;
  for (var id in mpGuests) {
    if (!mpGuests[id].team) continue;
    mpSendTo(id, { t: 'cfg', map: selectedMapId, bots: { blue: matchBots.blue, red: matchBots.red },
      diff: botDifficulty, kill: killLimit, time: timeLimit, balance: mpBalance });
    mpSendTo(id, mpRosterPayload());
  }
}
function mpCreateHost() {
  if (!requireProfile()) return;
  mpAskOpen('create', {
    title: 'YEREL AĞDA ODA KUR',
    showName: true, showPass: true, ok: 'ODAYI AÇ', name: mpRoomName
  }, function (vals) {
    if (!vals) return;
    if (vals.map !== selectedMapId) selectMap(vals.map);
    mpCreateHostStart(vals.name, vals.pass);
  });
}
function mpCreateHostStart(name, pass) {
  if (mpRole) mpCleanup();
  if (typeof RTCPeerConnection === 'undefined') { mpSetStatus('Tarayıcın WebRTC desteklemiyor.', true); return; }
  mpRoomName = mpSanitizeRoomName(name);
  mpRoomPass = mpSanitizePass(pass);
  mpRole = 'host';
  mpName = userName;
  mpSelfId = mpSelfId || mpGetClientId();
  mpSetStatus('Davet kodu hazırlanıyor…');
  try { mpPeer = new RTCPeerConnection({ iceServers: [] }); }
  catch (e3) { mpSetStatus('WebRTC başlatılamadı: ' + e3.message, true); mpRole = null; return; }
  var ch = mpPeer.createDataChannel('d2arena', { ordered: true });
  mpHostAttach(ch);
  var done = false;
  var finish = function () {
    if (done) return;
    done = true;
    var code = btoa(JSON.stringify({ sdp: mpPeer.localDescription }));
    if (mpHostCodeEl) mpHostCodeEl.value = code;
    mpSetStatus('Davet kodu hazır. Kodu arkadaşına gönder, onun cevap kodunu alttaki kutuya yapıştır. Bu yolla yalnız bir kişi bağlanabilir.');
  };
  mpPeer.onicecandidate = function (e) { if (!e.candidate) setTimeout(finish, 400); };
  mpPeer.onicegatheringstatechange = function () { if (mpPeer.iceGatheringState === 'complete') finish(); };
  mpPeer.onconnectionstatechange = function () {
    if (mpPeer && mpPeer.connectionState === 'failed' && !mpConnected) {
      mpSetStatus('Bağlantı kurulamadı. İki cihaz da aynı yerel ağda olmalı.', true);
    }
  };
  mpPeer.createOffer().then(function (o) { return mpPeer.setLocalDescription(o); })
    .catch(function (e4) { mpSetStatus('Davet kodu oluşturulamadı: ' + e4.message, true); });
  mpApplyMpLocks(); mpRenderRoster();
}
function mpJoinFromCode() {
  if (!requireProfile()) return;
  var raw = (mpJoinCodeEl ? mpJoinCodeEl.value : '').trim();
  var offer = null;
  try { offer = JSON.parse(atob(raw)); } catch (e5) {}
  if (!offer || !offer.sdp) { mpSetStatus('Davet kodu geçersiz. Kodu eksiksiz yapıştır.', true); return; }
  if (mpRole) mpCleanup();
  mpJoinPassVal = '';
  mpRole = 'guest';
  mpName = userName;
  mpKicked = false;
  mpMatchEntered = false;
  mpSetStatus('Bağlanılıyor, cevap kodu hazırlanıyor…');
  mpPeer = new RTCPeerConnection({ iceServers: [] });
  mpPeer.ondatachannel = function (e) { mpGuestAttach(e.channel); };
  var done = false;
  var finish = function () {
    if (done) return;
    done = true;
    var code = btoa(JSON.stringify({ sdp: mpPeer.localDescription }));
    if (mpJoinAnswerEl) mpJoinAnswerEl.value = code;
    mpSetStatus('Cevap kodu hazır. Bu kodu ana makineye gönder; bağlantı kurulunca takım kartları açılacak.');
  };
  mpPeer.onicecandidate = function (e) { if (!e.candidate) setTimeout(finish, 400); };
  mpPeer.onicegatheringstatechange = function () { if (mpPeer.iceGatheringState === 'complete') finish(); };
  mpPeer.onconnectionstatechange = function () {
    if (mpPeer && mpPeer.connectionState === 'connected' && !mpConnected) mpSetStatus('Bağlandı! Takım kartları hazırlanıyor…');
    if (mpPeer && mpPeer.connectionState === 'failed' && !mpConnected) {
      mpSetStatus('Bağlantı kurulamadı. Aynı ağda olduğunuzdan emin ol.', true);
    }
  };
  mpPeer.setRemoteDescription(offer.sdp).then(function () {
    return mpPeer.createAnswer();
  }).then(function (a) {
    return mpPeer.setLocalDescription(a);
  }).catch(function (e6) { mpSetStatus('Katılım hatası: ' + e6.message, true); });
  mpApplyMpLocks(); mpRenderRoster();
}
function mpAcceptAnswer() {
  var raw = (mpAnswerCodeEl ? mpAnswerCodeEl.value : '').trim();
  var ans = null;
  try { ans = JSON.parse(atob(raw)); } catch (e7) {}
  if (!mpPeer || mpRole !== 'host') { mpSetStatus('Önce davet kodu oluştur.', true); return; }
  if (!ans || !ans.sdp) { mpSetStatus('Cevap kodu geçersiz.', true); return; }
  mpSetStatus('Cevap alındı, bağlanılıyor…');
  mpPeer.setRemoteDescription(ans.sdp).catch(function (e8) { mpSetStatus('Bağlantı hatası: ' + e8.message, true); });
}

function mpOpenRoom() {
  if (!requireProfile()) return;
  mpAskOpen('create', {
    title: 'ODA KUR',
    showName: true, showPass: true, ok: 'ODAYI AÇ', name: mpRoomName
  }, function (vals) {
    if (!vals) return;
    if (vals.map !== selectedMapId) selectMap(vals.map);
    mpOpenRoomStart(vals.name, vals.pass);
  });
}
// backCode: oda sahibi geri döndü, aynı kodla açılacak (game/multiplayer/comeback.js)
function mpOpenRoomStart(name, pass, backCode) {
  if (mpRole && !backCode) mpCleanup();
  mpRoomName = mpSanitizeRoomName(name);
  mpRoomPass = mpSanitizePass(pass);
  mpRoomBusy = 'open';
  var tryNo = ++mpRoomTry;
  mpSetStatus('');
  loadPeerJS(function (err) {
    if (tryNo !== mpRoomTry) return;            // bu arada vazgeçildi
    if (err) { mpRoomBusy = ''; mpSetStatus('Buluşma sunucusuna ulaşılamadı. İnternet yoksa aşağıdaki "Manuel kod değişimi"ni kullan.', true); return; }
    mpRole = 'host';
    mpName = userName;
    mpSelfId = mpSelfId || mpGetClientId();
    var triesLeft = backCode ? 12 : 2;        // eski kod sunucuda birkaç saniye dolu görünebilir
    var tryOpen = function () {
      if (tryNo !== mpRoomTry) return;
      var code = backCode || mpGenCode(), retry = false;
      try { mpPeer = new Peer('d2arena-' + code, { debug: 0 }); }
      catch (e3) { mpRole = null; mpRoomBusy = ''; mpSetStatus('Oda açılamadı: ' + e3.message, true); return; }
      var opened = false;
      var peer = mpPeer;
      mpPeer.on('open', function () {
        if (opened) return;                     // kopup yeniden bağlandı: oda zaten açık
        opened = true;
        mpConnected = false;
        mpRoomCode = code; mpRoomBusy = '';
        // oda, ana makine maçtayken açıldıysa: sonradan kodla gelenler lobide beklemeden bu maça alınır
        mpStarted = startedOnce && !matchEnded;
        mpSetStatus(mpStarted ? 'Oda açık. Kodu yazan arkadaşların doğrudan maça girer.'
          : 'Oda açık. Kodu arkadaşlarına gönder, herkes gelince MAÇI BAŞLAT düğmesine bas.');
        mpRenderRoster(); mpApplyMpLocks();
      });
      mpPeer.on('connection', function (conn) { mpHostAttach(conn); });
      mpPeer.on('error', function (e5) {
        if (opened || !e5 || !e5.type) return;
        if (e5.type === 'unavailable-id' && !mpConnected) {
          if (triesLeft > 0) {
            triesLeft--;
            retry = true;
            try { if (mpPeer) mpPeer.destroy(); } catch (e6) {}
            mpPeer = null;
            setTimeout(tryOpen, backCode ? 900 : 350);
            return;
          }
          mpCleanup();
          mpSetStatus('Oda kodu buluşma sunucusunda dolu kaldı. Tekrar ODA AÇ dene.', true);
          return;
        }
        if (!opened && !mpConnected && (e5.type === 'network' || e5.type === 'server-error' || e5.type === 'socket-error' || e5.type === 'socket-closed')) {
          mpSetStatus('Buluşma sunucusu yanıt vermedi (' + e5.type + '). Tekrar dene; internet yoksa manuel kod değişimini kullan.', true);
        }
      });
      mpPeer.on('disconnected', function () {
        if (retry) return;
        if (opened) { mpKeepRoom(peer); return; }
        if (!mpConnected) { mpCleanup(); mpSetStatus('Buluşma sunucusuyla bağlantı koptu. Tekrar dene.', true); }
      });
    };
    tryOpen();
  });
  mpApplyMpLocks(); mpRenderRoster();
}
function mpJoinRoom() {
  if (!requireProfile()) return;
  var raw = (mpRoomCodeEl ? mpRoomCodeEl.value : '').trim().toUpperCase().replace(/\s+/g, '');
  if (!raw) { mpSetStatus('Önce oda kodunu yaz (örn. ABC123).', true); return; }
  if (mpRole) mpCleanup();
  mpJoinPassVal = '';
  mpRoomCode = raw; mpRoomBusy = 'join';
  var tryNo = ++mpRoomTry;
  mpSetStatus('');
  loadPeerJS(function (err) {
    if (tryNo !== mpRoomTry) return;            // bu arada vazgeçildi
    mpRoomBusy = '';
    if (err) { mpRoomCode = ''; mpSetStatus('Buluşma sunucusuna ulaşılamadı. İnternet yoksa aşağıdaki "Manuel kod değişimi"ni kullan.', true); return; }
    mpRole = 'guest';
    mpName = userName;
    mpKicked = false;
    mpMatchEntered = false;
    mpAssignedTeam = null;
    mpRosterCache = [];
    mpSetStatus('');
    try { mpPeer = new Peer({ debug: 0 }); }
    catch (e6) { mpRole = null; mpRoomCode = ''; mpSetStatus('Bağlantı başlatılamadı: ' + e6.message, true); return; }
    var joined = false;
    mpPeer.on('open', function () {
      if (joined) return;                       // yeniden bağlanmayı comeback.js yürütür
      joined = true;
      try {
        mpGuestAttach(mpPeer.connect('d2arena-' + raw, { reliable: true }));
      } catch (e7) { mpSetStatus('Bağlantı hatası: ' + e7.message, true); }
    });
    mpPeer.on('error', function (e8) {
      if (mpWait && e8 && e8.type === 'peer-unavailable') { mpWait.tryAt = performance.now() + 200; return; }
      if (!mpConnected && e8 && e8.type === 'peer-unavailable') {
        mpCleanup();
        mpSetStatus('Oda bulunamadı: "' + raw + '". Kodu kontrol et; ana makine odayı açık tutmalı.', true);
      }
    });
    mpPeer.on('disconnected', function () {
      if (!mpConnected) { mpCleanup(); mpSetStatus('Buluşma sunucusuyla bağlantı koptu. Tekrar dene.', true); }
    });
  });
  mpApplyMpLocks(); mpRenderRoster();
}

/* BASIC-STRIKE · Çok oyunculu: elle kod değişimi (ekranda yok)
   İnternetsiz yerel ağda davet ve cevap koduyla bağlanma. Oyunda düğmesi yoktur; sırayla
   mpCreateHostStart(ad, şifre) → mpJoinFromCode(davet) → mpAcceptAnswer(cevap). Çıkan kod mpManualCode'da durur. */
'use strict';

var mpManualCode = '';

function mpCreateHostStart(name, pass) {
  if (mpRole) mpCleanup();
  if (typeof RTCPeerConnection === 'undefined') { mpSetStatus(txt('Tarayıcın WebRTC desteklemiyor.'), true); return; }
  mpRoomName = mpSanitizeRoomName(name);
  mpRoomPass = mpSanitizePass(pass);
  mpRole = 'host';
  mpName = userName;
  mpSelfId = mpSelfId || mpGetClientId();
  mpSetStatus(txt('Davet kodu hazırlanıyor…'));
  try { mpPeer = new RTCPeerConnection({ iceServers: [] }); }
  catch (e3) { mpSetStatus(txt('WebRTC başlatılamadı: {0}', e3.message), true); mpRole = null; return; }
  var ch = mpPeer.createDataChannel('d2arena', { ordered: true });
  mpHostAttach(ch);
  var done = false;
  var finish = function () {
    if (done) return;
    done = true;
    var code = btoa(JSON.stringify({ sdp: mpPeer.localDescription }));
    mpManualCode = code;
    mpSetStatus(txt('Davet kodu hazır. Kodu arkadaşına gönder, onun cevap koduyla bağlan. Bu yolla yalnız bir kişi bağlanabilir.'));
  };
  mpPeer.onicecandidate = function (e) { if (!e.candidate) setTimeout(finish, 400); };
  mpPeer.onicegatheringstatechange = function () { if (mpPeer.iceGatheringState === 'complete') finish(); };
  mpPeer.onconnectionstatechange = function () {
    if (mpPeer && mpPeer.connectionState === 'failed' && !mpConnected) {
      mpSetStatus(txt('Bağlantı kurulamadı. İki cihaz da aynı yerel ağda olmalı.'), true);
    }
  };
  mpPeer.createOffer().then(function (o) { return mpPeer.setLocalDescription(o); })
    .catch(function (e4) { mpSetStatus(txt('Davet kodu oluşturulamadı: {0}', e4.message), true); });
  mpApplyMpLocks(); mpRenderRoster();
}
function mpJoinFromCode(raw) {
  if (!requireProfile()) return;
  var offer = null;
  try { offer = JSON.parse(atob(String(raw || '').trim())); } catch (e5) {}
  if (!offer || !offer.sdp) { mpSetStatus(txt('Davet kodu geçersiz. Kodu eksiksiz yapıştır.'), true); return; }
  if (mpRole) mpCleanup();
  mpJoinPassVal = '';
  mpRole = 'guest';
  mpName = userName;
  mpKicked = false;
  mpMatchEntered = false;
  mpSetStatus(txt('Bağlanılıyor, cevap kodu hazırlanıyor…'));
  mpPeer = new RTCPeerConnection({ iceServers: [] });
  mpPeer.ondatachannel = function (e) { mpGuestAttach(e.channel); };
  var done = false;
  var finish = function () {
    if (done) return;
    done = true;
    var code = btoa(JSON.stringify({ sdp: mpPeer.localDescription }));
    mpManualCode = code;
    mpSetStatus(txt('Cevap kodu hazır. Bu kodu lobi sahibine gönder; bağlantı kurulunca takım kartları açılacak.'));
  };
  mpPeer.onicecandidate = function (e) { if (!e.candidate) setTimeout(finish, 400); };
  mpPeer.onicegatheringstatechange = function () { if (mpPeer.iceGatheringState === 'complete') finish(); };
  mpPeer.onconnectionstatechange = function () {
    if (mpPeer && mpPeer.connectionState === 'connected' && !mpConnected) mpSetStatus(txt('Bağlandı! Takım kartları hazırlanıyor…'));
    if (mpPeer && mpPeer.connectionState === 'failed' && !mpConnected) {
      mpSetStatus(txt('Bağlantı kurulamadı. Aynı ağda olduğunuzdan emin ol.'), true);
    }
  };
  mpPeer.setRemoteDescription(offer.sdp).then(function () {
    return mpPeer.createAnswer();
  }).then(function (a) {
    return mpPeer.setLocalDescription(a);
  }).catch(function (e6) { mpSetStatus(txt('Katılım hatası: {0}', e6.message), true); });
  mpApplyMpLocks(); mpRenderRoster();
}
function mpAcceptAnswer(raw) {
  var ans = null;
  try { ans = JSON.parse(atob(String(raw || '').trim())); } catch (e7) {}
  if (!mpPeer || mpRole !== 'host') { mpSetStatus(txt('Önce davet kodu oluştur.'), true); return; }
  if (!ans || !ans.sdp) { mpSetStatus(txt('Cevap kodu geçersiz.'), true); return; }
  mpSetStatus(txt('Cevap alındı, bağlanılıyor…'));
  mpPeer.setRemoteDescription(ans.sdp).catch(function (e8) { mpSetStatus(txt('Bağlantı hatası: {0}', e8.message), true); });
}

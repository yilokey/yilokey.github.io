/* BASIC-STRIKE · Silahı ele alınca kurma
   Silah kalkarken el kurma kolunu ya da sürgüyü çeker, parça yerine çarpar. Kurma bitmeden ateş edilmez ve
   dürbün açılmaz (shooting.js, scope.js); botlar da bekler. Şarjör değiştirince yarıda kesilir; boş silah kurulmaz.
   Elin yeri ve anlar silahın kendi dosyasında, "reload" içindeki "draw" satırındadır. t (sn): go el yola çıkar,
   grab kolu tutar, slam parça öne çarpar, end el yerine döner. AWP'de go başlangıç, len sürgünün süresidir. */
'use strict';

var cockT = -1;                    // silah ele alınalı geçen süre (sn); -1: kurma yok
var cockK = null, cockFade = 1, cockEnding = false, cockQuiet = false;
var cockScope = false;             // kurarken dürbüne basıldı: kurma bitince açılır
var _ckP = reloadPart(), cockLean = 0, cockJolt = 0, cockElbow = new THREE.Vector3();

// quiet: başkasının gözünden izlerken ses çıkmaz
function startCock(id, quiet) {
  var K = reloadKit(id);
  cockT = -1; cockScope = false;
  if (!K || !K.draw || reloading) return;
  cockK = K; cockT = 0; cockFade = 1; cockEnding = false; cockQuiet = !!quiet;
}
function killCock() { cockT = -1; }
function stopCock() { if (cockT >= 0) cockEnding = true; }       // izlenen erken ateş etti: el birden sıçramaz, 0,08 sn'de yerine döner
function cockEnd(K) { return K.bolt ? K.draw.T.go + K.draw.T.len : K.draw.T.end; }
function cockTime(id) { var K = reloadKit(id); return K && K.draw ? cockEnd(K) : 0; }      // silahı ele alınca beklenen süre (sn)
// bitmek üzere: bu anda basılan ateş boşa gitmez, kurulur kurulmaz atılır
function cockNearEnd() { return cockT >= 0 && cockEnd(cockK) - cockT < AWP_EARLY; }

function stepCock(dt) {
  if (cockT < 0) return;
  if (reloading || scoped || currentWeapon().id !== cockK.id || (!cockQuiet && ammo[curW] <= 0)) { killCock(); return; }
  if (paused) return;
  var a = cockT, T = cockK.draw.T, id = cockK.id;
  cockT += dt;
  if (cockEnding) { cockFade -= dt / 0.08; if (cockFade <= 0) killCock(); return; }
  if (!cockQuiet) {
    if (cockK.bolt) boltSounds((a - T.go) / T.len, (cockT - T.go) / T.len, function (kind) { if (kind !== 'boltBack') playReloadStage(kind, id, 0.8); else playSnd('boltBack:' + id, 0.8); });      // kovan düşmez
    else {
      if (a < T.grab && cockT >= T.grab) cockSound('back', id);
      if (a < T.slam && cockT >= T.slam) cockSound('slam', id);
    }
  }
  if (cockT >= cockEnd(cockK)) {
    killCock();
    if (cockScope && !inputBlocked()) cycleScope();
  }
}
// AK'nın ve hafif taramalıların çekilme sesi ayrıdır; öbürlerinde sürgü arkaya dayanınca aynı parça daha hafif ve ince öter
function cockSound(part, id) {
  if (reloadKit(id).pump) { playSnd((part === 'slam' ? 'pumpFwd:' : 'pumpBack:') + id, 0.8); return; }
  var slam = (currentWeapon().cls === 'pistol' ? 'slideSlam:' : 'boltSlam:') + id;
  if (part === 'slam') playSnd(slam, 0.8);
  else if (SND['bolt:' + id]) playSnd('bolt:' + id, 0.8);
  else playSnd(slam, 0.4, { rate: 1.14, wait: 0.07 });
}

// silahın o anki yatması (cockLean) ve sarsıntısı (cockJolt), 0..1
function cockMove() {
  var T = cockK.draw.T, t = cockT, end = cockEnd(cockK), hit = cockK.bolt ? T.go + T.len * 0.78 : T.slam;
  cockLean = cockFade * smooth01((t - T.go) / 0.20) * (1 - smooth01((t - hit - 0.03) / (end - hit - 0.03)));
  cockJolt = cockFade * (t >= hit ? Math.exp(-(t - hit) * 17) : 0);
}
// eller ve oynayan parçalar. o: newReloadPose(); o.rack 0..1 sürgü ya da kurma kolu ne kadar geride
function cockPose(o) {
  var K = cockK, D = K.draw, T = D.T, t = cockT, u, hand;
  if (K.bolt) {
    boltPose(K, clamp01((t - T.go) / T.len), o);
    o.lift *= cockFade; o.back *= cockFade;
    if (cockFade < 1) { _ckP.p.copy(o.right.p); _ckP.q.copy(o.right.q); _ckP.pose = o.right.pose; reloadMix(o.right, K.right, _ckP, cockFade); }
    return;
  }
  u = smooth01((t - T.grab) / ((T.slam - T.grab) * 0.88));
  hand = smooth01((t - T.go) / (T.grab - T.go)) * (1 - smooth01((t - T.slam - 0.02) / (T.end - T.slam - 0.02))) * cockFade;
  _ckP.p.copy(D.p).addScaledVector(D.pull, u); _ckP.q.copy(D.q); _ckP.pose = D.pose;
  reloadMix(o.left, K.base, _ckP, hand, 0.45);
  cockElbow.copy(D.elbow).multiplyScalar(hand);                    // dirsek sola açılır: kol silahın önünü kapatmaz
  o.left.p.addScaledVector(D.arc, Math.sin(Math.PI * hand));       // el silahın içinden değil çevresinden dolaşır
  o.rack = (t < T.slam ? u : 1 - clamp01((t - T.slam) / 0.045)) * cockFade;
}

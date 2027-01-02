/* BASIC-STRIKE · Bıçak görünüşleri
   Klasik bıçak ve karambit. Yalnız görünüş değişir; hasar, hız ve menzil aynıdır (weapons/knife.js).
   Oyuncu envanterden seçer (game/ui/inventory.js); seçimi öbür oyunculara da gider (multiplayer/sync.js). */
'use strict';

// model: weapons/ içindeki kimliği. Sıra numarası kaydedilir ve ağdan gider: yenisini sona ekle
var KNIFE_LOOKS = [
  { model: 'knife', name: txt('Klasik Bıçak'), img: 'previews/weapons/knife.png?v=20270105f' },
  { model: 'karambit', name: 'Karambit', img: 'previews/weapons/karambit.png?v=20270105f' }
];
var knifeLook = 0;                 // senin seçtiğin
var viewKnife = 0;                 // ekrandaki elde duran: seninki ya da izlediğin oyuncununki

function knifeClean(n) { return KNIFE_LOOKS[n | 0] ? n | 0 : 0; }
function knifeModel(n) { return KNIFE_LOOKS[knifeClean(n)].model; }
// öldürme akışında görünecek silah: bıçaksa vuranın kullandığı bıçak. kid: vuranın ağ kimliği (sen, konuk; bot ise boş)
function killWeapon(w, kid) {
  if (w !== 'knife') return w;
  var rec = kid && mpGuests ? mpGuests[kid] : null;
  return knifeModel(kid === 'me' || (kid && kid === mpSelfId) ? knifeLook : rec ? rec.kn : 0);
}
function setViewKnife(n) {
  n = knifeClean(n);
  if (n === viewKnife) return;
  viewKnife = n;
  knifeViews[1 - n].visible = false;
  weaponGroups.knife = knifeViews[n];
  meleeSwingT = 0;
  updateViewModelVisibility();
}
// envanterden seçildi: elindeyse hemen değişir
function setKnifeLook(n) {
  knifeLook = knifeClean(n);
  if (!spec.on) { setViewKnife(knifeLook); updateHudAmmo(); }
}
/* Seçim kendi kaydında durur ve yalnız envanterden değişir: açık kalan ikinci bir pencere ya da
   oyunun eski bir sürümü öbür ayarları yazarken bunu ezemez */
var KNIFE_KEY = 'dust2-knife';
function saveKnifeLook() { try { localStorage.setItem(KNIFE_KEY, String(knifeLook)); } catch (e) {} }
function loadKnifeLook(old) {
  var s = null;
  try { s = localStorage.getItem(KNIFE_KEY); } catch (e) {}
  setKnifeLook(s === null ? old : s);
  if (s === null && knifeLook) saveKnifeLook();
}
function setAvatarKnife(t, n) {
  n = knifeClean(n);
  if (!t || (t.knife | 0) === n) return;
  t.knife = n;
  if (t.curGunId === 'knife') setAvatarWeapon(t, 'knife', false);
}

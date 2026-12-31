/* BASIC-STRIKE · Görüntü ayarları
   Grafik kalitesi, gölge, kenar yumuşatma ve çözünürlük ölçeği. Yalnız bu bilgisayarda geçerlidir, öbür oyunculara gitmez.
   Sahneden önce yüklenir: kenar yumuşatma ancak ekran kartı açılırken seçilebilir.
   Ayar ekranı: game/ui/video-settings.js · tam ekran: game/core/fullscreen.js */
'use strict';

var VIDEO_KEY = 'basicstrike.video';
// hazır kaliteler
var VIDEO_SETS = {
  low:  { shadow: 'simple', aa: false },
  mid:  { shadow: 'mid',    aa: true },
  high: { shadow: 'high',   aa: true }
};
/* type: gölge kenarının hesabı (0 ucuz, 2 yumuşak) · size: gölge resminin boyu · live: her karede yeniden çizilir
   live false: haritanın gölgesi bir kez çizilir, askerlerin ayağının altına yuvarlak gölge konur (game/effects/feet-shadow.js) */
var SHADOW_SETS = {
  simple: { type: 0, size: 2048, live: false },
  mid:    { type: 0, size: 1536, live: true },
  high:   { type: 2, size: 2048, live: true }
};
var SCALE_MIN = 70;                // çözünürlük ölçeği en az (%)

var videoCfg = { shadow: 'high', aa: true, scale: 100, full: false };
(function () {
  var s = {};
  try { s = JSON.parse(localStorage.getItem(VIDEO_KEY) || '{}') || {}; } catch (e) {}
  if (SHADOW_SETS.hasOwnProperty(s.shadow)) videoCfg.shadow = s.shadow;
  if (typeof s.aa === 'boolean') videoCfg.aa = s.aa;
  if (typeof s.scale === 'number') videoCfg.scale = Math.max(SCALE_MIN, Math.min(100, Math.round(s.scale)));
  if (typeof s.full === 'boolean') videoCfg.full = s.full;
})();
var videoAa = videoCfg.aa;         // bu açılışta kullanılan kenar yumuşatma (scene.js); ayar değişirse yenilenince geçer

function videoSave() { try { localStorage.setItem(VIDEO_KEY, JSON.stringify(videoCfg)); } catch (e) {} }
// seçili ayarlar hangi hazır kaliteye uyuyor; hiçbirine uymuyorsa boş
function videoLevel() {
  for (var id in VIDEO_SETS) if (VIDEO_SETS[id].shadow === videoCfg.shadow && VIDEO_SETS[id].aa === videoCfg.aa) return id;
  return '';
}

// ucuz gölgenin kenarı basamak basamak olmasın: komşu dört nokta arasında geçiş
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(
  /#else\s+shadow = texture2DCompare\( shadowMap, shadowCoord\.xy, shadowCoord\.z \);/,
  '#else\n vec2 st = 1.0 / shadowMapSize, sp = shadowCoord.xy * shadowMapSize - 0.5, sf = fract( sp ); sp = ( floor( sp ) + 0.5 ) * st;\n' +
  ' shadow = mix( mix( texture2DCompare( shadowMap, sp, shadowCoord.z ), texture2DCompare( shadowMap, sp + vec2( st.x, 0.0 ), shadowCoord.z ), sf.x ),' +
  ' mix( texture2DCompare( shadowMap, sp + vec2( 0.0, st.y ), shadowCoord.z ), texture2DCompare( shadowMap, sp + st, shadowCoord.z ), sf.x ), sf.y );');

// ---------- uygulama ----------
function videoPixelRatio() { return Math.min(window.devicePixelRatio || 1, 2) * videoCfg.scale / 100; }
function applyShadows() {
  var q = SHADOW_SETS[videoCfg.shadow], old = renderer.shadowMap.type;
  renderer.shadowMap.type = q.type;
  renderer.shadowMap.autoUpdate = q.live;
  shadowDirty = true;
  if (sun.shadow.mapSize.x !== q.size) {
    sun.shadow.mapSize.set(q.size, q.size);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  }
  if (old !== q.type) scene.traverse(function (o) {        // malzemeler yeni gölge hesabıyla yeniden derlenir
    if (o.material) [].concat(o.material).forEach(function (m) { m.needsUpdate = true; });
  });
}

/* Basit gölgede her çizimden önce ve sonra (loop.js): harita değiştiyse gölgesi bir kez çizilir.
   O sırada askerler ve silahlar gölge vermez, yoksa gölgeleri yerde donup kalır. */
var shadowHid = [];
function shadowsBefore() {
  if (renderer.shadowMap.autoUpdate || !shadowDirty) return;
  shadowDirty = false;
  scene.children.forEach(function (c) {
    if (c !== worldRoot) c.traverse(function (o) { if (o.isMesh && o.castShadow) { o.castShadow = false; shadowHid.push(o); } });
  });
  renderer.shadowMap.needsUpdate = true;
}
function shadowsAfter() { while (shadowHid.length) shadowHid.pop().castShadow = true; }

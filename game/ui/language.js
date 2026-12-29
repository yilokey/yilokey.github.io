/* BASIC-STRIKE · Dil: Türkçe ve İngilizce
   Oyundaki yazılar Türkçe yazılır, İngilizceleri language-en.js sözlüğündedir. Yeni yazı eklerken:
     txt('Süre doldu')                          düz yazı
     txt('{0} tur kazanan', roundGoal)          içine sayı ya da ad giren yazı
     txtNet(...)                                öbür oyunculara giden yazı: herkes kendi dilinde görür (txtOpen açar)
   ve sözlüğe İngilizcesini ekle; eklenmezse Türkçesi görünür. index.html'deki yazılar da aynı sözlükten çevrilir. */
'use strict';

var LANG_KEY = 'basicstrike.lang';
// ayarlardan seçilen dil; seçilmediyse sistemin dili: Türkçeyse Türkçe, değilse ya da bilinmiyorsa İngilizce
function langPick() {
  var s = '';
  try { s = localStorage.getItem(LANG_KEY) || ''; } catch (e) {}
  if (s === 'tr' || s === 'en') return s;
  return /^tr\b/i.test((navigator.languages && navigator.languages[0]) || navigator.language || '') ? 'tr' : 'en';
}
var LANG = langPick();

function txt(key) {
  var s = LANG === 'en' && LANG_EN.hasOwnProperty(key) ? LANG_EN[key] : key, a = arguments;
  if (a.length < 2) return s;
  s = s.replace(/\{(\d+)\}/g, function (m, n) { return a[+n + 1]; });
  // İngilizcede 1 tekil yazılır: 1 kills → 1 kill
  return LANG === 'en' ? s.replace(/(^|[^\d.,:])1 (kill|death|assist|star|headshot|round|minute|bot|player)s\b/gi, '$11 $2') : s;
}
// büyük harfe çevir (Türkçede i → İ)
function txtUp(s) { return s.toLocaleUpperCase(LANG); }
function txtNet() { return '\u0001' + JSON.stringify(Array.prototype.slice.call(arguments)); }
function txtOpen(s) {
  if (typeof s !== 'string' || s.charCodeAt(0) !== 1) return s;
  try { return txt.apply(null, JSON.parse(s.slice(1)).map(function (v, i) { return i ? txtOpen(v) : String(v); })); } catch (e) { return ''; }
}

// sayfadaki hazır yazılar
function langPage() {
  document.documentElement.lang = LANG;
  if (LANG !== 'en' || !document.body) return;
  var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n, t, k;
  while ((n = w.nextNode())) {
    if (/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) continue;
    k = n.nodeValue.replace(/\s+/g, ' '); t = k.trim();
    if (t && LANG_EN.hasOwnProperty(t)) n.nodeValue = k.replace(t, function () { return LANG_EN[t]; });
  }
  ['title', 'placeholder', 'aria-label', 'alt'].forEach(function (at) {
    Array.prototype.forEach.call(document.querySelectorAll('[' + at + ']'), function (el) {
      var v = el.getAttribute(at).trim();
      if (LANG_EN.hasOwnProperty(v)) el.setAttribute(at, LANG_EN[v]);
    });
  });
}
// ayarlardaki seçim: sayfa yeni dille baştan açılır
function langSet(id) {
  if (id === LANG) return;
  function go() {
    try { localStorage.setItem(LANG_KEY, id); } catch (e) {}
    leaveForGood = true;
    location.reload();
  }
  if (!matchRunning() && !mpRole) { go(); return; }
  askSure({
    title: txt('Dil değiştirilsin mi?'),
    text: mpRole ? txt('Oyun yeniden açılır ve odadan ayrılırsın.') : txt('Oyun yeniden açılır, devam eden maç biter.'),
    yes: txt('EVET, DEĞİŞTİR'), any: true
  }, go);
}
langPage();                        // açılış ekranı; sayfanın kalanı game/core/boot.js başında çevrilir

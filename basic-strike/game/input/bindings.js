/* BASIC-STRIKE · Tuş atamaları
   Hangi işin hangi tuşta olduğu. Varsayılan tuşlar BINDS listesinde; yeni bir iş eklersen buraya bir satır,
   tuşa basınca ne olacağını da game/input/actions.js dosyasına yaz. Ayar ekranı: game/ui/controls.js */
'use strict';

// def: varsayılan tuş ve ikinci tuş · hold: basılı tutulan iş (fare tekerleğine verilemez)
var BINDS = [
  { id: 'forward', group: 'HAREKET', name: 'İleri', def: ['KeyW', 'ArrowUp'], hold: true },
  { id: 'back', group: 'HAREKET', name: 'Geri', def: ['KeyS', 'ArrowDown'], hold: true },
  { id: 'left', group: 'HAREKET', name: 'Sola', def: ['KeyA', 'ArrowLeft'], hold: true },
  { id: 'right', group: 'HAREKET', name: 'Sağa', def: ['KeyD', 'ArrowRight'], hold: true },
  { id: 'jump', group: 'HAREKET', name: 'Zıpla', def: ['Space', ''] },
  { id: 'crouch', group: 'HAREKET', name: 'Eğil', def: ['ControlLeft', 'ControlRight'], hold: true },
  { id: 'walk', group: 'HAREKET', name: 'Sessiz yürü', def: ['ShiftLeft', 'ShiftRight'], hold: true },

  { id: 'fire', group: 'SİLAH VE BOMBA', name: 'Ateş', note: 'bombayı uzağa at · bıçakla savur', def: ['Mouse0', ''], hold: true },
  { id: 'alt', group: 'SİLAH VE BOMBA', name: 'Dürbün', note: 'bombayı yakına at · bıçakla sapla', def: ['Mouse2', ''], hold: true },
  { id: 'reload', group: 'SİLAH VE BOMBA', name: 'Şarjör değiştir', def: ['KeyR', ''] },
  { id: 'rifle', group: 'SİLAH VE BOMBA', name: 'Tüfek', def: ['Digit1', ''] },
  { id: 'pistol', group: 'SİLAH VE BOMBA', name: 'Tabanca', def: ['Digit2', ''] },
  { id: 'knife', group: 'SİLAH VE BOMBA', name: 'Bıçak', note: '%20 hızlı koşarsın', def: ['Digit3', ''] },
  { id: 'smoke', group: 'SİLAH VE BOMBA', name: 'Sis bombası', note: 'tekrar bas: bırak', def: ['Digit4', ''] },
  { id: 'flash', group: 'SİLAH VE BOMBA', name: 'Flaş bombası', note: 'tekrar bas: bırak', def: ['Digit5', ''] },
  { id: 'he', group: 'SİLAH VE BOMBA', name: 'El bombası', note: 'tekrar bas: bırak', def: ['Digit6', ''] },
  { id: 'buy', group: 'SİLAH VE BOMBA', name: 'Silah menüsü', note: 'kendi doğuş bölgende', def: ['KeyB', ''] },

  { id: 'score', group: 'EKRAN VE SOHBET', name: 'Skor tablosu', note: 'basılı tut', def: ['Tab', ''], hold: true },
  { id: 'chatTeam', group: 'EKRAN VE SOHBET', name: 'Takıma yaz', def: ['KeyU', ''] },
  { id: 'chatAll', group: 'EKRAN VE SOHBET', name: 'Herkese yaz', def: ['KeyY', ''] },
  { id: 'console', group: 'EKRAN VE SOHBET', name: 'Konsol', note: 'önce GELİŞTİRİCİ bölümünden aç', def: ['Backquote', ''] }
];
// hiçbir işe verilemeyen tuşlar: Esc menüyü açar, diğerleri tarayıcının ve Windows'undur
var KEYS_LOCKED = ['Escape', 'F12', 'MetaLeft', 'MetaRight', 'ContextMenu', 'AltRight'];

var bindDef = {};      // iş → BINDS satırı
var binds = {};        // iş → [tuş, ikinci tuş]
var bindOf = {};       // tuş → iş
var keyCaps = {};      // tuş → üstünde yazan harf (klavye düzenine göre)

function bindIndex() {
  bindOf = {};
  for (var i = 0; i < BINDS.length; i++) {
    var b = binds[BINDS[i].id];
    for (var k = 0; k < 2; k++) if (b[k]) bindOf[b[k]] = BINDS[i].id;
  }
}
function bindResetAll() {
  for (var i = 0; i < BINDS.length; i++) binds[BINDS[i].id] = BINDS[i].def.slice();
  bindIndex();
}
for (var bdI = 0; bdI < BINDS.length; bdI++) bindDef[BINDS[bdI].id] = BINDS[bdI];
bindResetAll();

function bindIsDefault(id) { return binds[id][0] === bindDef[id].def[0] && binds[id][1] === bindDef[id].def[1]; }
// işin tuşlarından biri basılı mı
function held(id) { var b = binds[id]; return !!(keys[b[0]] || keys[b[1]]); }

// code '' ise tuş kaldırılır. Tuş başka işteyse ondan alınır ve o işin adı (id) döner
function bindSet(id, slot, code) {
  var from = code ? bindOf[code] : '', lost = '';
  if (from) {
    var at = binds[from].indexOf(code);
    if (from === id && at === slot) return '';
    if (from === id) binds[id][at] = binds[id][slot];     // aynı işin iki tuşu yer değiştirir
    else { binds[from][at] = ''; lost = from; }
  }
  binds[id][slot] = code || '';
  bindIndex();
  return lost;
}

// ---------- kayıt: yalnız değiştirilen tuşlar saklanır ----------
function bindSave() {
  var out = { b: {}, caps: keyCaps };
  for (var i = 0; i < BINDS.length; i++) if (!bindIsDefault(BINDS[i].id)) out.b[BINDS[i].id] = binds[BINDS[i].id].slice();
  return out;
}
function bindLoad(data) {
  bindResetAll();
  if (!data || typeof data !== 'object' || !data.b || typeof data.b !== 'object') return;
  function ok(c) { return typeof c === 'string' && /^[A-Za-z0-9]{1,24}$/.test(c) && KEYS_LOCKED.indexOf(c) < 0; }
  var id;
  for (id in data.b) if (bindDef[id] && Array.isArray(data.b[id])) binds[id] = ['', ''];
  for (id in data.b) {
    if (!bindDef[id] || !Array.isArray(data.b[id])) continue;
    for (var k = 0; k < 2; k++) if (ok(data.b[id][k])) { bindIndex(); bindSet(id, k, data.b[id][k]); }
  }
  bindIndex();
  for (var c in data.caps || {}) if (ok(c) && typeof data.caps[c] === 'string' && data.caps[c].length === 1) keyCaps[c] = data.caps[c];
}

// ---------- tuşların ekrandaki adı ----------
var KEY_NAMES = {
  Space: 'Space', Tab: 'Tab', Enter: 'Enter', Backspace: 'Backspace', CapsLock: 'Caps Lock', Escape: 'Esc',
  ShiftLeft: 'Sol Shift', ShiftRight: 'Sağ Shift', ControlLeft: 'Sol Ctrl', ControlRight: 'Sağ Ctrl', AltLeft: 'Alt', AltRight: 'AltGr',
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
  Insert: 'Insert', Delete: 'Delete', Home: 'Home', End: 'End', PageUp: 'Page Up', PageDown: 'Page Down',
  NumpadAdd: 'Num +', NumpadSubtract: 'Num -', NumpadMultiply: 'Num *', NumpadDivide: 'Num /', NumpadDecimal: 'Num ,', NumpadEnter: 'Num Enter',
  Mouse0: 'Sol tık', Mouse1: 'Orta tık', Mouse2: 'Sağ tık', Mouse3: 'Fare yan 1', Mouse4: 'Fare yan 2',
  WheelUp: 'Tekerlek ↑', WheelDown: 'Tekerlek ↓',
  Backquote: '"', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'",
  Backslash: '\\', IntlBackslash: '<', Comma: ',', Period: '.', Slash: '/'
};
function keyName(code) {
  if (!code) return '';
  var cap = keyCaps[code];
  if (cap) {
    if (cap === 'i') return code === 'KeyI' ? 'I' : 'İ';     // Türkçe klavyede KeyI tuşu "ı", Quote tuşu "i"dir
    if (cap === 'ı') return 'I';
    return cap.toUpperCase();
  }
  if (KEY_NAMES[code]) return KEY_NAMES[code];
  var m = /^(Key|Digit)(.)$/.exec(code);
  if (m) return m[2];
  m = /^Numpad(\d)$/.exec(code);
  return m ? 'Num ' + m[1] : code;
}
// işin oyun içindeki kısa adı: iki Shift de aynı işteyse yalnız "Shift"
function bindLabel(id) {
  var b = binds[id], c = b[0] || b[1];
  if (!c) return '—';
  var pair = /^(Shift|Control)(Left|Right)$/.exec(c);
  if (pair && bindOf[pair[1] + 'Left'] === id && bindOf[pair[1] + 'Right'] === id) return pair[1] === 'Control' ? 'Ctrl' : 'Shift';
  return keyName(c);
}

// bazı uzak masaüstü / ekran klavyeleri e.code göndermez: harften bulunur
function keyCode(e) {
  if (e.code) return e.code;
  var k = e.key || '';
  if (/^[a-z]$/i.test(k)) return 'Key' + k.toUpperCase();
  if (/^\d$/.test(k)) return 'Digit' + k;
  if (k === ' ') return 'Space';
  if (k === 'Shift' || k === 'Control') return k + 'Left';
  return k === 'Tab' || k === 'Escape' || k === 'Enter' || /^Arrow/.test(k) ? k : '';
}

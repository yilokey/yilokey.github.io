/* BASIC-STRIKE · Tuş atamaları
   Hangi işin hangi tuşta olduğu. Varsayılan tuşlar BINDS listesinde; yeni bir iş eklersen buraya bir satır,
   tuşa basınca ne olacağını da game/input/actions.js dosyasına yaz. Ayar ekranı: game/ui/controls.js */
'use strict';

// def: varsayılan tuş ve ikinci tuş · hold: basılı tutulan iş (fare tekerleğine verilemez)
var BINDS = [
  { id: 'forward', group: txt('Hareket'), name: txt('İleri'), def: ['KeyW', 'ArrowUp'], hold: true },
  { id: 'back', group: txt('Hareket'), name: txt('Geri'), def: ['KeyS', 'ArrowDown'], hold: true },
  { id: 'left', group: txt('Hareket'), name: txt('Sola'), def: ['KeyA', 'ArrowLeft'], hold: true },
  { id: 'right', group: txt('Hareket'), name: txt('Sağa'), def: ['KeyD', 'ArrowRight'], hold: true },
  { id: 'jump', group: txt('Hareket'), name: txt('Zıpla'), def: ['Space', ''] },
  { id: 'crouch', group: txt('Hareket'), name: txt('Eğil'), def: ['ControlLeft', 'ControlRight'], hold: true },
  { id: 'walk', group: txt('Hareket'), name: txt('Sessiz yürü'), def: ['ShiftLeft', 'ShiftRight'], hold: true },

  { id: 'fire', group: txt('Silah ve bomba'), name: txt('Ateş'), note: txt('bombayı uzağa at · bıçakla savur'), def: ['Mouse0', ''], hold: true },
  { id: 'alt', group: txt('Silah ve bomba'), name: txt('Dürbün'), note: txt('bombayı yakına at · bıçakla sapla'), def: ['Mouse2', ''], hold: true },
  { id: 'reload', group: txt('Silah ve bomba'), name: txt('Şarjör değiştir'), def: ['KeyR', ''] },
  { id: 'next', group: txt('Silah ve bomba'), name: txt('Sonraki silah'), note: txt('silah, tabanca, bıçak, bombalar, C4'), def: ['WheelDown', ''] },
  { id: 'prev', group: txt('Silah ve bomba'), name: txt('Önceki silah'), def: ['WheelUp', ''] },
  { id: 'rifle', group: txt('Silah ve bomba'), name: txt('Tüfek'), def: ['Digit1', ''] },
  { id: 'pistol', group: txt('Silah ve bomba'), name: txt('Tabanca'), def: ['Digit2', ''] },
  { id: 'knife', group: txt('Silah ve bomba'), name: txt('Bıçak'), note: txt('%20 hızlı koşarsın'), def: ['Digit3', ''] },
  { id: 'nade', group: txt('Silah ve bomba'), name: txt('Bombalar'), note: txt('her basışta sıradaki: flaş, sis, el bombası'), def: ['Digit4', ''] },
  { id: 'bomb', group: txt('Silah ve bomba'), name: txt('C4 bombası'), note: txt('taşıyorsan ele al'), def: ['Digit5', ''] },
  { id: 'flash', group: txt('Silah ve bomba'), name: txt('Flaş bombası'), note: txt('tekrar bas: bırak'), def: ['Digit6', ''] },
  { id: 'smoke', group: txt('Silah ve bomba'), name: txt('Sis bombası'), note: txt('tekrar bas: bırak'), def: ['Digit7', ''] },
  { id: 'he', group: txt('Silah ve bomba'), name: txt('El bombası'), note: txt('tekrar bas: bırak'), def: ['Digit8', ''] },
  { id: 'inspect', group: txt('Silah ve bomba'), name: txt('Bıçağı çevir'), note: txt('bıçak elindeyken'), def: ['KeyF', ''] },
  { id: 'last', group: txt('Silah ve bomba'), name: txt('Son silah'), note: txt('son iki silah arasında geç'), def: ['KeyQ', ''] },
  { id: 'buy', group: txt('Silah ve bomba'), name: txt('Silah menüsü'), note: txt('kendi doğuş bölgende'), def: ['KeyB', ''] },
  { id: 'drop', group: txt('Silah ve bomba'), name: txt('Silahı bırak'), note: txt('C4 ya da bıçak elindeyse bombayı'), def: ['KeyG', ''] },
  { id: 'use', group: txt('Silah ve bomba'), name: txt('Kullan'), note: txt('yerden silah al · bomba kur, imha et'), def: ['KeyE', ''], hold: true },

  { id: 'score', group: txt('Ekran ve sohbet'), name: txt('Skor tablosu'), note: txt('basılı tut'), def: ['Tab', ''], hold: true },
  { id: 'side', group: txt('Ekran ve sohbet'), name: txt('Taraf seç'), note: txt('mavi, kırmızı ya da izleyici'), def: ['KeyM', ''] },
  { id: 'chatTeam', group: txt('Ekran ve sohbet'), name: txt('Takıma yaz'), def: ['KeyU', ''] },
  { id: 'chatAll', group: txt('Ekran ve sohbet'), name: txt('Herkese yaz'), def: ['KeyY', ''] },
  { id: 'console', group: txt('Ekran ve sohbet'), name: txt('Konsol'), note: txt('önce Ayarlar → Geliştirici bölümünden aç'), def: ['Backquote', ''] }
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
  ShiftLeft: txt('Sol Shift'), ShiftRight: txt('Sağ Shift'), ControlLeft: txt('Sol Ctrl'), ControlRight: txt('Sağ Ctrl'), AltLeft: 'Alt', AltRight: 'AltGr',
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
  Insert: 'Insert', Delete: 'Delete', Home: 'Home', End: 'End', PageUp: 'Page Up', PageDown: 'Page Down',
  NumpadAdd: 'Num +', NumpadSubtract: 'Num -', NumpadMultiply: 'Num *', NumpadDivide: 'Num /', NumpadDecimal: 'Num ,', NumpadEnter: 'Num Enter',
  Mouse0: txt('Sol tık'), Mouse1: txt('Orta tık'), Mouse2: txt('Sağ tık'), Mouse3: txt('Fare yan 1'), Mouse4: txt('Fare yan 2'),
  WheelUp: txt('Tekerlek ↑'), WheelDown: txt('Tekerlek ↓'),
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

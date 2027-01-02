/* BASIC-STRIKE · Tuşların yaptığı işler
   Klavye tuşu da fare düğmesi de buradan geçer: basınca inputDown, bırakınca inputUp.
   Hangi işin hangi tuşta olduğu game/input/bindings.js dosyasında. */
'use strict';

// yuva numaraları oyunun içindedir (chooseSlot); basılan tuşla ilgisi yoktur
var BIND_SLOT = { rifle: 1, pistol: 2, knife: 3, smoke: 4, flash: 5, he: 6, bomb: 7 };

// bir pencere açıkken ya da oda sahibi beklenirken oyun tuşları çalışmaz
function inputBlocked() {
  return paused || menuOpen || chatOpen || buyOpen || sideOpen || consoleOpen || loadOpen || mpFrozen();
}
function inputDown(code, repeat) {
  keys[code] = true;
  var id = bindOf[code];
  if (!id || repeat) return;
  if (spec.on) {                       // ölüyken: izlenen arkadaş, bakış, botu kontrol etme
    if (id === 'fire' || id === 'alt') { specNext(id === 'fire' ? 1 : -1); return; }
    if (id === 'crouch') { specToggle(); return; }
    if (id === 'use') { ctrlAsk(); return; }
    if (BIND_SLOT[id] || id === 'next' || id === 'prev' || id === 'nade' || id === 'reload' || id === 'drop' || id === 'buy' || id === 'last' || id === 'inspect') return;
  }
  if (BIND_SLOT[id]) chooseSlot(BIND_SLOT[id]);
  else if (id === 'next' || id === 'prev') stepWeapon(id === 'next' ? 1 : -1);
  else if (id === 'nade') nextNade();
  else if (id === 'jump' && /^Wheel/.test(code)) jumpPressT = performance.now();        // bunnyhop yalnız tekerlekle: player/movement.js
  else if (id === 'fire') { triggerHeld = true; triggerQueued = true; }
  else if (id === 'alt') {
    heavyHeld = true;
    if (gadgetSel || currentWeapon().melee) triggerHeavyQueued = true;
    else cycleScope();
  }
  else if (id === 'reload') startReload();
  else if (id === 'last') lastWeapon();
  else if (id === 'inspect') inspectKnife();
  else if (id === 'buy') toggleBuyMenu();
  else if (id === 'drop') dropHeld();
  else if (id === 'use') { if (!bombUse()) useGun(); }        // bomba işi basılı tutulunca yürür: stepMyAct
  else if (id === 'score') showScoreboard();
  else if (id === 'side') openSideMenu();
  else if (id === 'chatTeam') openChat('team');
  else if (id === 'chatAll') openChat('all');
  else if (id === 'console') dcOpen();
}
function inputUp(code) {
  keys[code] = false;
  var id = bindOf[code];
  if (id === 'fire') triggerHeld = held('fire');
  else if (id === 'alt') heavyHeld = held('alt');
  else if (id === 'score') hideScoreboard();
}

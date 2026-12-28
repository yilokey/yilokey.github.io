/* BASIC-STRIKE · Tuşların yaptığı işler
   Klavye tuşu da fare düğmesi de buradan geçer: basınca inputDown, bırakınca inputUp.
   Hangi işin hangi tuşta olduğu game/input/bindings.js dosyasında. */
'use strict';

var BIND_SLOT = { rifle: 1, pistol: 2, knife: 3, smoke: 4, flash: 5, he: 6 };

// bir pencere açıkken ya da oda sahibi beklenirken oyun tuşları çalışmaz
function inputBlocked() {
  return paused || menuOpen || chatOpen || buyOpen || consoleOpen || loadOpen || mpFrozen();
}
function inputDown(code, repeat) {
  keys[code] = true;
  var id = bindOf[code];
  if (!id || repeat) return;
  if (BIND_SLOT[id]) chooseSlot(BIND_SLOT[id]);
  else if (id === 'fire') { triggerHeld = true; triggerQueued = true; }
  else if (id === 'alt') {
    heavyHeld = true;
    if (gadgetSel || currentWeapon().melee) triggerHeavyQueued = true;
    else cycleScope();
  }
  else if (id === 'reload') startReload();
  else if (id === 'buy') toggleBuyMenu();
  else if (id === 'score') showScoreboard();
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

/* BASIC-STRIKE · Casual: iade
   Bu tur satın aldığını kullanmadıysan, satın alma süresi içinde geri verip paranı alırsın.
   Silahla ateş ettiysen ya da silahı bıraktıysan, zırhla hasar aldıysan, bombayı attıysan iade olmaz.
   Çok oyunculuda kaydın aslı oda sahibindedir (rec.bought). Düğmenin görünüşü: game/ui/buy-menu.js */
'use strict';

// bu tur alınanlar · old: yerine geçtiği için yere bırakılan silah · armor, helmet, hp: alırkenki durum
var bought = [];
function boughtAdd(list, id, price, who, old) {
  list.push({ id: id, price: price, old: old >= 0 ? old : -1, armor: who.armor || 0, helmet: !!who.helmet, hp: who.hp || 0 });
}
// ateş edildi ya da bırakıldı: bu silahın iade hakkı biter
function boughtUsed(list, id) {
  if (list) for (var i = list.length - 1; i >= 0; i--) if (list[i].id === id) list.splice(i, 1);
}
function isArmor(id) { return id === 'vest' || id === 'helm'; }
// iade edilebilecek kayıt; who: { armor, hp }
function boughtLast(list, id, who) {
  for (var i = list.length - 1; i >= 0; i--) {
    var r = list[i];
    if (isArmor(id) && isArmor(r.id)) return r.id === id && who.armor >= 100 && who.hp >= r.hp ? r : null;      // yalnız en son alınan zırh
    if (r.id === id) return r;
  }
  return null;
}
function refundOf(id) {
  var s = shopOf[id];
  if (!s || !moneyOn() || player.hp <= 0 || !bought.length || !roundCanBuy() || !inBuyZone()) return null;
  if (s.kind === 'gun' ? loadout[WEAPON_DEFS[id].def.cls] !== WEAPON_ORDER.indexOf(id) : id === 'kit' ? !player.cutter : s.max && !nades[id]) return null;
  return boughtLast(bought, id, player);
}
// yerine yenisi alınacak silah iade edilebiliyorsa parası da harcanabilir
function refundSwap(id) {
  var cur = loadout[WEAPON_DEFS[id].def.cls];
  return cur >= 0 ? refundOf(WEAPONS[cur].id) : null;
}
// swap: hemen başka bir silah alınıyor, yerdeki eskisine dokunma
function shopBack(id, swap) {
  var r = refundOf(id), s = shopOf[id], i, g, p;
  if (!r) return false;
  bought.splice(bought.indexOf(r), 1);
  cash += r.price;
  cashShow(r.price, 'iade');
  if (mpRole === 'guest') mpSendHost({ t: 'sell', i: id });
  if (s.kind === 'gun') {
    var idx = WEAPON_ORDER.indexOf(id);
    if (idx === curW) { cancelReload(); cancelSniperBolt(); }
    loadout[WEAPONS[idx].cls] = -1; uncocked[idx] = false;
    if (swap) return true;
    if (idx === curW) switchWeapon(bestGun(), false, true);
    for (i = 0; r.old >= 0 && i < guns.length; i++) {          // eski silahın hâlâ ayağının dibindeyse geri alırsın
      g = guns[i]; p = g.mesh.position;
      if (g.w !== r.old || g.by !== myKey() || (p.x - player.x) * (p.x - player.x) + (p.z - player.z) * (p.z - player.z) > GUN_REACH * GUN_REACH) continue;
      g.asked = 0; askGun(g);
      break;
    }
    updateHudAmmo();
  } else if (isArmor(id)) { player.armor = r.armor; player.helmet = r.helmet; updateHudHealth(); }
  else if (id === 'kit') { player.cutter = false; updateHudHealth(); }
  else { nades[id]--; updateHudNades(); updateHudAmmo(); }
  return true;
}

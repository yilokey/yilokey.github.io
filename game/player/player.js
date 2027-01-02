/* BASIC-STRIKE · Oyuncu
   Oyuncunun boyu, hızı, zıplaması, doğuş koruması ve anlık durumu. Hız ayarları burada. */
'use strict';

var PR = 0.42, PH = 1.8, EYE = 1.62;
var GRAV = 20, JUMP = 6.33, RUN = 4.7, WALK = 2.5;
/* Havadaki hareket (movement.js). Yerden kesilince hız kaybolmaz; yere değdiği anda tekerlekle yeniden zıplayan hızını korur.
   Yalnız A ya da D basılıyken fareyi aynı yana çevirmek hız kazandırır (bunnyhop). Hepsi m/s, süreler sn */
var HOP_MAX = 6.6;                 // zıplarken taşınabilen en yüksek hız; büyütürsen bunnyhop hızlanır
var HOP_EARLY = 0.02;              // yere değmeden en çok bu kadar önceki tekerlek adımı tam zamanında sayılır; küçültürsen zorlaşır
var HOP_GRACE = 0.04, HOP_RUB = 8; // tekerlekle zıplayan gecikince hızı ilk HOP_GRACE sn içinde bu oranda azalır (olağanı 16)
var HOP_WAIT = 0.06;               // klavyeyle ya da erken basınca ayak önce bu kadar yerde kalır, hız gider
var AIR_ACCEL = 18, AIR_CAP = 0.56, AIR_SLOW = 2.6;      // yan tuşların havadaki gücü; AIR_SLOW: yavaşken bu hıza kadar yön verilebilir
var SPAWN_PROTECT = 3, RESPAWN_DELAY = 5;

var noclip = false;

var player = {
  x: 0, y: 0, z: 0,
  vx: 0, vy: 0, vz: 0,
  yaw: 0, pitch: 0, grounded: true, crouch: 0,
  hp: 100, armor: 100, helmet: true, protectUntil: 0, team: 'blue',
  lastHit: null, deathHit: null       // son vuruşun yeri ve yönü (game/character/ragdoll.js)
};

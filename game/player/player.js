/* BASIC-STRIKE · Oyuncu
   Oyuncunun boyu, hızı, zıplaması, doğuş koruması ve anlık durumu. Hız ayarları burada. */
'use strict';

var PR = 0.42, PH = 1.8, EYE = 1.62;
var GRAV = 20, JUMP = 6.33, RUN = 4.7, WALK = 2.5;
var SPAWN_PROTECT = 3, RESPAWN_DELAY = 5;

var noclip = false;

var player = {
  x: 0, y: 0, z: 0,
  vx: 0, vy: 0, vz: 0,
  yaw: 0, pitch: 0, grounded: true, crouch: 0,
  hp: 100, armor: 100, helmet: true, protectUntil: 0, team: 'blue',
  lastHit: null, deathHit: null       // son vuruşun yeri ve yönü (game/character/ragdoll.js)
};

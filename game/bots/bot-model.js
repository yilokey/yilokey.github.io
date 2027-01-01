/* BASIC-STRIKE · Botlar: asker kaydı ve can barı
   Bir askeri kurar, takımını değiştirir, siler. Uzak oyuncular da bunu kullanır.
   Gövdenin, ellerin ve duruşun kendisi game/character/ klasöründedir. */
'use strict';

var botFlashMat = new THREE.SpriteMaterial({ map: flashMat.map, transparent: true, opacity: 0.9,
  blending: THREE.AdditiveBlending, depthWrite: false });

function drawBotBar(t) {
  if (!watching && t.team !== player.team) {          // rakip canı görünmez
    if (t.bar && t.bar.sprite) t.bar.sprite.visible = false;
    return;
  }
  var x = t.bar.ctx, c = t.bar.canvas;
  var nowS = performance.now() / 1000;
  var prot = t.state === 'alive' && t.protectUntil > nowS ? 1 : 0;
  if (t.bar.lastHp === t.hp && t.bar.lastArmor === t.armor && t.bar.lastProt === prot) return;
  t.bar.lastHp = t.hp; t.bar.lastArmor = t.armor; t.bar.lastProt = prot;
  x.clearRect(0, 0, c.width, c.height);
  // takım şeridi
  x.fillStyle = t.team === 'blue' ? '#4a9eff' : '#ff5a4a';
  x.fillRect(0, 6, 4, 28);
  // can barı
  x.fillStyle = 'rgba(8,10,12,0.78)'; x.fillRect(5, 6, 119, 12);
  var hpW = Math.max(0, Math.min(1, t.hp / t.maxHp)) * 115;
  x.fillStyle = t.hp > 60 ? '#54c24a' : t.hp > 25 ? '#d8a434' : '#cf4436';
  x.fillRect(7, 8, hpW, 8);
  // armor barı
  x.fillStyle = 'rgba(8,10,12,0.78)'; x.fillRect(5, 22, 119, 12);
  var arW = Math.max(0, Math.min(1, t.armor / t.maxArmor)) * 115;
  x.fillStyle = '#5b9fd4';
  x.fillRect(7, 24, arW, 8);
  x.strokeStyle = prot ? '#7fe0ff' : 'rgba(255,255,255,0.25)';
  x.lineWidth = prot ? 1.8 : 1;
  x.strokeRect(5.5, 6.5, 118, 11);
  x.strokeRect(5.5, 22.5, 118, 11);
  t.bar.tex.needsUpdate = true;
}

// kurulmuş bir askerin takımını değiştirir: üniforma, yelek, kask, eller ve can barı şeridi
function setAvatarTeam(t, team) {
  team = team === 'red' ? 'red' : 'blue';
  if (t.team === team) return;
  t.team = team;
  dressSoldier(t);                // o takım için seçtiği ajan (game/character/agent-looks.js)
  if (t.bar) t.bar.lastHp = -1;   // can barı yeni takım rengiyle yeniden çizilsin
}
// askeri sahneden kaldırır; bütün askerlerin ortak kullandığı şekil ve malzemeler silinmez
function disposeSoldier(t) {
  scene.remove(t.group);
  if (t.flash) scene.remove(t.flash);
  if (t.body) t.body.skeleton.dispose();
  if (t.bar) { t.bar.tex.dispose(); t.bar.sprite.material.dispose(); }
}

function makeNPC(path, speed, team) {
  var p0 = path[0];
  var t = { id: 'b' + (botIdSeq++), hp: 100, maxHp: 100, armor: 100, maxArmor: 100, dead: false, state: 'alive', fallT: 0, downUntil: 0,
    group: new THREE.Group(), speed: speed, dwell: Math.random() * 0.8, dwellTime: 0.6,
    home: { x: p0[0], z: p0[1] }, team: team || 'blue', look: team || 'blue', agent: 0, name: BOT_NAMES[botNameSeq++ % BOT_NAMES.length],
    kills: 0, deaths: 0,
    target: null, nextThink: 0, burstLeft: 0, nextShot: 0, walkPhase: 0,
    protectUntil: 0, recoil: 0, flashT: 0, stuckT: 0, aimPitch: 0, seed: Math.random() * 10,
    crouchAmt: 0, clip: 0, rl: null, rlDone: false, boltQ: -1, magMesh: null, switchT: 1, meleeT: 0, meleeHeavy: false, throwT: 0,
    notice: {}, mine: {}, ears: {}, heardT: -99, hurtT: -99, heardX: 0, heardZ: 0, heardV: 0, hearAt: 0, heardKind: '',       // game/bots/senses.js
    lastSeenX: 0, lastSeenZ: 0, lastSeenT: 0, retreatT: 0, stunT: 0, scanA: 0, moveSpread: 0, strafeT: 0,
    roam: null, nav: null, velX: 0, velZ: 0, lookX: 0, lookZ: 0, rag: null, deathHit: null };
  var g = t.group;
  buildSoldierBody(t, t.look);
  // eller iskelete, silah gövdeye bağlıdır; ellerin silaha oturmasını duruş hesabı sağlar
  t.handL = new THREE.Mesh(); t.handR = new THREE.Mesh();
  t.handL.userData.noHit = t.handR.userData.noHit = true;
  t.handL.castShadow = t.handR.castShadow = true;
  t.bones[BN.handL].add(t.handL); t.bones[BN.handR].add(t.handR);
  t.gunG = new THREE.Group(); t.gunModels = {};
  g.add(t.gunG);
  setAvatarWeapon(t, mapRestricted() ? 'sniper' : 'rifle', false);
  t.clip = botMagSize(t);
  // can + armor barı (üstte billboard sprite)
  var bc = document.createElement('canvas'); bc.width = 128; bc.height = 40;
  t.bar = { canvas: bc, ctx: bc.getContext('2d'), tex: new THREE.CanvasTexture(bc), lastHp: -1, lastArmor: -1, lastProt: -1 };
  var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t.bar.tex, transparent: true, depthWrite: false }));
  sp.scale.set(1.15, 0.36, 1);
  sp.position.set(0, 2.16, 0);
  g.add(sp);
  t.bar.sprite = sp;
  drawBotBar(t);
  // bot namlu ateşi
  t.flash = new THREE.Sprite(botFlashMat);
  t.flash.scale.set(0.42, 0.42, 1);
  t.flash.visible = false;
  scene.add(t.flash);
  g.position.set(p0[0], 0, p0[1]);
  g.rotation.order = 'YXZ';
  if (path.length > 1) g.rotation.y = Math.atan2(-(path[1][0] - p0[0]), -(path[1][1] - p0[1]));
  scene.add(g);
  poseSoldier(t, 1, _poseP, 0);
  targets.push(t);
  return t;
}

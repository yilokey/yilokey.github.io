/* BASIC-STRIKE · Envanter
   İki takımın ajanı ve bıçak seçimi. Ajanlar: game/character/agent-looks.js, bıçaklar:
   game/weapons/knife-looks.js, görünüşü: css/inventory.css */
'use strict';

var knifeListEl = document.getElementById('knifeList');
var agentListEls = { blue: document.getElementById('agentsBlue'), red: document.getElementById('agentsRed') };
// menüdeki asker ne göstersin (menu-scene.js): son tıklanan takımın ajanı, bıçağa tıklanınca yakından bıçak
var invShow = { team: '', knife: false };

function agentCard(team, n) {
  var id = AGENT_IDS[team][n - 1], b = document.createElement('button');
  b.type = 'button'; b.className = 'acard ' + team;
  b.innerHTML = '<span class="aimg"><img alt="" loading="lazy"></span><b></b><small></small><i></i>';
  b.querySelector('img').src = 'previews/agents/' + (id || team) + '.webp?v=20270104y';
  b.querySelector('b').textContent = id ? AGENTS[id].name : txt('KLASİK');
  b.querySelector('small').textContent = id ? AGENTS[id].role : txt('Klasik asker');
  b.querySelector('i').textContent = txt('Seçili');
  b.addEventListener('click', function () {
    setAgent(team, n); saveAgents();
    invShow.team = team; invShow.knife = false;
    syncInventory();
  });
  return b;
}
function syncInventory() {
  ['blue', 'red'].forEach(function (team) {
    var el = agentListEls[team], n;
    if (!el.children.length) for (n = 0; n <= AGENT_IDS[team].length; n++) el.appendChild(agentCard(team, n));
    for (n = 0; n < el.children.length; n++) {
      el.children[n].classList.toggle('sel', n === agentPick[team]);
      el.children[n].setAttribute('aria-pressed', n === agentPick[team]);
    }
  });
  if (!knifeListEl.children.length) KNIFE_LOOKS.forEach(function (K, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'kcard';
    b.innerHTML = '<span class="kimg"><img alt=""></span><span class="kfoot"><b></b><i></i></span>';
    b.querySelector('img').src = K.img;
    b.querySelector('b').textContent = K.name;
    b.addEventListener('click', function () { setKnifeLook(i); saveKnifeLook(); persistSettings(); invShow.knife = true; syncInventory(); });
    knifeListEl.appendChild(b);
  });
  for (var i = 0; i < KNIFE_LOOKS.length; i++) {
    var c = knifeListEl.children[i], on = i === knifeLook;
    c.classList.toggle('sel', on);
    c.setAttribute('aria-pressed', on);
    c.querySelector('i').textContent = on ? txt('Seçili') : txt('Seç');
  }
}

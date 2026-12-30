/* BASIC-STRIKE · Envanter
   Maçta taşınacak bıçağın seçimi. Bıçaklar: game/weapons/knife-looks.js, görünüşü: css/inventory.css */
'use strict';

var knifeListEl = document.getElementById('knifeList');

function syncInventory() {
  if (!knifeListEl.children.length) KNIFE_LOOKS.forEach(function (K, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'kcard';
    b.innerHTML = '<span class="kimg"><img alt=""></span><span class="kfoot"><b></b><i></i></span>';
    b.querySelector('img').src = K.img;
    b.querySelector('b').textContent = K.name;
    b.addEventListener('click', function () { setKnifeLook(i); saveKnifeLook(); persistSettings(); syncInventory(); });
    knifeListEl.appendChild(b);
  });
  for (var i = 0; i < KNIFE_LOOKS.length; i++) {
    var c = knifeListEl.children[i], on = i === knifeLook;
    c.classList.toggle('sel', on);
    c.setAttribute('aria-pressed', on);
    c.querySelector('i').textContent = on ? txt('Seçili') : txt('Seç');
  }
}

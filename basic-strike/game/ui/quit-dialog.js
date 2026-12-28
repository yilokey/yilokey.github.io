/* BASIC-STRIKE · Oyundan çık penceresi
   Oyundan çık: Electron'da pencereyi kapatır. Ana süreçte isteğe bağlı 'app:quit' IPC dinleyicisi varsa onu da kullanır. */
(function(){
  var ask=document.getElementById('quitAsk'),sub=document.getElementById('quitSub'),
      yes=document.getElementById('quitYes'),no=document.getElementById('quitNo'),
      ov=document.getElementById('overlay'),prev=null;
  function open(){
    prev=document.activeElement;
    sub.textContent=(ov&&ov.classList.contains('mode-pause'))?txt('Devam eden maç sonlanır ve uygulama kapanır.'):txt('Uygulama kapanacak.');
    ask.classList.add('on');no.focus();
  }
  function close(){ask.classList.remove('on');window.leaveForGood=false;try{prev&&prev.focus()}catch(e){}}
  function quit(){
    window.leaveForGood=true;   // bilerek çıkış: çok oyunculuda oda saklanmaz (game/multiplayer/comeback.js)
    sub.textContent=txt('Kapatılıyor…');
    try{if(window.electronAPI&&window.electronAPI.quit){window.electronAPI.quit();return}}catch(e){}
    try{if(typeof require==='function')require('electron').ipcRenderer.send('app:quit')}catch(e){}
    try{window.close()}catch(e){}
    setTimeout(function(){sub.textContent=txt('Pencere kapanmadı. Tarayıcıda açtıysan sekmeyi elle kapat.')},700);
  }
  document.addEventListener('click',function(e){
    var t=e.target.closest&&e.target.closest('[data-quit]');
    if(t){e.preventDefault();open()}
  });
  yes.addEventListener('click',quit);no.addEventListener('click',close);
  ask.addEventListener('click',function(e){if(e.target===ask)close()});
  window.addEventListener('keydown',function(e){
    if(!ask.classList.contains('on'))return;
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close()}
    else if(e.key==='Tab'){e.preventDefault();(document.activeElement===no?yes:no).focus()}
  },true);
})();

/* BASIC-STRIKE · Çok oyunculu: düğmeler
   Çok oyunculu sekmesindeki düğmelerin bağlantıları. */
'use strict';

(function () {
  var hb = document.getElementById('mpHost');
  var ab = document.getElementById('mpAccept');
  var jb = document.getElementById('mpJoin');
  var lb = document.getElementById('mpLeave');
  var lb2 = document.getElementById('mpLeave2');
  var ob = document.getElementById('mpOpenRoom');
  var rb = document.getElementById('mpJoinRoom');
  if (hb) hb.addEventListener('click', mpCreateHost);
  if (ab) ab.addEventListener('click', mpAcceptAnswer);
  if (jb) jb.addEventListener('click', mpJoinFromCode);
  if (lb) lb.addEventListener('click', mpLeave);
  if (lb2) lb2.addEventListener('click', mpLeave);
  if (ob) ob.addEventListener('click', mpOpenRoom);
  if (rb) rb.addEventListener('click', mpJoinRoom);
  if (mpRoomCodeEl) mpRoomCodeEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); mpJoinRoom(); }
  });
  document.getElementById('mpBusyCancel').addEventListener('click', mpLeave);
  mpCopyCodeEl.addEventListener('click', mpCopyCode);
  var links = document.querySelectorAll('#mpPane [data-goto]');
  for (var li = 0; li < links.length; li++) {
    links[li].addEventListener('click', function () { setMenuTab(this.getAttribute('data-goto')); });
  }
  if (mpRosterEl) mpRosterEl.addEventListener('click', function (e) {
    var el = e.target;
    while (el && el !== mpRosterEl && !(el.getAttribute && el.getAttribute('data-act'))) el = el.parentNode;
    if (!el || el === mpRosterEl) return;
    var act = el.getAttribute('data-act');
    var cid = el.getAttribute('data-cid');
    if (act === 'team') {
      var team = el.getAttribute('data-team') === 'red' ? 'red' : 'blue';
      if (mpRole === 'host') {
        var rec = mpGuests[cid];
        if (rec) mpHostAssignTeam(rec, team);
      } else if (mpRole === 'guest' && cid === mpSelfId) {
        mpGuestChooseTeam(team);
        mpSetStatus('Takım değişikliği ana makineye gönderildi…');
      }
      return;
    }
    if (mpRole !== 'host') return;
    if (act && cid) mpHostKick(cid, act === 'ban');
  });
  if (mpBalanceEl) mpBalanceEl.addEventListener('change', function () {
    if (mpRole !== 'host') { mpBalanceEl.checked = mpBalance; return; }
    mpBalance = !!mpBalanceEl.checked;
    mpBroadcastCfg();
    mpBroadcastRoster();
    mpSetStatus(mpBalance ? 'Takım dengeleme açık: yeni katılanlar insan sayısına göre dağıtılır.' : 'Takım dengeleme kapalı: oyuncular seçtiği takıma girer.');
  });
  if (mpTeamPickEl) {
    var tbtns = mpTeamPickEl.querySelectorAll('.mtp-team');
    for (var ti = 0; ti < tbtns.length; ti++) {
      (function (btn) {
        btn.addEventListener('click', function () { mpGuestChooseTeam(btn.getAttribute('data-team')); });
      })(tbtns[ti]);
    }
  }
})();

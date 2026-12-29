/* BASIC-STRIKE · Nişan çizgisi
   Nişan çizgisi ve ayar ekranındaki önizleme. */
'use strict';

var lastGap = -1;

function updateCrosshair(spreadPx) {
  var cfg = (typeof chCfg !== 'undefined' && chCfg) ? chCfg : { size: 7, thickness: 2, gap: 4, dynamic: 1 };
  var gap = cfg.gap + (cfg.dynamic ? (spreadPx || 0) : 0);
  if (gap < 0) gap = 0;
  if (gap > 46) gap = 46;
  if (Math.abs(gap - lastGap) < 0.3) return;
  lastGap = gap;
  if (!chEls.up || !chEls.down || !chEls.left || !chEls.right) return;
  chEls.up.style.top = (-gap - cfg.size) + 'px';
  chEls.down.style.top = gap + 'px';
  chEls.left.style.left = (-gap - cfg.size) + 'px';
  chEls.right.style.left = gap + 'px';
}

function syncCrosshairUI() {
  if (chColorEl) chColorEl.value = chCfg.color;
  if (chSizeEl) chSizeEl.value = chCfg.size;
  if (chThickEl) chThickEl.value = chCfg.thickness;
  if (chGapEl) chGapEl.value = chCfg.gap;
  if (chSizeValEl) chSizeValEl.textContent = chCfg.size;
  if (chThickValEl) chThickValEl.textContent = chCfg.thickness;
  if (chGapValEl) chGapValEl.textContent = chCfg.gap;
  if (chDotCfgEl) chDotCfgEl.checked = !!chCfg.dot;
  if (chDynEl) chDynEl.checked = !!chCfg.dynamic;
}

function applyCrosshair() {
  if (!chEls || !chEls.up) return;
  var c = chCfg.color, t = chCfg.thickness, sz = chCfg.size;
  chEls.up.style.width = t + 'px'; chEls.up.style.height = sz + 'px';
  chEls.down.style.width = t + 'px'; chEls.down.style.height = sz + 'px';
  chEls.left.style.width = sz + 'px'; chEls.left.style.height = t + 'px';
  chEls.right.style.width = sz + 'px'; chEls.right.style.height = t + 'px';
  var all = [chEls.up, chEls.down, chEls.left, chEls.right];
  for (var i = 0; i < all.length; i++) {
    all[i].style.background = c;
    all[i].style.boxShadow = '0 0 0 1px rgba(0,0,0,0.6)';
  }
  if (chDotEl) {
    chDotEl.style.display = chCfg.dot ? 'block' : 'none';
    chDotEl.style.background = c;
    chDotEl.style.boxShadow = '0 0 0 1px rgba(0,0,0,0.6)';
    var ds = Math.max(2, t) + 'px';
    chDotEl.style.width = ds; chDotEl.style.height = ds;
  }
  // menüdeki canlı nişan önizlemesi
  if (chPrev.up) {
    var gap = Math.max(0, chCfg.gap);
    var psz = Math.min(14, sz), pt = Math.min(5, t);
    var setLine = function (el, w2, h2, left2, top2) {
      el.style.width = w2 + 'px'; el.style.height = h2 + 'px';
      el.style.left = left2; el.style.top = top2;
      el.style.transform = 'translate(-50%,-50%)';
      el.style.background = c;
      el.style.boxShadow = '0 0 0 1px rgba(0,0,0,.7)';
      el.style.display = 'block';
    };
    setLine(chPrev.up, pt, psz, '50%', 'calc(50% - ' + (gap + psz / 2) + 'px)');
    setLine(chPrev.down, pt, psz, '50%', 'calc(50% + ' + (gap + psz / 2) + 'px)');
    setLine(chPrev.left, psz, pt, 'calc(50% - ' + (gap + psz / 2) + 'px)', '50%');
    setLine(chPrev.right, psz, pt, 'calc(50% + ' + (gap + psz / 2) + 'px)', '50%');
    if (chPrev.dot) {
      chPrev.dot.style.display = chCfg.dot ? 'block' : 'none';
      chPrev.dot.style.width = Math.max(2, pt) + 'px';
      chPrev.dot.style.height = Math.max(2, pt) + 'px';
      chPrev.dot.style.background = c;
      chPrev.dot.style.boxShadow = '0 0 0 1px rgba(0,0,0,.7)';
    }
  }
  lastGap = -1;
  updateCrosshair(0);
}

function onChInput() {
  if (chColorEl) chCfg.color = chColorEl.value || '#4dff88';
  if (chSizeEl) chCfg.size = Math.max(2, Math.min(14, parseInt(chSizeEl.value, 10) || 7));
  if (chThickEl) chCfg.thickness = Math.max(1, Math.min(5, parseInt(chThickEl.value, 10) || 2));
  if (chGapEl) chCfg.gap = Math.max(0, Math.min(12, parseInt(chGapEl.value, 10) || 4));
  if (chDotCfgEl) chCfg.dot = chDotCfgEl.checked ? 1 : 0;
  if (chDynEl) chCfg.dynamic = chDynEl.checked ? 1 : 0;
  applyCrosshair();
  syncCrosshairUI();
  persistSettings();
}

if (chColorEl) chColorEl.addEventListener('input', onChInput);
if (chSizeEl) chSizeEl.addEventListener('input', onChInput);
if (chThickEl) chThickEl.addEventListener('input', onChInput);
if (chGapEl) chGapEl.addEventListener('input', onChInput);
if (chDotCfgEl) chDotCfgEl.addEventListener('change', onChInput);
if (chDynEl) chDynEl.addEventListener('change', onChInput);

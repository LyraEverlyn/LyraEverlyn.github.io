/* Image protection for Lyra Everlyn's own pictures (avatar, hero artwork).
 * - Protected images are stored AES-GCM encrypted (assets/img/protected/*.bin)
 *   and are only decrypted in memory and drawn on a <canvas>, so there is no
 *   image URL to open or "Save image as…".
 * - Right-click, drag, long-press and save/print shortcuts are blocked on
 *   protected areas and a warning is shown.
 * - Protected images are blurred while the page is hidden or loses focus.
 * Honest limits: the key has to reach the browser, and no web page can block
 * screenshots or screen recording. These are deterrents, not DRM.
 * © Lyra Everlyn. All rights reserved.
 */
(function(){
  'use strict';
  var IMG_KEY = 'yMJEFeQ49yCKQHI9JOlNnfmzCooddM+robz95g1wfSI=';
  var WATERMARK = '© Lyra Everlyn';
  var b = document.body, vi = document.documentElement.lang === 'vi';
  var MSG = vi
    ? 'Hình ảnh của Lyra Everlyn được bảo vệ bản quyền. Vui lòng không sao chép.'
    : 'Images of Lyra Everlyn are copyrighted. Please do not copy them.';

  /* ---- toast ---- */
  var toast, toastTimer;
  function warn(){
    if(!toast){
      toast = document.createElement('div');
      toast.className = 'p-toast'; toast.setAttribute('role','status');
      b.appendChild(toast);
    }
    toast.textContent = MSG;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ toast.classList.remove('show'); }, 3200);
    try { document.dispatchEvent(new CustomEvent('lyra:copy-attempt')); } catch(e){}
  }

  /* ---- decrypt + draw ---- */
  function b64(s){ var r = atob(s), u = new Uint8Array(r.length); for(var i=0;i<r.length;i++) u[i]=r.charCodeAt(i); return u; }
  var keyP = (window.crypto && crypto.subtle)
    ? crypto.subtle.importKey('raw', b64(IMG_KEY), 'AES-GCM', false, ['decrypt'])
    : Promise.reject(new Error('WebCrypto unavailable'));

  function drawWatermark(ctx, w, h, scale){
    var fs = Math.max(9, Math.round(Math.min(w, h) / 14));
    ctx.save();
    ctx.font = '700 ' + fs + 'px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
    ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 3 * scale;
    ctx.fillStyle = 'rgba(255,255,255,.72)';
    ctx.fillText(WATERMARK, w - fs * .6, h - fs * .4);
    if (w > 400) { /* faint diagonal mark across larger images */
      ctx.translate(w / 2, h / 2); ctx.rotate(-Math.PI / 9);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '800 ' + (fs * 2.2) + 'px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,255,255,.16)';
      ctx.fillText(WATERMARK, 0, 0);
    }
    ctx.restore();
  }

  function render(cv){
    var src = cv.getAttribute('data-src');
    Promise.all([keyP, fetch(src).then(function(r){ if(!r.ok) throw new Error(r.status); return r.arrayBuffer(); })])
      .then(function(res){
        var buf = new Uint8Array(res[1]);
        return crypto.subtle.decrypt({name:'AES-GCM', iv: buf.slice(0,12)}, res[0], buf.slice(12));
      })
      .then(function(plain){ return createImageBitmap(new Blob([plain], {type:'image/webp'})); })
      .then(function(img){
        var w = +cv.getAttribute('width'), h = +cv.getAttribute('height');
        var s = Math.min(2, window.devicePixelRatio || 1);
        cv.width = Math.round(w * s); cv.height = Math.round(h * s);
        var ctx = cv.getContext('2d');
        /* cover-fit */
        var r = Math.max(cv.width / img.width, cv.height / img.height);
        var dw = img.width * r, dh = img.height * r;
        ctx.drawImage(img, (cv.width - dw) / 2, (cv.height - dh) / 2, dw, dh);
        if (img.close) img.close();
        drawWatermark(ctx, cv.width, cv.height, s);
        cv.classList.add('ready');
      })
      .catch(function(){ cv.classList.add('failed'); });
  }
  Array.prototype.forEach.call(document.querySelectorAll('canvas[data-protected]'), render);

  /* ---- block copy gestures on protected areas ---- */
  function inProtected(t){ return t && t.closest && t.closest('.protect, img, canvas'); }
  document.addEventListener('contextmenu', function(e){ if(inProtected(e.target)){ e.preventDefault(); warn(); } });
  document.addEventListener('dragstart', function(e){ if(inProtected(e.target)){ e.preventDefault(); warn(); } });
  /* long-press on touch screens */
  var lp;
  document.addEventListener('touchstart', function(e){
    if(!inProtected(e.target)) return;
    lp = setTimeout(warn, 550);
  }, {passive:true});
  ['touchend','touchmove','touchcancel'].forEach(function(n){ document.addEventListener(n, function(){ clearTimeout(lp); }, {passive:true}); });

  /* save / print / screenshot keys */
  document.addEventListener('keydown', function(e){
    var k = (e.key || '').toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (mod && (k === 's' || k === 'p')) { e.preventDefault(); warn(); }
    else if (mod && e.shiftKey && (k === '3' || k === '4' || k === '5' || k === 's')) { shield(true); warn(); }
  });
  document.addEventListener('keyup', function(e){
    if (e.key === 'PrintScreen') {
      shield(true); warn();
      try { navigator.clipboard && navigator.clipboard.writeText(MSG); } catch(err){}
      setTimeout(function(){ if(document.hasFocus()) shield(false); }, 1500);
    }
  });

  /* ---- blur protected images when the page is not in focus ---- */
  function shield(on){ b.classList.toggle('shield', on); }
  window.addEventListener('blur', function(){ shield(true); });
  window.addEventListener('focus', function(){ shield(false); });
  document.addEventListener('visibilitychange', function(){ shield(document.hidden); });
  window.addEventListener('beforeprint', function(){ shield(true); });
  window.addEventListener('afterprint', function(){ shield(false); });
})();

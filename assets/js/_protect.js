/**
 * <summary>
 * [Protect] Bảo vệ ảnh của Lyra Everlyn (avatar, ảnh bìa), dùng kèm index.html.
 * - Ảnh lưu dạng mã hóa AES-GCM (assets/img/protected/*.bin), chỉ giải mã trong
 *   bộ nhớ và vẽ lên canvas kèm watermark, nên không có link ảnh để tải.
 * - Chặn chuột phải, kéo, giữ lâu, phím lưu/in trên vùng ảnh và hiện cảnh báo.
 * - Làm mờ ảnh khi trang bị ẩn hoặc mất focus.
 * - Khóa giải mã không nằm trong mã nguồn: lấy từ Cloudflare Worker (chỉ trả
 *   khóa cho trang lyraeverlyn.github.io), giữ trong bộ nhớ, không lưu cache.
 * Giới hạn: khóa vẫn phải gửi xuống trình duyệt; không trang web nào chặn được
 * chụp hay quay màn hình. Đây là lớp răn đe, không phải DRM.
 * © Lyra Everlyn. Code theo giấy phép MIT; ảnh bảo lưu mọi quyền.
 * </summary>
 */
(function(){
  'use strict';
  //#region [Config]
  /** <summary>Cloudflare Worker trả khóa AES-256 (JSON {k: base64}) cho đúng Origin của trang.</summary> */
  var KEY_URL = 'https://image.lyraeverlyn.workers.dev';
  var WATERMARK = '© Lyra Everlyn';
  var b = document.body, vi = document.documentElement.lang === 'vi';
  var MSG = vi
    ? 'Hình ảnh của Lyra Everlyn được bảo vệ bản quyền. Vui lòng không sao chép.'
    : 'Images of Lyra Everlyn are copyrighted. Please do not copy them.';

  //#endregion

  //#region [Toast]
  var toast, toastTimer;
  /** <summary>Hiện thông báo bản quyền và phát sự kiện "lyra:copy-attempt".</summary> */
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

  //#endregion

  //#region [Decrypt]
  /** <summary>Chuyển chuỗi base64 thành mảng byte.</summary> */
  function b64(s){ var r = atob(s), u = new Uint8Array(r.length); for(var i=0;i<r.length;i++) u[i]=r.charCodeAt(i); return u; }
  /**
   * <summary>Lấy khóa từ Worker (POST, không cache) rồi nhập vào WebCrypto, không cho xuất ra.</summary>
   * <returns>Promise CryptoKey dùng chung cho mọi ảnh trên trang.</returns>
   */
  function loadKey(){
    if (!(window.crypto && crypto.subtle)) return Promise.reject(new Error('WebCrypto unavailable'));
    return fetch(KEY_URL, { method: 'POST', cache: 'no-store', credentials: 'omit' })
      .then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); })
      .then(function(j){ return crypto.subtle.importKey('raw', b64(j.k), 'AES-GCM', false, ['decrypt']); });
  }
  var hasProtected = !!document.querySelector('canvas[data-protected]');
  var keyP = hasProtected ? loadKey() : null;

  /**
   * <summary>Vẽ watermark "© Lyra Everlyn" ở góc và chéo giữa ảnh lớn.</summary>
   * <param name="ctx">Context 2D của canvas.</param>
   * <param name="w">Chiều rộng canvas (px).</param>
   * <param name="h">Chiều cao canvas (px).</param>
   * <param name="scale">Tỉ lệ điểm ảnh của màn hình.</param>
   */
  function drawWatermark(ctx, w, h, scale){
    var fs = Math.max(9, Math.round(Math.min(w, h) / 14));
    ctx.save();
    ctx.font = '700 ' + fs + 'px "Lora", Georgia, serif';
    ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
    ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 3 * scale;
    ctx.fillStyle = 'rgba(255,255,255,.72)';
    ctx.fillText(WATERMARK, w - fs * .6, h - fs * .4);
    if (w > 400) { /* faint diagonal mark across larger images */
      ctx.translate(w / 2, h / 2); ctx.rotate(-Math.PI / 9);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '800 ' + (fs * 2.2) + 'px "Lora", Georgia, serif';
      ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,255,255,.16)';
      ctx.fillText(WATERMARK, 0, 0);
    }
    ctx.restore();
  }

  /**
   * <summary>Tải file .bin, giải mã, vẽ ảnh kiểu cover lên canvas rồi thêm watermark.</summary>
   * <param name="cv">Canvas có data-protected và data-src.</param>
   */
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

  //#endregion

  //#region [Guard]
  /** <summary>Kiểm tra phần tử có nằm trong vùng ảnh được bảo vệ không.</summary> */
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

  //#endregion

  //#region [Shield]
  /** <summary>Làm mờ (true) hoặc hiện lại (false) các ảnh được bảo vệ.</summary> */
  function shield(on){ b.classList.toggle('shield', on); }
  window.addEventListener('blur', function(){ shield(true); });
  window.addEventListener('focus', function(){ shield(false); });
  document.addEventListener('visibilitychange', function(){ shield(document.hidden); });
  window.addEventListener('beforeprint', function(){ shield(true); });
  window.addEventListener('afterprint', function(){ shield(false); });
  //#endregion
})();

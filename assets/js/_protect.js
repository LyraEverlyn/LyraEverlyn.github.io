/**
 * <summary>
 * [Protect] Bảo vệ ảnh của Lyra Everlyn (avatar, ảnh bìa), dùng kèm index.html.
 * - Ảnh lưu dạng mã hóa AES-GCM (assets/img/protected/*.bin), chỉ giải mã trong
 *   bộ nhớ và vẽ lên canvas kèm watermark, nên không có link ảnh để tải.
 * - Chặn chuột phải, kéo, giữ lâu, phím lưu/in trên vùng ảnh và hiện cảnh báo.
 * - Làm mờ ảnh khi trang bị ẩn hoặc mất focus.
 * - Khóa giải mã không nằm trong mã nguồn: lấy từ Cloudflare Worker qua 2 bước
 *   (kiểu AntiForgeryToken, không cookie): xin token ký HMAC sống ~60 giây, rồi đổi
 *   token + trang + tên ảnh lấy khóa. Mỗi token chỉ dùng được 1 lần.
 * - Tự hủy khi _devtools-guard.js báo DevTools mở: hủy request, xóa canvas, bỏ khóa.
 *   Nếu DevTools mở từ trước thì không xin token, không lấy khóa, không giải mã.
 * Giới hạn: khóa vẫn phải gửi xuống trình duyệt; không trang web nào chặn được
 * chụp hay quay màn hình. Đây là lớp răn đe, không phải DRM.
 * © Lyra Everlyn. Code theo giấy phép MIT; ảnh bảo lưu mọi quyền.
 * </summary>
 */
(function(){
  'use strict';
  //#region [Config]
  /** <summary>Cloudflare Worker: POST /token cấp token, POST /key đổi token lấy khóa AES-256 (JSON {k: base64}).</summary> */
  var API = 'https://image.lyraeverlyn.workers.dev';
  var WATERMARK = '© Lyra Everlyn';
  var b = document.body, root = document.documentElement, vi = root.lang === 'vi';
  var MSG = vi
    ? 'Hình ảnh của Lyra Everlyn được bảo vệ bản quyền. Vui lòng không sao chép.'
    : 'Images of Lyra Everlyn are copyrighted. Please do not copy them.';
  var MSG_DEVTOOLS = vi
    ? 'Ảnh đã bị tắt vì phát hiện công cụ nhà phát triển. Đóng nó và tải lại trang để xem ảnh.'
    : 'Images were turned off because developer tools were detected. Close them and reload to see the images.';
  var canvases = Array.prototype.slice.call(document.querySelectorAll('canvas[data-protected]'));
  /** <summary>Hủy mọi request đang chạy khi tự hủy.</summary> */
  var abort = window.AbortController ? new AbortController() : null;
  var destroyed = false;

  //#endregion

  //#region [Toast]
  var toast, toastTimer;
  /**
   * <summary>Hiện thông báo bản quyền và phát sự kiện "lyra:copy-attempt".</summary>
   * <param name="text">Nội dung thông báo; bỏ trống thì dùng thông báo bản quyền.</param>
   */
  function warn(text){
    if(!toast){
      toast = document.createElement('div');
      toast.className = 'p-toast'; toast.setAttribute('role','status');
      b.appendChild(toast);
    }
    toast.textContent = typeof text === 'string' ? text : MSG;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ toast.classList.remove('show'); }, text ? 6000 : 3200);
    try { document.dispatchEvent(new CustomEvent('lyra:copy-attempt')); } catch(e){}
  }

  //#endregion

  //#region [Key]
  /** <summary>Chuyển chuỗi base64 thành mảng byte.</summary> */
  function b64(s){ var r = atob(s), u = new Uint8Array(r.length); for(var i=0;i<r.length;i++) u[i]=r.charCodeAt(i); return u; }
  /** <summary>Đã phát hiện DevTools (ngay lúc nạp hoặc sau đó) thì dừng mọi bước.</summary> */
  function blocked(){ return destroyed || root.hasAttribute('data-devtools'); }
  /**
   * <summary>Gửi JSON tới Worker. Dùng Content-Type text/plain để là "simple request",
   * không phát sinh request OPTIONS; không cookie, không cache.</summary>
   * <param name="path">/token hoặc /key.</param>
   * <param name="body">Dữ liệu gửi đi.</param>
   * <returns>Promise JSON trả về; lỗi nếu bị chặn hoặc Worker từ chối.</returns>
   */
  function post(path, body){
    if (blocked()) return Promise.reject(new Error('blocked'));
    return fetch(API + path, {
      method: 'POST', cache: 'no-store', credentials: 'omit', referrerPolicy: 'strict-origin',
      headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body),
      signal: abort ? abort.signal : undefined
    }).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); });
  }
  /**
   * <summary>Bước 1 xin token cho trang này; bước 2 đổi token + trang + tên ảnh lấy khóa,
   * nhập vào WebCrypto (không cho xuất ra). Mỗi lần tải trang chỉ xin 1 token.</summary>
   * <returns>Promise CryptoKey dùng chung cho mọi ảnh trên trang.</returns>
   */
  function loadKey(){
    if (!(window.crypto && crypto.subtle)) return Promise.reject(new Error('WebCrypto unavailable'));
    var page = location.pathname.indexOf('/vi/') === 0 ? '/vi/' : '/';
    var imgs = canvases.map(function(cv){ return (cv.getAttribute('data-src') || '').split('/').pop().replace(/\.bin$/, ''); });
    return post('/token', { p: page })
      .then(function(j){ return post('/key', { t: j.t, p: page, i: imgs }); })
      .then(function(j){
        var raw = b64(j.k); j.k = '';
        if (blocked()) { raw.fill(0); throw new Error('blocked'); }
        return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt'])
          .then(function(key){ raw.fill(0); return key; });
      });
  }
  var keyP = canvases.length && !blocked() ? loadKey() : null;
  if (keyP) keyP.catch(function(){});
  var pending = canvases.length;
  /** <summary>Vẽ xong (hoặc lỗi) hết ảnh thì bỏ khóa khỏi bộ nhớ, không cần nữa.</summary> */
  function done(){ if (--pending <= 0) keyP = null; }

  //#endregion

  //#region [Decrypt]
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
    if (!keyP || !src) { done(); return; }
    var opt = abort ? { signal: abort.signal } : {};
    Promise.all([keyP, fetch(src, opt).then(function(r){ if(!r.ok) throw new Error(r.status); return r.arrayBuffer(); })])
      .then(function(res){
        if (blocked()) throw new Error('blocked');
        var buf = new Uint8Array(res[1]);
        return crypto.subtle.decrypt({name:'AES-GCM', iv: buf.slice(0,12)}, res[0], buf.slice(12));
      })
      .then(function(plain){
        var blob = new Blob([plain], {type:'image/webp'});
        new Uint8Array(plain).fill(0); /* xóa dữ liệu đã giải mã khỏi bộ nhớ */
        if (blocked()) throw new Error('blocked');
        return createImageBitmap(blob);
      })
      .then(function(img){
        if (blocked()) { if (img.close) img.close(); throw new Error('blocked'); }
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
      .catch(function(){ cv.classList.add('failed'); })
      .then(done);
  }
  canvases.forEach(render);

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

  //#region [SelfDestruct]
  /**
   * <summary>Tự hủy khi phát hiện DevTools: hủy request đang chạy, bỏ khóa, xóa sạch điểm ảnh
   * trên mọi canvas và không vẽ lại cho đến khi tải lại trang.</summary>
   */
  function selfDestruct(){
    if (destroyed) return;
    destroyed = true;
    if (abort) abort.abort();
    keyP = null;
    canvases.forEach(function(cv){
      cv.width = 1; cv.height = 1; /* xóa điểm ảnh, giải phóng bộ nhớ; CSS giữ nguyên khung */
      cv.removeAttribute('data-src');
      cv.classList.remove('ready'); cv.classList.add('failed');
    });
    warn(MSG_DEVTOOLS);
  }
  document.addEventListener('lyra:devtools-open', selfDestruct);
  if (root.hasAttribute('data-devtools')) selfDestruct();
  //#endregion
})();

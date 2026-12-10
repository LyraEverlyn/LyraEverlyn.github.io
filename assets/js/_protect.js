/**
 * <summary>
 * [Protect] Bảo vệ ảnh của Lyra Everlyn (avatar, ảnh bìa, icon), dùng kèm index.html.
 * - Nhận ảnh từ _protect-vault.js dưới dạng các mảnh WebP đã xáo trộn, ghép lại đúng vị trí
 *   trên canvas ẩn, rồi vẽ kiểu cover lên canvas trên trang. Trình duyệt không có khóa ảnh gốc
 *   và không có link ảnh để tải.
 * - Đóng dấu nổi + dấu ẩn theo lượt xem bằng _protect-mark.js.
 * - Chặn chuột phải, kéo, giữ lâu, phím lưu/in trên vùng ảnh và hiện cảnh báo.
 * - Làm mờ ảnh khi trang bị ẩn hoặc mất focus.
 * - Tự hủy khi _devtools-guard.js báo DevTools mở: hủy request, xóa canvas, bỏ dữ liệu.
 *   Nếu DevTools mở từ trước thì không xin token, không tải gì cả.
 * Thứ tự nạp: _devtools-guard.js → _protect-vault.js → _protect-mark.js → _protect.js.
 * Giới hạn: không trang web nào chặn được chụp hay quay màn hình. Đây là lớp răn đe, không phải DRM.
 * © Lyra Everlyn. Code theo giấy phép MIT; ảnh bảo lưu mọi quyền.
 * </summary>
 */
(function(){
  'use strict';
  //#region [Config]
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

  //#region [Load]
  /** <summary>Đã phát hiện DevTools (ngay lúc nạp hoặc sau đó) thì dừng mọi bước.</summary> */
  function blocked(){ return destroyed || root.hasAttribute('data-devtools'); }
  /** <summary>Tên ảnh từ data-src, ví dụ "/assets/img/protected/thumb.bin" → "thumb".</summary> */
  function nameOf(cv){ return (cv.getAttribute('data-src') || '').split('/').pop().replace(/\.bin$/, ''); }

  /**
   * <summary>Ghép các mảnh về đúng vị trí trên một canvas ẩn đúng kích thước ảnh gốc
   * (toạ độ nguyên, không co giãn, nên không lộ đường nối).</summary>
   * <param name="im">{ w, h, c, r, tiles: [{ at, blob }] } từ LyraVault.</param>
   * <returns>Promise canvas ẩn chứa ảnh hoàn chỉnh.</returns>
   */
  function assemble(im){
    var tw = Math.ceil(im.w / im.c), th = Math.ceil(im.h / im.r);
    var off = document.createElement('canvas'); off.width = im.w; off.height = im.h;
    var ctx = off.getContext('2d');
    return Promise.all(im.tiles.map(function(t){
      return createImageBitmap(t.blob).then(function(bmp){
        if (!blocked()) ctx.drawImage(bmp, (t.at % im.c) * tw, Math.floor(t.at / im.c) * th);
        if (bmp.close) bmp.close();
      });
    })).then(function(){ im.tiles.length = 0; return off; });
  }

  /**
   * <summary>Vẽ ảnh đã ghép kiểu cover lên canvas trên trang, đóng dấu nổi và dấu ẩn.</summary>
   * <param name="cv">Canvas trên trang (data-protected).</param>
   * <param name="src">Canvas ẩn chứa ảnh hoàn chỉnh.</param>
   * <param name="view">Mã lượt xem.</param>
   */
  function paint(cv, src, view){
    var w = +cv.getAttribute('width'), h = +cv.getAttribute('height');
    var s = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(w * s); cv.height = Math.round(h * s);
    var ctx = cv.getContext('2d');
    var r = Math.max(cv.width / src.width, cv.height / src.height);
    var dw = src.width * r, dh = src.height * r;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, (cv.width - dw) / 2, (cv.height - dh) / 2, dw, dh);
    src.width = src.height = 1; /* bỏ ảnh ẩn khỏi bộ nhớ */
    window.LyraMark.visible(ctx, cv.width, cv.height, s);
    window.LyraMark.hidden(ctx, cv.width, cv.height, view);
    cv.classList.add('ready');
  }

  /** <summary>Lấy gói ảnh (1 token, 1 request) rồi ghép và vẽ từng canvas.</summary> */
  function start(){
    if (!canvases.length || blocked() || !window.LyraVault || !window.LyraMark) {
      canvases.forEach(function(cv){ cv.classList.add('failed'); });
      return;
    }
    var page = location.pathname.indexOf('/vi/') === 0 ? '/vi/' : '/';
    window.LyraVault.load(page, canvases.map(nameOf), abort ? abort.signal : undefined)
      .then(function(pack){
        canvases.forEach(function(cv){
          var im = pack.images[nameOf(cv)];
          if (!im || blocked()) { cv.classList.add('failed'); return; }
          assemble(im)
            .then(function(src){ if (blocked()) throw new Error('blocked'); paint(cv, src, pack.view); })
            .catch(function(){ cv.classList.add('failed'); });
        });
        pack.images = null;
      })
      .catch(function(){ canvases.forEach(function(cv){ cv.classList.add('failed'); }); });
  }
  start();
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
   * <summary>Tự hủy khi phát hiện DevTools: hủy request đang chạy, bỏ dữ liệu ảnh, xóa sạch điểm ảnh
   * trên mọi canvas và không vẽ lại cho đến khi tải lại trang.</summary>
   */
  function selfDestruct(){
    if (destroyed) return;
    destroyed = true;
    if (abort) abort.abort();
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

/**
 * <summary>
 * [DevtoolsGuard] Phát hiện công cụ nhà phát triển (DevTools) và báo cho trang tự hủy ảnh bảo vệ.
 * - Phải nạp TRƯỚC _protect.js: kiểm tra ngay khi nạp, nên nếu DevTools đã mở sẵn thì
 *   _protect.js không xin token, không lấy khóa, không giải mã gì cả.
 * - Khi phát hiện: gắn thuộc tính data-devtools lên <html> và phát sự kiện "lyra:devtools-open".
 * - Cách phát hiện (đều là phỏng đoán): phím tắt F12 / Ctrl+Shift+I,J,C,K / Cmd+Opt+I,J,C;
 *   lệnh debugger bị dừng lâu (chỉ xảy ra khi DevTools đang mở); khung trang bị thu hẹp
 *   ngay sau chuột phải (mở DevTools bằng "Kiểm tra" / "Inspect").
 * Giới hạn: người rành kỹ thuật vẫn vượt qua được (tắt breakpoint, sửa code, dùng công cụ khác).
 * Đây là lớp răn đe, không phải bảo mật tuyệt đối.
 * © Lyra Everlyn. Code theo giấy phép MIT.
 * </summary>
 */
(function(){
  'use strict';
  //#region [Config]
  /** <summary>Khoảng thời gian giữa hai lần kiểm tra bằng debugger (ms).</summary> */
  var PROBE_EVERY = 1000;
  /** <summary>debugger dừng lâu hơn mức này (ms) nghĩa là DevTools đang mở.</summary> */
  var PAUSE_LIMIT = 100;
  /** <summary>Sau chuột phải, theo dõi khung trang trong bao lâu (ms).</summary> */
  var INSPECT_WATCH = 15000;
  /** <summary>Khung trang hẹp đi ít nhất bấy nhiêu px (cửa sổ giữ nguyên) thì coi là DevTools gắn vào cạnh.</summary> */
  var SHRINK_PX = 150;
  var root = document.documentElement, tripped = false, timer;
  /** <summary>Thiết bị chỉ có màn hình cảm ứng (điện thoại, máy tính bảng): không có DevTools gắn cạnh.</summary> */
  var touchOnly = !!(window.matchMedia && matchMedia('(hover: none) and (pointer: coarse)').matches);
  //#endregion

  //#region [Trip]
  /**
   * <summary>Ghi nhận DevTools đang mở (chỉ một lần) và báo cho các module khác.</summary>
   * <param name="reason">Cách phát hiện: keys, debugger hoặc inspect.</param>
   */
  function trip(reason){
    if (tripped) return;
    tripped = true;
    clearInterval(timer);
    root.setAttribute('data-devtools', reason);
    try { document.dispatchEvent(new CustomEvent('lyra:devtools-open', { detail: { reason: reason } })); } catch(e){}
  }
  //#endregion

  //#region [Debugger]
  /**
   * <summary>Chạy lệnh debugger và đo thời gian. DevTools đóng: lệnh bị bỏ qua (~0 ms).
   * DevTools mở: trình duyệt dừng tại đây cho đến khi người dùng bấm tiếp tục.</summary>
   */
  function probe(){
    var t = performance.now();
    debugger; // eslint-disable-line no-debugger
    if (performance.now() - t > PAUSE_LIMIT) trip('debugger');
  }
  probe(); /* kiểm tra ngay lúc nạp: bắt trường hợp DevTools mở từ trước */
  if (!tripped) timer = setInterval(probe, PROBE_EVERY);
  //#endregion

  //#region [Keys]
  /**
   * <summary>Phím tắt mở DevTools: F12; Ctrl+Shift+I/J/C/K (Windows, Linux);
   * Cmd+Opt+I/J/C hoặc Cmd+Shift+C (macOS). Dùng e.code vì Option trên Mac đổi ký tự.</summary>
   */
  document.addEventListener('keydown', function(e){
    var c = e.code || '', letter = c === 'KeyI' || c === 'KeyJ' || c === 'KeyC' || c === 'KeyK';
    var hit = e.key === 'F12' || c === 'F12'
      || (e.ctrlKey && e.shiftKey && letter)
      || (e.metaKey && (e.altKey || e.shiftKey) && letter);
    if (hit) { e.preventDefault(); trip('keys'); }
  }, true);
  //#endregion

  //#region [Inspect]
  var base = null, armedUntil = 0;
  /** <summary>Chụp kích thước cửa sổ, khung trang và mức thu phóng hiện tại.</summary> */
  function snap(){ return { ow: outerWidth, oh: outerHeight, iw: innerWidth, ih: innerHeight, dpr: devicePixelRatio }; }
  /* Chuột phải ở bất kỳ đâu: nhớ kích thước lúc đó và theo dõi một lúc. */
  document.addEventListener('contextmenu', function(){
    if (touchOnly) return;
    base = snap(); armedUntil = Date.now() + INSPECT_WATCH;
  }, true);
  /**
   * <summary>Khung trang hẹp đi mà cửa sổ và mức thu phóng giữ nguyên, ngay sau chuột phải,
   * thì gần như chắc chắn là chọn "Kiểm tra" và DevTools gắn vào cạnh trang.</summary>
   */
  window.addEventListener('resize', function(){
    if (!base || Date.now() > armedUntil) return;
    var now = snap();
    var sameWindow = Math.abs(now.ow - base.ow) < 8 && Math.abs(now.oh - base.oh) < 8 && now.dpr === base.dpr;
    if (sameWindow && (base.iw - now.iw >= SHRINK_PX || base.ih - now.ih >= SHRINK_PX)) trip('inspect');
  });
  //#endregion
})();

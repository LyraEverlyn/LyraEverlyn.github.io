/**
 * <summary>
 * [NameArt] Vòng đời các hình vẽ bằng thuật toán ở phần "Ý nghĩa cái tên": tìm mọi canvas[data-art],
 * khớp kích thước theo mật độ điểm ảnh, chờ cuộn tới mới bắt đầu mở màn, chỉ vẽ khi đang hiện trên màn hình.
 * Cách vẽ từng hình nằm ở _name-lyra.js và _name-everlyn.js (đăng ký vào window.NameArt).
 * Bật "giảm chuyển động" thì chỉ vẽ một khung tĩnh ở trạng thái cuối.
 * © Lyra Everlyn. Code theo giấy phép MIT.
 * </summary>
 */
(function(){
  'use strict';
  //#region [Setup]
  var reg = window.NameArt || {}, FINAL = 600;
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var items = Array.prototype.map.call(document.querySelectorAll('canvas[data-art]'), function(c){
    return { c: c, ctx: c.getContext('2d'), d: reg[c.dataset.art], t0: null, vis: false, s: 1, ox: 0, oy: 0, L: null };
  }).filter(function(it){ return it.d && it.ctx; });
  if (!items.length) return;
  var running = false;
  //#endregion

  //#region [Render]
  /** <summary>Đặt bộ đệm canvas theo kích thước hiển thị × DPR, căn hình vào giữa (vừa khung, không méo).</summary> */
  function fit(it){
    var r = it.c.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    if (w === it.c.width && h === it.c.height && it.L !== null) return;
    it.c.width = w; it.c.height = h;
    it.s = Math.min(w / it.d.w, h / it.d.h); it.ox = (w - it.d.w * it.s) / 2; it.oy = (h - it.d.h * it.s) / 2;
    it.L = it.d.prepare ? it.d.prepare(it.s) : {};
  }
  /** <summary>Vẽ một khung của một hình tại thời điểm now (ms).</summary> */
  function draw(it, now){
    var t = still ? FINAL : it.t0 === null ? 0 : (now - it.t0) / 1000, c = it.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, it.c.width, it.c.height);
    c.setTransform(it.s, 0, 0, it.s, it.ox, it.oy);
    it.d.frame(c, t, it.s, it.L);
  }
  /** <summary>Vòng lặp khung hình, chỉ chạy khi có ít nhất một hình đang hiện.</summary> */
  function tick(now){
    var any = false;
    items.forEach(function(it){ if (it.vis){ any = true; draw(it, now); } });
    running = any;
    if (any) requestAnimationFrame(tick);
  }
  function wake(){ if (!running && !still){ running = true; requestAnimationFrame(tick); } }
  //#endregion

  //#region [Observe]
  items.forEach(fit);
  if (!('IntersectionObserver' in window)){ items.forEach(function(it){ it.vis = true; it.t0 = performance.now(); draw(it, it.t0); }); wake(); return; }
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){
      var it = items.filter(function(x){ return x.c === e.target; })[0];
      it.vis = e.isIntersecting;
      if (it.vis && it.t0 === null) it.t0 = performance.now();
      if (it.vis) draw(it, performance.now());
    });
    wake();
  }, { threshold: 0.25 });
  items.forEach(function(it){ io.observe(it.c); });
  if ('ResizeObserver' in window) new ResizeObserver(function(){ items.forEach(function(it){ fit(it); draw(it, performance.now()); }); }).observe(document.documentElement);
  //#endregion
})();

/**
 * <summary>
 * [NameEverlyn] Vẽ dấu vô cực kèm trái tim bằng thuật toán trên canvas (khung 760×359).
 * Dải ruy băng ánh sáng dựng từ đường lemniscate Bernoulli (vô cực) và đường cong trái tim, bề rộng đổi theo vị trí.
 * Phần tĩnh (quầng, thân dải, bụi sao) vẽ sẵn một lần vào lớp đệm; mỗi khung chỉ vẽ phần động:
 * hai đốm sáng đuổi nhau mãi trên vòng vô cực, hạt sáng trôi dọc dải, trái tim đập nhẹ, sao bốn cánh lấp lánh.
 * Mở màn: hai đốm sáng xuất phát từ điểm giao, vẽ hai thuỳ vô cực; trái tim được vẽ theo nét; sao lần lượt bừng sáng.
 * Chỉ khai báo cách vẽ; vòng đời canvas do _name-art.js lo.
 * © Lyra Everlyn. Code theo giấy phép MIT.
 * </summary>
 */
(function(){
  'use strict';
  //#region [Data]
  var W = 760, H = 359, CX = 378, CY = 204, TILT = -0.1;
  /** <summary>Sinh số ngẫu nhiên có hạt giống để hình luôn giống nhau.</summary> */
  function rng(seed){ return function(){ seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function clamp(v){ return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(v){ v = clamp(v); return 1 - Math.pow(1 - v, 3); }

  /** <summary>Điểm trên vòng vô cực, u trong [0,1). Thuỳ phải hơi to và nghiêng lên như ảnh gốc.</summary> */
  function infPt(u){
    var t = u * 6.2832, s = Math.sin(t), c = Math.cos(t), d = 1 + s * s;
    var x = 335 * c / d, y = 290 * s * c / d;
    x *= x > 0 ? 1.03 : 0.97;
    return { x: CX + x * Math.cos(TILT) - y * Math.sin(TILT), y: CY + x * Math.sin(TILT) + y * Math.cos(TILT) };
  }
  /** <summary>Bề rộng dải vô cực: mảnh ở điểm giao, rộng ở hai thuỳ, hơi xoắn.</summary> */
  function infW(u){ var t = u * 6.2832; return 2.5 + 24 * Math.pow(Math.abs(Math.cos(t)), 1.2) * (0.72 + 0.28 * Math.cos(t - 0.9)); }

  /** <summary>Trái tim hở ở đáy, đuôi phải kéo dài xuống phía điểm giao, u trong [0,1].</summary> */
  function heartPt(u){
    var a = Math.PI + 0.24 + u * (2 * Math.PI - 0.48);
    var x = 16 * Math.pow(Math.sin(a), 3), y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
    var tail = u > 0.86 ? Math.pow((u - 0.86) / 0.14, 2) : 0;
    x = x * 7 + tail * 38; y = y * 6.1 + tail * 30;
    var r = 0.14;
    return { x: 238 + x * Math.cos(r) - y * Math.sin(r), y: 114 + x * Math.sin(r) + y * Math.cos(r) };
  }
  /** <summary>Bề rộng dải trái tim: thon hai đầu, phình ở hai bên.</summary> */
  function heartW(u){ return 1.5 + 15 * Math.pow(Math.sin(u * Math.PI), 0.7) * (0.75 + 0.25 * Math.cos(u * 12.5)); }

  /** <summary>Lấy mẫu đường cong kèm pháp tuyến và bề rộng.</summary> */
  function sample(fn, wfn, n, closed){
    var pts = [];
    for (var i = 0; i <= n; i++){
      var u = i / n, p = fn(closed ? u % 1 : u), q = fn(closed ? (u + 1e-3) % 1 : Math.min(1, u + 1e-3)), o = fn(closed ? (u + 1 - 1e-3) % 1 : Math.max(0, u - 1e-3));
      var dx = q.x - o.x, dy = q.y - o.y, l = Math.hypot(dx, dy) || 1;
      pts.push({ x: p.x, y: p.y, nx: -dy / l, ny: dx / l, w: wfn(u) });
    }
    return pts;
  }
  var INF = sample(infPt, infW, 720, true), HEART = sample(heartPt, heartW, 360, false);

  /** <summary>Sao bốn cánh: vị trí, cỡ, màu (hồng ở điểm giao), thời điểm hiện.</summary> */
  var SPARKS = [
    { x: CX, y: CY, s: 1.6, pink: 1, at: 0.25 }, { x: 263, y: 48, s: 1.15, at: 1.9 }, { x: 46, y: 185, s: 0.95, at: 1.3 },
    { x: 138, y: 292, s: 1.05, at: 1.5 }, { x: 656, y: 135, s: 1.0, at: 1.6 }, { x: 680, y: 272, s: 1.25, at: 1.75 },
    { x: 594, y: 57, s: 0.75, at: 2.1 }, { x: 583, y: 246, s: 0.6, at: 2.2 }, { x: 236, y: 322, s: 0.55, at: 2.3 },
    { x: 228, y: 273, s: 0.45, at: 2.4 }, { x: 430, y: 118, s: 0.35, at: 2.5 }, { x: 494, y: 152, s: 0.45, at: 2.35 }
  ];
  /** <summary>Vệt sao chổi chấm chấm (bezier bậc hai: đầu, điểm uốn, cuối).</summary> */
  var TRAILS = [[30, 170, 40, 110, 108, 88], [430, 128, 500, 78, 586, 60], [170, 336, 250, 318, 322, 290], [700, 168, 722, 215, 690, 252], [330, 352, 380, 340, 420, 318]];
  var rnd = rng(11), FLOW = [], DUST = [];
  for (var i = 0; i < 150; i++) FLOW.push({ u: rnd(), f: rnd() - 0.5, v: 0.025 + rnd() * 0.035, p: rnd() * 6.28, r: 0.6 + rnd() * 1.1, h: rnd() < 0.82 ? 0 : 1, heart: i < 40 });
  for (var j = 0; j < 1400; j++) DUST.push({ k: rnd(), f: rnd() - 0.5, r: 0.3 + rnd() * 0.8, a: 0.2 + rnd() * 0.6, c: rnd(), heart: j < 350 });
  //#endregion

  //#region [StaticLayer]
  /** <summary>Đường song song cách tâm dải một phần f bề rộng.</summary> */
  function offsetPath(c, pts, f){
    c.beginPath();
    pts.forEach(function(p, i){ var x = p.x + p.nx * p.w * f, y = p.y + p.ny * p.w * f; i ? c.lineTo(x, y) : c.moveTo(x, y); });
  }
  /** <summary>Màu thân dải: xanh lavender, ửng hồng gần điểm giao.</summary> */
  function grad(c, a){
    var g = c.createLinearGradient(30, 0, 730, 0), stops = [[0, '120,150,255'], [0.42, '170,150,255'], [0.5, '255,195,228'], [0.58, '160,150,255'], [1, '110,140,255']];
    stops.forEach(function(s){ g.addColorStop(s[0], 'rgba(' + s[1] + ',' + a + ')'); });
    return g;
  }
  /** <summary>Vẽ một dải ruy băng: quầng, thân sọc mảnh, hai mép sáng, bụi sao.</summary> */
  function ribbon(c, pts, sc, isHeart){
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    offsetPath(c, pts, 0); c.lineWidth = 14; c.strokeStyle = 'rgba(100,115,255,.28)'; c.shadowColor = 'rgba(110,120,255,.9)'; c.shadowBlur = 26 * sc; c.stroke();
    c.shadowBlur = 0; c.globalCompositeOperation = 'lighter';
    for (var k = 0; k <= 18; k++){ offsetPath(c, pts, -0.5 + k / 18); c.lineWidth = 1.6; c.strokeStyle = grad(c, 0.1 + 0.06 * Math.sin(k * 1.7) + 0.08 * Math.pow(k / 18, 3)); c.stroke(); }
    c.shadowColor = 'rgba(160,170,255,.9)'; c.shadowBlur = 6 * sc;
    offsetPath(c, pts, 0.5); c.lineWidth = 1.8; c.strokeStyle = 'rgba(232,236,255,.92)'; c.stroke();
    offsetPath(c, pts, -0.5); c.lineWidth = 1.1; c.strokeStyle = 'rgba(185,192,255,.6)'; c.stroke();
    c.shadowBlur = 0;
    DUST.forEach(function(d){
      if (d.heart !== isHeart) return;
      var p = pts[Math.floor(d.k * (pts.length - 1))], x = p.x + p.nx * p.w * d.f, y = p.y + p.ny * p.w * d.f;
      c.fillStyle = d.c < 0.15 ? 'rgba(255,200,235,' + d.a + ')' : d.c < 0.5 ? 'rgba(255,255,255,' + d.a + ')' : 'rgba(160,185,255,' + d.a + ')';
      c.beginPath(); c.arc(x, y, d.r, 0, 6.2832); c.fill();
    });
    c.restore();
  }
  /** <summary>Tạo lớp đệm (offscreen) cho phần tĩnh, đúng độ phân giải thật.</summary> */
  function layer(sc, pts, isHeart){
    var cv = document.createElement('canvas'); cv.width = Math.ceil(W * sc); cv.height = Math.ceil(H * sc);
    var c = cv.getContext('2d'); c.scale(sc, sc); ribbon(c, pts, sc, isHeart); return cv;
  }
  //#endregion

  //#region [Motion]
  /** <summary>Sao bốn cánh có quầng; a là độ sáng, s là cỡ.</summary> */
  function sparkle(c, x, y, s, a, pink, rot){
    if (a <= 0) return;
    var R = 26 * s, g = c.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, pink ? 'rgba(255,225,240,' + a + ')' : 'rgba(235,240,255,' + a + ')');
    g.addColorStop(0.25, pink ? 'rgba(255,160,210,' + 0.35 * a + ')' : 'rgba(150,170,255,' + 0.3 * a + ')');
    g.addColorStop(1, 'rgba(120,130,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 6.2832); c.fill();
    c.save(); c.translate(x, y); c.rotate(rot);
    c.fillStyle = 'rgba(255,255,255,' + a + ')'; c.beginPath();
    var L = 22 * s, Q = 2.2 * s;
    for (var i = 0; i < 4; i++){
      var an = i * 1.5708, l0 = i % 2 ? L * 0.8 : L, l1 = i % 2 ? L : L * 0.8;
      c.lineTo(Math.cos(an) * l0, Math.sin(an) * l0);
      c.quadraticCurveTo(Math.cos(an + 0.785) * Q, Math.sin(an + 0.785) * Q, Math.cos(an + 1.5708) * l1, Math.sin(an + 1.5708) * l1);
    }
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,' + 0.35 * a + ')'; c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(-L * 1.7, 0); c.lineTo(L * 1.7, 0); c.moveTo(0, -L * 1.5); c.lineTo(0, L * 1.5); c.stroke();
    c.restore();
  }
  /** <summary>Đốm sáng chạy trên dải, đuôi dài mờ dần (u là vị trí đầu).</summary> */
  function runner(c, pts, u, a){
    var n = pts.length - 1, prev = null;
    c.save(); c.lineCap = 'round';
    for (var j = 60; j >= 0; j--){
      var raw = u - j * 0.0026; if (pts === HEART && raw < 0) continue;
      var k = (raw + 2) % 1, p = pts[Math.round(k * n)], f = 1 - j / 60;
      if (prev && Math.hypot(p.x - prev.x, p.y - prev.y) < 20){
        c.strokeStyle = 'rgba(' + (215 + 40 * f | 0) + ',' + (210 + 40 * f | 0) + ',255,' + 0.55 * f * f * a + ')';
        c.lineWidth = Math.max(1, p.w * 0.55 * f + 1.2); c.beginPath(); c.moveTo(prev.x, prev.y); c.lineTo(p.x, p.y); c.stroke();
      }
      prev = p;
    }
    c.restore();
  }
  /** <summary>Vệt sao chổi chấm chấm, các chấm lăn tăn sáng dần về phía đầu.</summary> */
  function trail(c, tr, t, a){
    for (var i = 0; i <= 34; i++){
      var u = i / 34, m = 1 - u, x = m * m * tr[0] + 2 * m * u * tr[2] + u * u * tr[4], y = m * m * tr[1] + 2 * m * u * tr[3] + u * u * tr[5];
      var tw = 0.55 + 0.45 * Math.sin(t * 3 - i * 0.7);
      c.fillStyle = 'rgba(190,200,255,' + a * u * tw * 0.8 + ')'; c.beginPath(); c.arc(x, y, 0.5 + u, 0, 6.2832); c.fill();
    }
  }
  /**
   * <summary>Thêm vào path hiện tại một dải bao quanh đoạn [u0,u1] của đường cong (rộng hơn dải sáng để chứa cả quầng),
   * dùng làm vùng cắt khi mở màn: hình hiện ra dọc theo nét vẽ.</summary>
   */
  function band(c, pts, u0, u1){
    var n = pts.length - 1, i0 = Math.round(u0 * n), i1 = Math.round(u1 * n), i, p, m = function(k){ return pts[((k % n) + n) % n]; };
    if (i1 <= i0) return;
    for (i = i0; i <= i1; i++){ p = m(i); var o = p.w / 2 + 26; i === i0 ? c.moveTo(p.x + p.nx * o, p.y + p.ny * o) : c.lineTo(p.x + p.nx * o, p.y + p.ny * o); }
    for (i = i1; i >= i0; i--){ p = m(i); var q = p.w / 2 + 26; c.lineTo(p.x - p.nx * q, p.y - p.ny * q); }
    c.closePath();
  }
  /** <summary>Nhịp tim "thình-thịch" mỗi 2,6 giây.</summary> */
  function beat(t){ var p = t % 2.6; return Math.exp(-Math.pow((p - 0.15) / 0.08, 2)) + 0.6 * Math.exp(-Math.pow((p - 0.42) / 0.09, 2)); }
  //#endregion

  //#region [Register]
  (window.NameArt = window.NameArt || {}).everlyn = {
    w: W, h: H,
    /** <summary>Dựng lớp tĩnh cho vô cực và trái tim theo tỉ lệ hiện tại.</summary> */
    prepare: function(sc){ return { inf: layer(sc, INF, false), heart: layer(sc, HEART, true) }; },
    /**
     * <summary>Vẽ một khung hình.</summary>
     * <param name="c">Context 2D đã đổi sang hệ toạ độ 760×359.</param>
     * <param name="t">Số giây kể từ lúc hình hiện ra (số lớn = trạng thái cuối).</param>
     * <param name="sc">Tỉ lệ khung → điểm ảnh thật.</param>
     * <param name="L">Lớp tĩnh do prepare tạo.</param>
     */
    frame: function(c, t, sc, L){
      var open = ease((t - 0.2) / 1.7), hOpen = ease((t - 1.0) / 1.3), live = clamp((t - 1.6) / 1.2);
      if (open > 0){
        c.save(); c.beginPath(); band(c, INF, 0.25, 0.25 + open * 0.5); band(c, INF, 0.75, 0.75 + open * 0.5); c.clip();
        c.drawImage(L.inf, 0, 0, W, H); c.restore();
      }
      if (hOpen > 0){
        c.save(); c.beginPath(); band(c, HEART, 0, hOpen); c.clip();
        c.drawImage(L.heart, 0, 0, W, H);
        var b = beat(t) * live;
        if (b > 0.02){ c.globalAlpha = 0.55 * b; c.globalCompositeOperation = 'lighter'; c.drawImage(L.heart, 0, 0, W, H); }
        c.restore();
      }
      c.globalCompositeOperation = 'lighter';
      TRAILS.forEach(function(tr){ trail(c, tr, t, live); });
      FLOW.forEach(function(p){
        var pts = p.heart ? HEART : INF, u = p.heart ? Math.abs(((p.u + t * p.v * 0.6) % 2) - 1) : (p.u + t * p.v) % 1;
        var q = pts[Math.round(u * (pts.length - 1))], a = live * (0.35 + 0.45 * Math.sin(t * 2.2 + p.p));
        if (a <= 0) return;
        c.fillStyle = p.h ? 'rgba(255,200,235,' + a + ')' : 'rgba(235,240,255,' + a + ')';
        c.beginPath(); c.arc(q.x + q.nx * q.w * p.f, q.y + q.ny * q.w * p.f, p.r, 0, 6.2832); c.fill();
      });
      var ru = 0.25 + open * 0.5 + Math.max(0, t - 1.9) / 7;
      runner(c, INF, ru, 1); runner(c, INF, ru + 0.5, 1);
      if (hOpen > 0 && hOpen < 1) runner(c, HEART, hOpen, 1 - hOpen);
      SPARKS.forEach(function(s, i){
        var k = ease((t - s.at) / 0.6), pop = Math.sin(clamp((t - s.at) / 0.6) * Math.PI) * 0.6;
        var tw = 0.78 + 0.22 * Math.sin(t * (1.3 + i * 0.17) + i * 2.1);
        sparkle(c, s.x, s.y, s.s * (tw + pop) * (s.pink ? 1 + 0.25 * beat(t) * live : 1), k * (0.75 + 0.25 * tw), s.pink, Math.sin(t * 0.4 + i) * 0.08);
      });
      c.globalCompositeOperation = 'source-over';
    }
  };
  //#endregion
})();

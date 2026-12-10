/**
 * <summary>
 * [NameLyra] Vẽ chòm sao Lyra bằng thuật toán trên canvas (khung 480×480).
 * Mở màn: Vega bừng sáng rồi một nét sáng nối các sao theo một đường liền (Vega → ε → ζ → δ → γ → β → ζ → Vega),
 * sao nào được nối tới thì bừng lên. Sau đó: quầng xoáy quay chậm, sao nhấp nháy, cứ 7 giây một luồng sáng chạy dọc chòm sao.
 * Chỉ khai báo cách vẽ; vòng đời canvas (kích thước, cuộn tới, giảm chuyển động) do _name-art.js lo.
 * © Lyra Everlyn. Code theo giấy phép MIT.
 * </summary>
 */
(function(){
  'use strict';
  //#region [Data]
  var W = 480, H = 480;
  /** <summary>Toạ độ các sao chính (Vega to nhất), lấy theo bố cục ảnh gốc.</summary> */
  var STARS = [
    { x: 358, y: 97,  s: 1.45 }, // Vega
    { x: 272, y: 48,  s: 1 },    // ε
    { x: 268, y: 163, s: 1 },    // ζ
    { x: 162, y: 202, s: 1 },    // δ
    { x: 107, y: 423, s: 1.1 },  // γ
    { x: 215, y: 398, s: 1 }     // β
  ];
  /** <summary>Đường đi qua đủ 7 cạnh của chòm sao, vẽ liền một nét.</summary> */
  var ROUTE = [0, 1, 2, 3, 4, 5, 2, 0];
  var DRAW_FROM = 0.35, DRAW_DUR = 2.4, PULSE_EVERY = 7, PULSE_DUR = 2.6;
  /** <summary>Sinh số ngẫu nhiên có hạt giống để hình luôn giống nhau.</summary> */
  function rng(seed){ return function(){ seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  var rnd = rng(7), DUST = [];
  for (var i = 0; i < 26; i++) DUST.push({ x: 40 + rnd() * 400, y: 30 + rnd() * 420, r: 0.5 + rnd() * 1.1, p: rnd() * 6.28, v: 0.6 + rnd() * 1.4 });
  /** <summary>Độ dài tích luỹ của từng chặng trên ROUTE.</summary> */
  var SEG = [], TOTAL = 0;
  for (var k = 0; k < ROUTE.length - 1; k++){
    var a = STARS[ROUTE[k]], b = STARS[ROUTE[k + 1]], len = Math.hypot(b.x - a.x, b.y - a.y);
    SEG.push({ a: a, b: b, from: TOTAL, len: len }); TOTAL += len;
  }
  //#endregion

  //#region [Math]
  function clamp(v){ return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(v){ v = clamp(v); return v < .5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; }
  /** <summary>Điểm nằm ở quãng đường d tính từ Vega trên ROUTE.</summary> */
  function at(d){
    for (var i = 0; i < SEG.length; i++){
      var s = SEG[i];
      if (d <= s.from + s.len || i === SEG.length - 1){ var f = clamp((d - s.from) / s.len); return { x: s.a.x + (s.b.x - s.a.x) * f, y: s.a.y + (s.b.y - s.a.y) * f }; }
    }
  }
  /** <summary>Quãng đường (trên ROUTE) mà mỗi sao được nối tới lần đầu.</summary> */
  var REACH = STARS.map(function(_, i){ if (i === ROUTE[0]) return 0; for (var k = 0; k < SEG.length; k++) if (SEG[k].b === STARS[i]) return SEG[k].from + SEG[k].len; return 0; });
  //#endregion

  //#region [Draw]
  /** <summary>Một ngôi sao: quầng xanh, các vệt xoáy quay chậm, lõi trắng và tia chữ thập.</summary> */
  function star(c, st, i, k, t, flare){
    if (k <= 0) return;
    var r = 34 * st.s * (0.55 + 0.45 * k) * (1 + 0.06 * Math.sin(t * 1.7 + i * 1.3) + 0.35 * flare);
    var g = c.createRadialGradient(st.x, st.y, 0, st.x, st.y, r);
    g.addColorStop(0, 'rgba(225,245,255,' + k + ')');
    g.addColorStop(0.12, 'rgba(110,190,255,' + 0.95 * k + ')');
    g.addColorStop(0.42, 'rgba(50,140,255,' + 0.55 * k + ')');
    g.addColorStop(0.72, 'rgba(40,110,255,' + 0.16 * k + ')');
    g.addColorStop(1, 'rgba(30,80,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(st.x, st.y, r, 0, 6.2832); c.fill();
    c.lineWidth = 1.3; c.strokeStyle = 'rgba(185,228,255,' + 0.55 * k + ')';
    for (var n = 0; n < 12; n++){
      var a0 = n * 0.5236 + t * 0.35 * (i % 2 ? -1 : 1);
      c.beginPath();
      for (var j = 0; j <= 8; j++){
        var u = j / 8, rr = r * (0.26 + 0.58 * u), an = a0 + u * 1.25;
        j ? c.lineTo(st.x + Math.cos(an) * rr, st.y + Math.sin(an) * rr) : c.moveTo(st.x + Math.cos(an) * rr, st.y + Math.sin(an) * rr);
      }
      c.stroke();
    }
    var core = c.createRadialGradient(st.x, st.y, 0, st.x, st.y, r * 0.22);
    core.addColorStop(0, 'rgba(255,255,255,' + k + ')'); core.addColorStop(1, 'rgba(200,235,255,0)');
    c.fillStyle = core; c.beginPath(); c.arc(st.x, st.y, r * 0.22, 0, 6.2832); c.fill();
    c.strokeStyle = 'rgba(235,248,255,' + (0.45 + 0.5 * flare) * k + ')'; c.lineWidth = 1;
    var gl = r * (0.3 + 0.5 * flare);
    c.beginPath(); c.moveTo(st.x - gl, st.y); c.lineTo(st.x + gl, st.y); c.moveTo(st.x, st.y - gl); c.lineTo(st.x, st.y + gl); c.stroke();
  }
  /** <summary>Vẽ các cạnh tới quãng đường d (mở màn) hoặc toàn bộ.</summary> */
  function lines(c, d, sc){
    c.save();
    c.strokeStyle = 'rgba(238,246,255,.95)'; c.lineWidth = 2.3; c.lineCap = 'round'; c.lineJoin = 'round';
    c.shadowColor = 'rgba(110,175,255,.95)'; c.shadowBlur = 9 * sc;
    c.beginPath(); c.moveTo(STARS[ROUTE[0]].x, STARS[ROUTE[0]].y);
    for (var i = 0; i < SEG.length; i++){
      var s = SEG[i]; if (d <= s.from) break;
      var p = d >= s.from + s.len ? s.b : at(d); c.lineTo(p.x, p.y);
    }
    c.stroke(); c.restore();
  }
  /** <summary>Luồng sáng chạy dọc chòm sao: đầu sáng, đuôi mờ dần.</summary> */
  function pulse(c, head){
    var tail = Math.max(0, head - 70), h = Math.min(head, TOTAL);
    if (h <= tail) return;
    c.save(); c.lineCap = 'round';
    for (var j = 0; j < 14; j++){
      var d0 = tail + (h - tail) * j / 14, d1 = tail + (h - tail) * (j + 1) / 14, p0 = at(d0), p1 = at(d1), f = (j + 1) / 14;
      c.strokeStyle = 'rgba(215,240,255,' + 0.9 * f * f + ')'; c.lineWidth = 1.5 + 3 * f;
      c.beginPath(); c.moveTo(p0.x, p0.y); c.lineTo(p1.x, p1.y); c.stroke();
    }
    if (head <= TOTAL){
      var p = at(h), g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, 14);
      g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(120,190,255,0)');
      c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, 14, 0, 6.2832); c.fill();
    }
    c.restore();
  }
  //#endregion

  //#region [Register]
  (window.NameArt = window.NameArt || {}).lyra = {
    w: W, h: H,
    /**
     * <summary>Vẽ một khung hình.</summary>
     * <param name="c">Context 2D đã đổi sang hệ toạ độ 480×480.</param>
     * <param name="t">Số giây kể từ lúc hình hiện ra (số lớn = trạng thái cuối, dùng cho giảm chuyển động).</param>
     * <param name="sc">Tỉ lệ khung → điểm ảnh thật (cho độ mờ bóng).</param>
     */
    frame: function(c, t, sc){
      var drawn = TOTAL * ease((t - DRAW_FROM) / DRAW_DUR);
      var idle = t - DRAW_FROM - DRAW_DUR, head = -1;
      if (idle > 1.2){ var ph = (idle - 1.2) % PULSE_EVERY; if (ph < PULSE_DUR) head = TOTAL * (ph / PULSE_DUR) * 1.15; }
      c.globalCompositeOperation = 'lighter';
      DUST.forEach(function(s){
        var a = clamp(t / 1.5) * (0.35 + 0.35 * Math.sin(t * s.v + s.p));
        c.fillStyle = 'rgba(190,215,255,' + a + ')'; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 6.2832); c.fill();
      });
      c.globalCompositeOperation = 'source-over';
      lines(c, drawn, sc);
      c.globalCompositeOperation = 'lighter';
      if (drawn > 0 && drawn < TOTAL) pulse(c, drawn);
      if (head >= 0) pulse(c, head);
      STARS.forEach(function(st, i){
        var k = ease(i === ROUTE[0] ? t / 0.5 : (drawn - REACH[i] + 30) / 60);
        var flare = 0;
        if (head >= 0) ROUTE.forEach(function(ri, n){ if (ri === i){ var dd = Math.abs(head - (n ? SEG[n - 1].from + SEG[n - 1].len : 0)); flare = Math.max(flare, clamp(1 - dd / 45)); } });
        if (drawn < TOTAL && k > 0 && k < 1) flare = Math.max(flare, Math.sin(k * Math.PI) * 0.8);
        star(c, st, i, k, t, flare);
      });
      c.globalCompositeOperation = 'source-over';
    }
  };
  //#endregion
})();

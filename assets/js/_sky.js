/**
 * <summary>
 * [Sky] Gảy dây đàn Lyra trong bầu trời sao ở index.html: dây rung tắt dần (đường cong Q dao động),
 * gắn lớp .pluck cho SVG để CSS (module-components/index/_sky.css) phát sóng âm, sao loé, nốt nhạc.
 * Tự gảy lần đầu khi bầu trời vẽ xong (5,2 giây) rồi cứ 8 giây một lần; rê chuột hoặc chạm vào đàn cũng gảy.
 * Không chạy khi người xem bật "giảm chuyển động".
 * © Lyra Everlyn. Code theo giấy phép MIT.
 * </summary>
 */
(function(){
  'use strict';
  //#region [Pluck]
  var svg = document.querySelector('.sky-svg');
  if (!svg || !window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var lines = svg.querySelectorAll('.lyra .ln.str'), glows = svg.querySelectorAll('.lyra .glow.str');
  /** <summary>Toạ độ hai đầu của từng dây, đọc từ thuộc tính d ban đầu.</summary> */
  var strs = Array.prototype.map.call(lines, function(el){
    var n = el.getAttribute('d').match(/-?\d+(\.\d+)?/g).map(Number);
    var dx = n[2] - n[0], dy = n[3] - n[1], len = Math.sqrt(dx * dx + dy * dy);
    return { a: [n[0], n[1]], b: [n[2], n[3]], nx: -dy / len, ny: dx / len, len: len };
  });
  var turn = 0, last = -1e9;
  /**
   * <summary>Vẽ dây thứ i với độ lệch giữa dây là off (đơn vị viewBox).</summary>
   * <param name="i">Chỉ số dây.</param><param name="off">Độ lệch, 0 là dây thẳng.</param>
   */
  function shape(i, off){
    var s = strs[i], cx = (s.a[0] + s.b[0]) / 2 + s.nx * off * 2, cy = (s.a[1] + s.b[1]) / 2 + s.ny * off * 2;
    var d = 'M' + s.a[0] + ' ' + s.a[1] + 'Q' + cx.toFixed(2) + ' ' + cy.toFixed(2) + ' ' + s.b[0] + ' ' + s.b[1];
    lines[i].setAttribute('d', d); glows[i].setAttribute('d', d);
  }
  /** <summary>Gảy một dây: dao động tắt dần trong 2 giây, đồng thời phát sóng âm.</summary> */
  function pluck(){
    var now = performance.now();
    if (now - last < 900) return;
    last = now;
    var i = turn++ % strs.length, t0 = now;
    svg.classList.remove('pluck'); void svg.getBoundingClientRect(); svg.classList.add('pluck');
    (function step(t){
      var e = (t - t0) / 1000;
      if (e > 2) { shape(i, 0); return; }
      shape(i, 14 * Math.exp(-e * 1.9) * Math.sin(e * 2 * Math.PI * 3.2));
      requestAnimationFrame(step);
    })(t0);
  }
  setTimeout(function(){ pluck(); setInterval(pluck, 8000); }, 5200);
  var harp = svg.querySelector('.harp');
  if (harp) { harp.addEventListener('pointerenter', pluck); harp.addEventListener('pointerdown', pluck); }
  //#endregion
})();

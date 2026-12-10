/**
 * <summary>
 * [Reveal] Hiện dần các khối có [data-rv] khi cuộn tới, dùng kèm components/_reveal.css.
 * Khối cùng cha được đánh số --i để xuất hiện lần lượt. Xong hiệu ứng thì gỡ lớp
 * để hover và nghiêng thẻ hoạt động như cũ. Không chạy khi người xem bật "giảm chuyển động".
 * © Lyra Everlyn. Code theo giấy phép MIT.
 * </summary>
 */
(function(){
  'use strict';
  //#region [Reveal]
  if (!('IntersectionObserver' in window) || !window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var els = Array.prototype.slice.call(document.querySelectorAll('[data-rv]'));
  if (!els.length) return;
  /** <summary>Bậc của khối trong nhóm anh em cùng có [data-rv] (tối đa 6 bậc).</summary> */
  els.forEach(function(el){
    var i = 0, p = el.previousElementSibling;
    for (; p; p = p.previousElementSibling) if (p.hasAttribute('data-rv')) i++;
    el.style.setProperty('--i', i % 6);
  });
  document.documentElement.classList.add('mo');
  /** <summary>Chạy hiệu ứng cho một khối rồi trả nó về trạng thái thường.</summary> */
  var show = function(el){
    io.unobserve(el); el.classList.add('in');
    setTimeout(function(){ el.removeAttribute('data-rv'); el.classList.remove('in'); el.style.removeProperty('--i'); }, 3200);
  };
  /**
   * <summary>
   * Khối vào màn hình thì hiện. Khối đã bị nhảy qua (nằm phía trên màn hình) cũng hiện luôn,
   * để cuộn ngược lên không gặp chỗ trống.
   * </summary>
   */
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(e){ if (e.isIntersecting || e.boundingClientRect.bottom < 0) show(e.target); });
  }, { rootMargin: '0px 0px -8% 0px', threshold: .05 });
  els.forEach(function(el){ io.observe(el); });
  /** <summary>Cuộn tới cuối trang thì hiện nốt các khối còn lại (khối sát đáy có thể không bao giờ chạm vùng quan sát).</summary> */
  var atEnd = function(){
    if (window.innerHeight + window.scrollY < document.documentElement.scrollHeight - 4) return;
    els.forEach(function(el){ if (el.hasAttribute('data-rv') && !el.classList.contains('in')) show(el); });
    window.removeEventListener('scroll', atEnd);
  };
  window.addEventListener('scroll', atEnd, { passive: true });
  //#endregion
})();

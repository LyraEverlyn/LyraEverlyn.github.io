/**
 * <summary>
 * Script cho index.html (trang EN "/" và trang VI "/vi/"):
 * sao nhấp nháy, chế độ tối, nhớ ngôn ngữ người xem chọn, nav phát sáng theo mục đang xem và hiệu ứng nghiêng thẻ thành tích.
 * © Lyra Everlyn. Code theo giấy phép MIT.
 * </summary>
 */
(function(){
  'use strict';
  var b = document.body, root = document.documentElement;

  //#region [Storage]
  /** <summary>Đọc/ghi localStorage an toàn (không lỗi khi trình duyệt chặn).</summary> */
  var store = {
    get: function(k){ try { return localStorage.getItem(k); } catch(e){ return null; } },
    set: function(k, v){ try { localStorage.setItem(k, v); } catch(e){} }
  };
  //#endregion

  //#region [Stars]
  /** <summary>Rải 46 ngôi sao nhấp nháy ngẫu nhiên trong phần Hero.</summary> */
  var s = document.getElementById('stars');
  if (s) for (var i = 0; i < 46; i++) {
    var d = document.createElement('i');
    d.style.left = Math.random() * 100 + '%';
    d.style.top = Math.random() * 100 + '%';
    d.style.animationDelay = (Math.random() * 3.2) + 's';
    s.appendChild(d);
  }
  //#endregion

  //#region [Theme]
  var themeBtn = document.getElementById('themeBtn'), themeIc = themeBtn.querySelector('i');
  /**
   * <summary>Bật hoặc tắt chế độ tối và lưu lựa chọn.</summary>
   * <param name="dark">true để dùng giao diện tối.</param>
   */
  function setTheme(dark){
    b.classList.toggle('dark', dark);
    themeIc.className = dark ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
    store.set('theme', dark ? 'dark' : 'light');
  }
  var t = store.get('theme');
  setTheme(t ? t === 'dark' : !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches));
  themeBtn.onclick = function(){ setTheme(!b.classList.contains('dark')); };
  //#endregion

  //#region [Lang]
  /**
   * <summary>
   * Mỗi ngôn ngữ có URL riêng ("/" và "/vi/"). Nhớ lựa chọn khi bấm nút đổi ngôn ngữ.
   * Lần đầu vào trang EN bằng trình duyệt tiếng Việt thì chuyển sang "/vi/".
   * </summary>
   */
  var langLink = document.getElementById('langBtn');
  if (langLink) langLink.addEventListener('click', function(){ store.set('lang', langLink.getAttribute('hreflang')); });
  if (!store.get('lang') && root.lang === 'en' && (navigator.language || '').toLowerCase().indexOf('vi') === 0 && langLink) {
    store.set('lang', 'vi');
    location.replace(langLink.href);
  }
  //#endregion

  //#region [ScrollSpy]
  /**
   * <summary>
   * Khi cuộn trang: thanh nav sáng viền dưới (.scrolled) và liên kết của mục đang xem
   * được đánh dấu .on + aria-current. Vệt sáng .spy trượt tới liên kết đó.
   * </summary>
   */
  var nav = document.querySelector('.pnav'), anchors = document.querySelector('.anchors');
  if (nav && anchors) {
    var links = Array.prototype.slice.call(anchors.querySelectorAll('a[href^="#"]'));
    var secs = links.map(function(a){ return document.getElementById(a.getAttribute('href').slice(1)); });
    var spy = document.createElement('span'), cur = -1, ticking = false;
    spy.className = 'spy'; spy.setAttribute('aria-hidden', 'true');
    anchors.appendChild(spy);
    /** <summary>Đặt vệt sáng đúng vị trí và độ rộng của liên kết đang sáng.</summary> */
    var place = function(){
      if (cur < 0) { anchors.classList.remove('has-on'); return; }
      var a = links[cur];
      spy.style.width = a.offsetWidth + 'px';
      spy.style.transform = 'translateX(' + a.offsetLeft + 'px)';
      anchors.classList.add('has-on');
    };
    /** <summary>Tìm mục đang xem: mục cuối cùng có đỉnh đã qua 35% chiều cao màn hình.</summary> */
    var update = function(){
      ticking = false;
      nav.classList.toggle('scrolled', window.scrollY > 8);
      var line = window.innerHeight * .35, idx = -1;
      secs.forEach(function(sec, i){ if (sec && sec.getBoundingClientRect().top <= line) idx = i; });
      if (window.innerHeight + window.scrollY >= root.scrollHeight - 4) idx = secs.length - 1;
      if (idx === cur) return;
      if (cur >= 0) { links[cur].classList.remove('on'); links[cur].removeAttribute('aria-current'); }
      cur = idx;
      if (cur >= 0) { links[cur].classList.add('on'); links[cur].setAttribute('aria-current', 'location'); }
      place();
    };
    window.addEventListener('scroll', function(){ if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', place);
    if (document.fonts) document.fonts.ready.then(place);
    update();
  }
  //#endregion

  //#region [Tilt]
  /**
   * <summary>
   * Thẻ thành tích ([data-tilt]) nghiêng 3D nhẹ theo con trỏ chuột.
   * Bỏ qua trên màn hình cảm ứng và khi người dùng bật "giảm chuyển động".
   * </summary>
   */
  if (window.matchMedia && matchMedia('(hover: hover)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-tilt]'), function(el){
      el.addEventListener('pointermove', function(e){
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        el.style.transform = 'perspective(900px) rotateX(' + (-y * 6) + 'deg) rotateY(' + (x * 8) + 'deg) translateY(-4px)';
      });
      el.addEventListener('pointerleave', function(){ el.style.transform = ''; });
    });
  }
  //#endregion
})();

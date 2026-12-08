/* Stars, dark mode and language preference. © Lyra Everlyn – code MIT. */
(function(){
  var b = document.body, root = document.documentElement;
  var store = {get:function(k){try{return localStorage.getItem(k)}catch(e){return null}},
               set:function(k,v){try{localStorage.setItem(k,v)}catch(e){}}};

  var s = document.getElementById('stars');
  if (s) for (var i=0;i<46;i++){ var d=document.createElement('i'); d.style.left=Math.random()*100+'%'; d.style.top=Math.random()*100+'%'; d.style.animationDelay=(Math.random()*3.2)+'s'; s.appendChild(d); }

  var themeBtn = document.getElementById('themeBtn'), themeIc = themeBtn.querySelector('i');
  function setTheme(dark){ b.classList.toggle('dark',dark); themeIc.className = dark?'fa-solid fa-sun':'fa-solid fa-moon'; store.set('theme',dark?'dark':'light'); }
  var t = store.get('theme');
  setTheme(t ? t==='dark' : !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches));
  themeBtn.onclick = function(){ setTheme(!b.classList.contains('dark')); };

  /* Language: each language has its own URL (/ and /vi/). Remember the choice. */
  var lang = root.lang;
  var langLink = document.getElementById('langBtn');
  if (langLink) langLink.addEventListener('click', function(){ store.set('lang', langLink.getAttribute('hreflang')); });
  var pref = store.get('lang');
  if (!pref && lang === 'en' && (navigator.language||'').toLowerCase().indexOf('vi') === 0 && langLink) {
    store.set('lang','vi'); location.replace(langLink.href);
  }
})();

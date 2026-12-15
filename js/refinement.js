/* Presentation-only enhancements. No RSVP/network/database logic is replaced. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var nodes = Array.from(document.querySelectorAll('.photo-reveal, .motion-copy'));
  if ('IntersectionObserver' in window && !reduced.matches) {
    root.classList.add('motion-ready');
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-seen');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: .08, rootMargin: '0px 0px -4% 0px' });
    nodes.forEach(function (node) { observer.observe(node); });
    var onReduction = function (event) {
      if (event.matches) { root.classList.remove('motion-ready'); observer.disconnect(); }
    };
    if (reduced.addEventListener) reduced.addEventListener('change', onReduction);
  }

  /* A full-image view preserves the complete dress, hands and photographic frame. */
  var dialog = document.querySelector('.photo-viewer');
  var viewerImage = dialog && dialog.querySelector('.photo-viewer__img');
  var caption = dialog && dialog.querySelector('.photo-viewer__caption');
  var opener = null;
  if (dialog && typeof dialog.showModal === 'function') {
    document.querySelectorAll('[data-photo-open]').forEach(function (button) {
      button.addEventListener('click', function () {
        var image = button.querySelector('img');
        if (!image) return;
        opener = button;
        viewerImage.src = image.getAttribute('data-full-src') || image.currentSrc || image.src;
        viewerImage.alt = image.alt;
        caption.textContent = root.dataset.lang === 'zh' ? '\u8f7b\u89e6\u53f3\u4e0a\u89d2\u5173\u95ed\uff0c\u7ee7\u7eed\u9605\u8bfb' : '\u53f3\u4e0a\u306e \u00d7 \u3067\u9589\u3058\u3089\u308c\u307e\u3059';
        dialog.showModal(); root.classList.add('has-photo-open');
      });
    });
    dialog.querySelector('.photo-viewer__close').addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', function () {
      root.classList.remove('has-photo-open');
      if (opener && opener.focus) opener.focus({ preventScroll: true });
    });
  }
  function localizeLabels() {
    var zh = root.dataset.lang === 'zh';
    document.querySelectorAll('[data-photo-open]').forEach(function (el) {
      el.setAttribute('aria-label', zh ? '\u67e5\u770b\u5b8c\u6574\u7167\u7247' : '\u5199\u771f\u3092\u5927\u304d\u304f\u898b\u308b');
    });
    if (dialog) {
      dialog.setAttribute('aria-label', zh ? '\u5b8c\u6574\u7167\u7247' : '\u5199\u771f');
      dialog.querySelector('.photo-viewer__close').setAttribute('aria-label', zh ? '\u5173\u95ed\u7167\u7247' : '\u5199\u771f\u3092\u9589\u3058\u308b');
    }
  }
  localizeLabels();
  new MutationObserver(localizeLabels).observe(root,{attributes:true,attributeFilter:['data-lang']});

  /* Soft start only after the original explicit opening/music control permits playback. */
  var audio = document.querySelector('.js-audio');
  if (audio) {
    var raf = 0, target = .35;
    audio.volume = target;
    audio.addEventListener('play', function () {
      cancelAnimationFrame(raf);
      var began = performance.now();
      try { audio.volume = 0; } catch (e) { return; }
      function fade(now) {
        if (audio.paused) return;
        var t = Math.min((now - began) / 1100, 1);
        try { audio.volume = target * t; } catch (e) { return; }
        if (t < 1) raf = requestAnimationFrame(fade);
      }
      raf = requestAnimationFrame(fade);
    });
    audio.addEventListener('pause', function () { cancelAnimationFrame(raf); });
  }
})();

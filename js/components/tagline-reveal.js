(function (global) {
  'use strict';

  var Axioma = global.Axioma = global.Axioma || {};

  Axioma.initTaglineReveal = function initTaglineReveal() {
    var taglineEl = document.querySelector('[data-tagline-reveal]');
    if (!taglineEl) return;

    var prefersReduced = global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var words = taglineEl.textContent.trim().split(/\s+/);
    taglineEl.textContent = '';

    var spans = words.map(function (w) {
      var sp = document.createElement('span');
      sp.className = 'tagline-word' + (prefersReduced ? ' is-lit' : '');
      sp.textContent = w;
      taglineEl.appendChild(sp);
      return sp;
    });

    if (prefersReduced) return;

    var ticking = false;
    function updateTagline() {
      ticking = false;
      var rect = taglineEl.getBoundingClientRect();
      var vh = global.innerHeight || 900;
      var progress = Math.min(1, Math.max(0, (vh * 0.84 - rect.top) / (rect.height + vh * 0.24)));
      var count = Math.round(progress * spans.length);
      spans.forEach(function (sp, idx) {
        sp.classList.toggle('is-lit', idx < count);
      });
    }

    global.addEventListener('scroll', function () {
      if (!ticking) {
        ticking = true;
        global.requestAnimationFrame(updateTagline);
      }
    }, { passive: true });

    updateTagline();
  };
})(window);

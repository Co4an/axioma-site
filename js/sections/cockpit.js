(function (global) {
  'use strict';

  var Axioma = global.Axioma = global.Axioma || {};

  Axioma.initCockpit = function initCockpit() {
    var cTabs = document.querySelectorAll('[data-ctab]');
    var cPanes = {
      pulse: document.getElementById('ef-pulse'),
      covenants: document.getElementById('ef-covenants'),
      discipline: document.getElementById('ef-discipline'),
      scenario: document.getElementById('ef-scenario'),
      dispatch: document.getElementById('ef-dispatch')
    };

    cTabs.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-ctab');
        cTabs.forEach(function (b) {
          var active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        Object.keys(cPanes).forEach(function (k) {
          if (cPanes[k]) cPanes[k].classList.toggle('is-active', k === key);
        });
      });
    });

    document.querySelectorAll('.ef-dispatch-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        btn.classList.add('is-done');
        btn.textContent = '✓ Передано в контур';
      });
    });
  };
})(window);

(function (global) {
  'use strict';

  var Axioma = global.Axioma = global.Axioma || {};

  Axioma.initEnclave = function initEnclave(catalog) {
    var arcData = catalog.arcData;
    var arcBtns = document.querySelectorAll('[data-arc]');

    arcBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-arc');
        var info = arcData[key];
        if (!info) return;

        arcBtns.forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });

        document.getElementById('arc-kicker').textContent = info.kicker;
        document.getElementById('arc-title').textContent = info.title;
        document.getElementById('arc-desc').textContent = info.desc;
      });
    });
  };
})(window);

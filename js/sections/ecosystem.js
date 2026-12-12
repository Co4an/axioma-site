(function (global) {
  'use strict';

  var Axioma = global.Axioma = global.Axioma || {};

  Axioma.initEcosystem = function initEcosystem(catalog) {
    var modulesData = catalog.modulesData;
    var industryNotes = catalog.industryNotes;

    var pyramidCards = document.querySelectorAll('.pyramid-card');
    pyramidCards.forEach(function (card) {
      function activate() {
        var key = card.getAttribute('data-module');
        var info = modulesData[key];
        if (!info) return;

        pyramidCards.forEach(function (c) {
          var active = c === card;
          c.classList.toggle('is-active', active);
          c.setAttribute('aria-selected', active ? 'true' : 'false');
        });

        document.getElementById('mod-kicker').textContent = info.kicker;
        document.getElementById('mod-title').textContent = info.title;
        document.getElementById('mod-desc').textContent = info.desc;
        document.getElementById('mod-metric').innerHTML = info.metric;
        var pdfLink = document.getElementById('mod-pdf');
        if (pdfLink) pdfLink.href = info.pdf;
      }

      card.addEventListener('click', activate);
      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activate();
        }
      });
    });

    var indBtns = document.querySelectorAll('.industry-btn');
    var indNoteEl = document.getElementById('industry-note');
    indBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-ind');
        indBtns.forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
        if (indNoteEl && industryNotes[key]) {
          indNoteEl.innerHTML = industryNotes[key];
        }
      });
    });
  };
})(window);

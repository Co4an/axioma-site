(function (global) {
  'use strict';

  var Axioma = global.Axioma = global.Axioma || {};

  function escapeHtml(str) {
    return global.AXIOMA_BLOCKS
      ? global.AXIOMA_BLOCKS.escapeHtml(str)
      : String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  Axioma.initKnowledgeIndex = function initKnowledgeIndex(content, readerModal) {
    var kbGrid = document.getElementById('kb-grid');
    var kbTabs = document.querySelectorAll('[data-kb]');

    function renderKb(group) {
      if (!kbGrid) return;
      var list = (content.articles || []).filter(function (a) { return a.group === group; });
      kbGrid.innerHTML = list.map(function (a) {
        return '<article class="kb-card" data-read-card="' + escapeHtml(a.slug) + '" tabindex="0" role="button">' +
          '<div>' +
            '<div class="tabular" style="font-size:0.76rem; color:var(--text-muted); margin-bottom:8px;">' + escapeHtml(a.groupLabel) + (a.date ? ' · ' + escapeHtml(a.date) : '') + '</div>' +
            '<h3 class="kb-card-title">' + escapeHtml(a.title) + '</h3>' +
            '<p class="kb-card-summary" style="margin-top:8px;">' + escapeHtml(a.summary) + '</p>' +
          '</div>' +
          '<div class="kb-card-foot">' +
            '<span class="tabular">' + escapeHtml(a.readTime || '') + '</span>' +
            '<div style="display:flex; gap:12px; align-items:center;">' +
              '<button type="button" class="pill-btn pill-outline" style="min-height:38px; padding:6px 16px; font-size:0.82rem;" data-read-slug="' + escapeHtml(a.slug) + '">Читать полностью</button>' +
            '</div>' +
          '</div>' +
        '</article>';
      }).join('');

      kbGrid.querySelectorAll('.kb-card[data-read-card]').forEach(function (card) {
        function openArt() {
          var slug = card.getAttribute('data-read-card');
          var art = (content.articles || []).find(function (a) { return a.slug === slug; });
          if (art && readerModal) readerModal.open(art, 'article');
        }
        card.addEventListener('click', openArt);
        card.addEventListener('keydown', function (e) {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          if (e.target.closest('button')) return;
          e.preventDefault();
          openArt();
        });
      });
    }

    kbTabs.forEach(function (btn) {
      btn.addEventListener('click', function () {
        kbTabs.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        renderKb(btn.getAttribute('data-kb'));
      });
    });

    renderKb('blog');
  };
})(window);

(function (global) {
  'use strict';

  var Axioma = global.Axioma = global.Axioma || {};

  Axioma.createReaderModal = function createReaderModal(content) {
    var readerBackdrop = document.getElementById('reader-backdrop');
    var readerClose = document.getElementById('reader-close');
    var readerBody = document.getElementById('reader-body');
    var readerCta = document.getElementById('reader-cta');
    var lastTrigger = null;

    function openReader(item, mode) {
      if (!readerBackdrop || !item) return;
      lastTrigger = document.activeElement;

      var kind = mode === true ? 'case' : (mode === false ? 'article' : (mode || item.kind || 'article'));
      var isCase = kind === 'case';
      var isExternalOnly = kind === 'service' || kind === 'product';

      document.getElementById('reader-badge').textContent = isCase ? item.kind : item.groupLabel;
      document.getElementById('reader-meta').textContent = isCase
        ? item.industry
        : (isExternalOnly ? item.meta : ([item.date, item.readTime].filter(Boolean).join(' · ')));
      document.getElementById('reader-title').textContent = item.title;

      readerBody.innerHTML = global.AXIOMA_BLOCKS
        ? global.AXIOMA_BLOCKS.renderBlocksHTML(item.blocks, { content: content, currentSlug: item.slug })
        : '';

      var fullLink = document.getElementById('reader-full-link');
      if (fullLink) {
        if (isExternalOnly) {
          fullLink.href = 'https://axioma-ai.ru' + (item.url || '/');
          fullLink.target = '_blank';
          fullLink.rel = 'noopener noreferrer';
          fullLink.textContent = 'Открыть на axioma-ai.ru ↗';
        } else {
          fullLink.href = './articles.html#' + (isCase ? 'case=' : 'article=') + encodeURIComponent(item.slug);
          fullLink.removeAttribute('target');
          fullLink.removeAttribute('rel');
          fullLink.textContent = 'Открыть на отдельной странице →';
        }
      }

      var dlg = readerBackdrop.querySelector('.reader-dialog');
      if (dlg) dlg.scrollTop = 0;
      readerBackdrop.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      if (readerClose) readerClose.focus();
    }

    function closeReader() {
      if (!readerBackdrop || !readerBackdrop.classList.contains('is-open')) return;
      readerBackdrop.classList.remove('is-open');
      document.body.style.overflow = '';
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
    }

    if (readerBody) {
      readerBody.addEventListener('click', function (e) {
        var link = e.target.closest('a[data-internal-slug]');
        if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        var slug = link.getAttribute('data-internal-slug');
        var hit = global.AXIOMA_BLOCKS && global.AXIOMA_BLOCKS.findBySlug(content, slug);
        if (hit) {
          e.preventDefault();
          openReader(hit.item, hit.mode);
        }
      });
    }

    if (readerClose) readerClose.addEventListener('click', closeReader);
    if (readerBackdrop) {
      readerBackdrop.addEventListener('click', function (e) {
        if (e.target === readerBackdrop) closeReader();
      });
    }
    if (readerCta) readerCta.addEventListener('click', closeReader);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeReader();
    });

    return {
      open: openReader,
      close: closeReader
    };
  };
})(window);

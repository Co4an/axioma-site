(function (global) {
  'use strict';

  var Axioma = global.Axioma = global.Axioma || {};

  function escapeHtml(str) {
    return global.AXIOMA_BLOCKS
      ? global.AXIOMA_BLOCKS.escapeHtml(str)
      : String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  Axioma.initServicesAndCases = function initServicesAndCases(catalog, content, readerModal) {
    var servicesCatalog = catalog.servicesCatalog;
    var servicesContainer = document.getElementById('services-container');

    function renderServices(group) {
      if (!servicesContainer) return;
      var list = servicesCatalog[group] || servicesCatalog.diag;
      servicesContainer.innerHTML = list.map(function (s) {
        return '<article class="service-card" data-service-slug="' + escapeHtml(s.slug) + '" tabindex="0" role="button">' +
          '<div><h3 style="font-size: 1.12rem; font-weight: 500; color: #000; margin-bottom: 8px;">' + escapeHtml(s.title) + '</h3>' +
          '<p style="font-size: 0.88rem; line-height: 1.55;">' + escapeHtml(s.desc) + '</p></div>' +
          '<div class="service-card-foot">' +
            '<span class="tabular" style="font-size: 0.78rem; color: var(--text-muted);">' + escapeHtml(s.meta) + '</span>' +
            '<span class="service-more">Подробнее →</span>' +
          '</div>' +
        '</article>';
      }).join('');
    }
    renderServices('diag');

    function openServiceSlug(slug) {
      var srv = global.AXIOMA_BLOCKS && global.AXIOMA_BLOCKS.getService(content, slug);
      if (srv && readerModal) readerModal.open(srv, 'service');
    }

    if (servicesContainer) {
      servicesContainer.addEventListener('click', function (e) {
        var card = e.target.closest('.service-card[data-service-slug]');
        if (!card) return;
        openServiceSlug(card.getAttribute('data-service-slug'));
      });
      servicesContainer.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        var card = e.target.closest('.service-card[data-service-slug]');
        if (!card) return;
        e.preventDefault();
        openServiceSlug(card.getAttribute('data-service-slug'));
      });
    }

    document.querySelectorAll('.catalog-item[data-product]').forEach(function (card) {
      function openProd() {
        var prd = global.AXIOMA_BLOCKS && global.AXIOMA_BLOCKS.getProduct(content, card.getAttribute('data-product'));
        if (prd && readerModal) readerModal.open(prd, 'product');
      }
      card.addEventListener('click', function (e) {
        if (e.target.closest('a')) return;
        openProd();
      });
      card.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        if (e.target.closest('a')) return;
        e.preventDefault();
        openProd();
      });
    });

    document.querySelectorAll('.service-tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.service-tab-btn').forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
        renderServices(btn.getAttribute('data-sgroup'));
      });
    });

    /* Case studies switcher + modal trigger */
    var currentCaseSlug = 'owner-radar';
    var caseTabs = document.querySelectorAll('[data-case]');
    var openCaseBtn = document.getElementById('open-case-btn');

    function selectCase(slug) {
      var found = (content.cases || []).find(function (c) { return c.slug === slug; });
      if (!found) return;
      currentCaseSlug = slug;
      caseTabs.forEach(function (t) {
        t.classList.toggle('is-active', t.getAttribute('data-case') === slug);
      });
      document.getElementById('case-kind').textContent = found.kind + ' · ' + found.industry;
      document.getElementById('case-head').textContent = found.title;
      document.getElementById('case-k1-label').textContent = found.k1Label;
      document.getElementById('case-k1-val').textContent = found.k1Val;
      document.getElementById('case-k2-label').textContent = found.k2Label;
      document.getElementById('case-k2-val').textContent = found.k2Val;
      document.getElementById('case-copy').textContent = found.summary;
    }

    caseTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        selectCase(tab.getAttribute('data-case'));
      });
    });

    if (openCaseBtn) {
      openCaseBtn.addEventListener('click', function () {
        var found = (content.cases || []).find(function (c) { return c.slug === currentCaseSlug; });
        if (found && readerModal) readerModal.open(found, 'case');
      });
    }
  };
})(window);

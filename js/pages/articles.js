(function (global) {
  'use strict';

  function bootArticles() {
    var Axioma = global.Axioma || {};
    var navCtrl = Axioma.initLiquidGlassNav
      ? Axioma.initLiquidGlassNav({ staticActiveTarget: 'knowledge' })
      : null;

    var C = global.AXIOMA_CONTENT || { articles: [], cases: [] };
    var allItems = (C.articles || []).map(function (a) {
      return Object.assign({}, a, { isCase: false });
    }).concat((C.cases || []).map(function (c) {
      return {
        slug: c.slug,
        url: c.url,
        group: 'cases',
        groupLabel: c.kind,
        author: c.industry,
        date: c.k1Val + ' · ' + c.k2Val,
        readTime: 'Кейс',
        k1Label: c.k1Label,
        k1Val: c.k1Val,
        k2Label: c.k2Label,
        k2Val: c.k2Val,
        title: c.title,
        summary: c.summary,
        blocks: c.blocks,
        isCase: true
      };
    }));

    var catalogView = document.getElementById('portal-catalog-view');
    var articleView = document.getElementById('portal-article-view');
    var readProgress = document.getElementById('kb-read-progress');
    var searchInput = document.getElementById('portal-search');
    var searchClear = document.getElementById('portal-search-clear');
    var gridEl = document.getElementById('portal-grid');
    var countEl = document.getElementById('portal-count');

    var currentGroup = 'all';
    var currentQuery = '';
    var currentSlug = '';
    var tocHeadings = [];

    function escapeHtml(str) {
      return global.AXIOMA_BLOCKS
        ? global.AXIOMA_BLOCKS.escapeHtml(str)
        : String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function parseHashSlug() {
      if (!location.hash) return '';
      var m = location.hash.match(/(?:article|case|service|product)=([^&]+)/);
      return m ? decodeURIComponent(m[1]) : '';
    }

    function resolveItemBySlug(slug) {
      if (!slug) return null;
      var found = allItems.find(function (i) { return i.slug === slug; });
      if (found) {
        return { item: found, mode: found.isCase ? 'case' : 'article' };
      }
      if (global.AXIOMA_BLOCKS) {
        var hit = global.AXIOMA_BLOCKS.findBySlug(C, slug);
        if (hit) return hit;
      }
      return null;
    }

    function buildCardHTML(item) {
      if (item.isCase) {
        return '' +
          '<article class="kb-mag-card is-case" data-slug="' + escapeHtml(item.slug) + '" tabindex="0" role="button">' +
            '<div>' +
              '<div class="kb-mag-top">' +
                '<span class="kb-mag-badge">' + escapeHtml(item.groupLabel) + '</span>' +
                '<span class="kb-mag-date tabular">' + escapeHtml(item.author || '') + '</span>' +
              '</div>' +
              '<div class="kb-mag-case-metric tabular">' + escapeHtml(item.k1Val || '') + '</div>' +
              '<h3 class="kb-mag-title">' + escapeHtml(item.title) + '</h3>' +
              '<p class="kb-mag-summary">' + escapeHtml(item.summary || '') + '</p>' +
            '</div>' +
            '<div class="kb-mag-foot">' +
              '<span class="tabular">' + escapeHtml(item.k2Val || '') + '</span>' +
              '<span class="kb-mag-cta">Открыть кейс →</span>' +
            '</div>' +
          '</article>';
      }

      return '' +
        '<article class="kb-mag-card" data-slug="' + escapeHtml(item.slug) + '" tabindex="0" role="button">' +
          '<div>' +
            '<div class="kb-mag-top">' +
              '<span class="kb-mag-badge">' + escapeHtml(item.groupLabel) + '</span>' +
              '<span class="kb-mag-date tabular">' + escapeHtml(item.date || '') + '</span>' +
            '</div>' +
            '<h3 class="kb-mag-title">' + escapeHtml(item.title) + '</h3>' +
            '<p class="kb-mag-summary">' + escapeHtml(item.summary || '') + '</p>' +
          '</div>' +
          '<div class="kb-mag-foot">' +
            '<span class="tabular" style="color:var(--text-muted);">' + escapeHtml(item.readTime || 'Материал') + '</span>' +
            '<span class="kb-mag-cta">Читать →</span>' +
          '</div>' +
        '</article>';
    }

    function bindCardClicks(container) {
      if (!container) return;
      container.querySelectorAll('[data-slug]').forEach(function (card) {
        function open() {
          openItemBySlug(card.getAttribute('data-slug'), true);
        }
        card.addEventListener('click', open);
        card.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            open();
          }
        });
      });
    }

    function renderHero() {
      var feat = allItems.find(function (i) { return i.slug === 'zashchita-ot-fz-420-za-4-minuty'; }) || allItems[0];
      var pickCase = allItems.find(function (i) { return i.slug === 'owner-radar'; }) || allItems.find(function (i) { return i.isCase; });
      var pickLaw = allItems.find(function (i) { return i.slug === '152fz-checklist'; }) || allItems[1];

      if (feat) {
        document.getElementById('hero-feat-badge').textContent = 'Выбор редакции · ' + feat.groupLabel + (feat.date ? ' · ' + feat.date : '');
        var featTitle = document.getElementById('hero-feat-title');
        featTitle.textContent = feat.title;
        document.getElementById('hero-feat-summary').textContent = feat.summary;
        var openFeat = function () { openItemBySlug(feat.slug, true); };
        document.getElementById('hero-feat-btn').onclick = openFeat;
        featTitle.onclick = openFeat;
        featTitle.onkeydown = function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openFeat();
          }
        };
      }

      var picksEl = document.getElementById('hero-picks');
      var picks = [pickCase, pickLaw].filter(Boolean);
      picksEl.innerHTML = picks.map(function (p) {
        var rightMeta = p.isCase ? (p.k1Val + ' · ' + p.k2Val) : (p.readTime || p.date || '');
        return '' +
          '<button type="button" class="kb-hero-pick" data-slug="' + escapeHtml(p.slug) + '">' +
            '<div class="kb-hero-pick-meta tabular">' +
              '<span>' + escapeHtml(p.groupLabel) + '</span>' +
              '<span>' + escapeHtml(rightMeta) + '</span>' +
            '</div>' +
            '<div class="kb-hero-pick-title">' + escapeHtml(p.title) + '</div>' +
          '</button>';
      }).join('');
      bindCardClicks(picksEl);
    }

    function getFilteredItems() {
      var q = currentQuery.toLowerCase();
      return allItems.filter(function (item) {
        var groupMatch = currentGroup === 'all' || item.group === currentGroup;
        if (!groupMatch) return false;
        if (!q) return true;
        return (item.title + ' ' + (item.summary || '') + ' ' + item.groupLabel).toLowerCase().includes(q);
      });
    }

    function renderGrid() {
      var filtered = getFilteredItems();
      if (countEl) {
        countEl.textContent = 'Показано ' + filtered.length + ' из ' + allItems.length + ' материалов';
      }

      if (!filtered.length) {
        gridEl.innerHTML = '' +
          '<div class="kb-empty">' +
            '<p style="margin-bottom:14px; color:var(--neutral-black); font-weight:500;">По запросу «' + escapeHtml(currentQuery) + '» материалы не найдены.</p>' +
            '<button type="button" class="pill-btn pill-black" id="kb-reset-btn">Сбросить фильтр и поиск</button>' +
          '</div>';
        var resetBtn = document.getElementById('kb-reset-btn');
        if (resetBtn) {
          resetBtn.addEventListener('click', function () {
            currentGroup = 'all';
            currentQuery = '';
            if (searchInput) searchInput.value = '';
            if (searchClear) searchClear.hidden = true;
            syncFilterUI();
            renderGrid();
          });
        }
        return;
      }

      gridEl.innerHTML = filtered.map(buildCardHTML).join('');
      bindCardClicks(gridEl);
    }

    function syncFilterUI() {
      document.querySelectorAll('[data-group]').forEach(function (btn) {
        btn.classList.toggle('is-active', btn.getAttribute('data-group') === currentGroup);
      });
    }

    function renderTOC() {
      var tocWrap = document.getElementById('pr-toc-wrap');
      var tocList = document.getElementById('pr-toc-list');
      var bodyEl = document.getElementById('pr-body');
      var h2s = Array.from(bodyEl.querySelectorAll('h2'));
      tocHeadings = [];

      if (h2s.length < 2) {
        tocWrap.hidden = true;
        tocList.innerHTML = '';
        return;
      }

      tocWrap.hidden = false;
      tocList.innerHTML = h2s.map(function (h, idx) {
        var id = 'sec-' + idx;
        h.id = id;
        tocHeadings.push(h);
        return '<li><a href="#' + id + '" class="kb-toc-link' + (idx === 0 ? ' is-active' : '') + '" data-toc-id="' + id + '">' + escapeHtml(h.textContent) + '</a></li>';
      }).join('');

      tocList.querySelectorAll('.kb-toc-link').forEach(function (a) {
        a.addEventListener('click', function (e) {
          e.preventDefault();
          var target = document.getElementById(a.getAttribute('data-toc-id'));
          if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        });
      });
    }

    function renderRelated(item) {
      var sameGroup = allItems.filter(function (i) {
        return i.slug !== item.slug && i.group === item.group;
      });
      var others = allItems.filter(function (i) {
        return i.slug !== item.slug && i.group !== item.group;
      });
      var picked = sameGroup.concat(others).slice(0, 3);
      var relatedGrid = document.getElementById('pr-related-grid');
      relatedGrid.innerHTML = picked.map(buildCardHTML).join('');
      bindCardClicks(relatedGrid);
    }

    function showCatalogView(clearHash) {
      currentSlug = '';
      articleView.hidden = true;
      catalogView.hidden = false;
      if (readProgress) {
        readProgress.classList.remove('is-active');
        readProgress.style.transform = 'scaleX(0)';
      }

      if (clearHash && location.hash) {
        try {
          history.pushState(null, '', location.pathname + location.search);
        } catch (err) {
          location.hash = '';
        }
      }

      global.scrollTo({ top: 0, behavior: 'instant' });
      if (navCtrl) navCtrl.refresh();
    }

    function showArticleView(item, mode, updateHash) {
      currentSlug = item.slug;
      var isCase = mode === 'case' || item.isCase;
      var isExt = mode === 'service' || mode === 'product';

      document.getElementById('pr-badge').textContent = item.groupLabel || 'Материал';
      document.getElementById('pr-meta').textContent = isExt
        ? (item.meta || '')
        : [item.author, item.date, item.readTime].filter(Boolean).join(' · ');
      document.getElementById('pr-title').textContent = item.title;

      var summaryEl = document.getElementById('pr-summary');
      if (item.summary) {
        summaryEl.textContent = item.summary;
        summaryEl.hidden = false;
      } else {
        summaryEl.textContent = '';
        summaryEl.hidden = true;
      }

      var kpiWrap = document.getElementById('pr-case-kpis');
      if (isCase && item.k1Val && item.k2Val) {
        document.getElementById('pr-k1-label').textContent = item.k1Label || '';
        document.getElementById('pr-k1-val').textContent = item.k1Val || '';
        document.getElementById('pr-k2-label').textContent = item.k2Label || '';
        document.getElementById('pr-k2-val').textContent = item.k2Val || '';
        kpiWrap.hidden = false;
      } else {
        kpiWrap.hidden = true;
      }

      document.getElementById('pr-body').innerHTML = global.AXIOMA_BLOCKS
        ? global.AXIOMA_BLOCKS.renderBlocksHTML(item.blocks, { content: C, currentSlug: item.slug })
        : '';
      document.getElementById('pr-source-link').href = 'https://axioma-ai.ru' + (item.url || '/');

      catalogView.hidden = true;
      articleView.hidden = false;

      renderTOC();
      renderRelated(item);

      if (updateHash) {
        var targetHash = '#' + (mode || 'article') + '=' + encodeURIComponent(item.slug);
        if (location.hash !== targetHash) {
          location.hash = targetHash;
        }
      }

      global.scrollTo({ top: 0, behavior: 'instant' });
      updateReadingChrome();
      if (navCtrl) navCtrl.refresh();
    }

    function openItemBySlug(slug, updateHash) {
      var hit = resolveItemBySlug(slug);
      if (!hit) return;
      showArticleView(hit.item, hit.mode, updateHash);
    }

    function updateReadingChrome() {
      if (articleView.hidden) return;
      var maxScroll = Math.max(1, document.documentElement.scrollHeight - global.innerHeight);
      var pct = Math.min(1, Math.max(0, global.scrollY / maxScroll));
      if (readProgress) {
        readProgress.classList.add('is-active');
        readProgress.style.transform = 'scaleX(' + pct.toFixed(4) + ')';
      }

      if (tocHeadings.length) {
        var activeId = tocHeadings[0].id;
        tocHeadings.forEach(function (h) {
          if (h.getBoundingClientRect().top <= 140) {
            activeId = h.id;
          }
        });
        document.querySelectorAll('.kb-toc-link').forEach(function (a) {
          a.classList.toggle('is-active', a.getAttribute('data-toc-id') === activeId);
        });
      }
    }

    var readTick = false;
    global.addEventListener('scroll', function () {
      if (articleView.hidden) return;
      if (!readTick) {
        readTick = true;
        global.requestAnimationFrame(function () {
          readTick = false;
          updateReadingChrome();
        });
      }
    }, { passive: true });

    /* Events */
    document.querySelectorAll('[data-group]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        currentGroup = btn.getAttribute('data-group');
        syncFilterUI();
        renderGrid();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', function (e) {
        currentQuery = e.target.value.trim();
        if (searchClear) searchClear.hidden = currentQuery.length === 0;
        renderGrid();
      });
    }

    if (searchClear && searchInput) {
      searchClear.addEventListener('click', function () {
        searchInput.value = '';
        currentQuery = '';
        searchClear.hidden = true;
        renderGrid();
        searchInput.focus();
      });
    }

    var backBtn = document.getElementById('article-back-btn');
    var footBackBtn = document.getElementById('article-foot-back');
    if (backBtn) backBtn.addEventListener('click', function () { showCatalogView(true); });
    if (footBackBtn) footBackBtn.addEventListener('click', function () { showCatalogView(true); });

    /* Clicking "База знаний" in header while reading an article returns cleanly to catalog */
    var navKnowledge = document.querySelector('.lg-link[data-nav-target="knowledge"]');
    if (navKnowledge) {
      navKnowledge.addEventListener('click', function (e) {
        if (!articleView.hidden) {
          e.preventDefault();
          showCatalogView(true);
        }
      });
    }

    var prBody = document.getElementById('pr-body');
    if (prBody) {
      prBody.addEventListener('click', function (e) {
        var link = e.target.closest('a[data-internal-slug]');
        if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        var slug = link.getAttribute('data-internal-slug');
        if (resolveItemBySlug(slug)) {
          e.preventDefault();
          openItemBySlug(slug, true);
        }
      });
    }

    global.addEventListener('hashchange', function () {
      var nextSlug = parseHashSlug();
      if (!nextSlug) {
        if (!articleView.hidden) showCatalogView(false);
        return;
      }
      if (nextSlug !== currentSlug || articleView.hidden) {
        openItemBySlug(nextSlug, false);
      }
    });

    /* Boot */
    renderHero();
    renderGrid();

    var initialSlug = parseHashSlug();
    if (initialSlug && resolveItemBySlug(initialSlug)) {
      openItemBySlug(initialSlug, false);
    } else if (navCtrl) {
      navCtrl.refresh();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootArticles);
  } else {
    bootArticles();
  }
})(window);

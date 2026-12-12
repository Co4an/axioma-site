(function () {
  'use strict';

  const indexCache = new WeakMap();
  const servicesCache = new WeakMap();
  const productsCache = new WeakMap();

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeTitle(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[«»"“”„‟]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function cleanGluedText(str) {
    let s = String(str || '');
    const protect = new Map();
    const keepTokens = [
      'AmoCRM', 'amoCRM', 'RetailCRM', 'Bitrix24', 'Битрикс24',
      'ChatGPT', 'DeepSeek', 'PowerBI', 'OpenAI', 'JavaScript',
      'TypeScript', 'GraphQL', 'PostgreSQL', 'ClickHouse',
      'On-Premise', 'Read-Only', 'ПДн', 'КоАП', '152-ФЗ', '420-ФЗ', '248-ФЗ', '1С'
    ];
    keepTokens.forEach(function (tok, idx) {
      if (s.indexOf(tok) !== -1) {
        const key = '@@KEEP' + idx + '@@';
        protect.set(key, tok);
        s = s.split(tok).join(key);
      }
    });

    s = s
      .replace(/(\d\+)([А-Яа-яЁёA-Za-z])/g, '$1 $2')
      .replace(/(\d%)([А-Яа-яЁёA-Za-z])/g, '$1 $2')
      .replace(/₽([А-Яа-яЁёA-Za-z])/g, '₽ $1')
      .replace(/([а-яё]\.)([а-яё])/g, '$1 — $2')
      .replace(/([а-яё])(\d)/g, '$1 — $2')
      .replace(/(\d)([А-Яа-яЁёA-Za-z])/g, '$1 $2')
      .replace(/([А-ЯЁA-Z]{2,})([а-яё])/g, function (_, upper, lower) {
        if (upper === 'SaaS' || upper === 'IaaS') return upper + lower;
        return upper + ' — ' + lower;
      })
      .replace(/([а-яё])([А-ЯЁA-Z])/g, '$1 — $2')
      .replace(/\s{2,}/g, ' ')
      .trim();

    protect.forEach(function (tok, key) {
      s = s.split(key).join(tok);
    });
    return s;
  }

  function cleanBlocks(blocks) {
    return (blocks || []).map(function (b) {
      if (!b) return b;
      if (b.type === 'ul' || b.type === 'ol') {
        return {
          type: b.type,
          items: (b.items || []).map(cleanGluedText)
        };
      }
      if (b.type === 'p' || b.type === 'h2' || b.type === 'h3' || b.type === 'h4' || b.type === 'quote') {
        return { type: b.type, text: cleanGluedText(b.text) };
      }
      return b;
    });
  }

  function extractSectionFromServices(servicesBlocks, headingPrefix) {
    const list = Array.isArray(servicesBlocks) ? servicesBlocks : [];
    const targetLow = headingPrefix.toLowerCase();
    const startIdx = list.findIndex(function (b) {
      return b && b.type === 'h3' && String(b.text || '').toLowerCase().indexOf(targetLow) === 0;
    });
    if (startIdx === -1) return [];
    const out = [];
    for (let i = startIdx + 1; i < list.length; i++) {
      const b = list[i];
      if (!b) continue;
      if (b.type === 'h2' || b.type === 'h3') break;
      out.push(b);
    }
    return cleanBlocks(out);
  }

  function stripTrailingCta(blocks) {
    const list = Array.isArray(blocks) ? blocks.slice() : [];
    while (list.length) {
      const tail = list[list.length - 1];
      if (
        tail &&
        (tail.type === 'p' || tail.type === 'h2') &&
        /^(Налоговая служба России:|Хотите узнать подробности|Готовы обсудить|Не знаете, с чего начать|Запросить демо|Проверить сайт)/i.test(String(tail.text || '').trim())
      ) {
        list.pop();
        if (list.length && list[list.length - 1].type === 'h2') continue;
      } else {
        break;
      }
    }
    return list;
  }

  function buildServicesMap(content) {
    if (!content || typeof content !== 'object') return new Map();
    if (servicesCache.has(content)) return servicesCache.get(content);

    const raw = content.servicesRaw || {};
    const mainBlocks = (raw['/services'] && raw['/services'].blocks) || [];

    const specs = [
      {
        slug: 'ai-diagnostic',
        title: 'ИИ-диагностика предприятия',
        url: '/services',
        groupLabel: 'Услуга · Диагностика и аналитика',
        meta: '14 дней · 50+ процессов · ROI',
        match: 'ИИ-диагностика предприятия'
      },
      {
        slug: 'competitor-analysis',
        title: 'ИИ-аналитика конкурентов',
        url: '/services',
        groupLabel: 'Услуга · Диагностика и аналитика',
        meta: '72 часа · 5–10 конкурентов · 30+ параметров',
        match: 'ИИ-аналитика конкурентов'
      },
      {
        slug: 'scanner-152fz',
        title: 'Сканер соответствия 152-ФЗ',
        url: '/products/scanner-152fz/cabinet',
        groupLabel: 'Услуга и кабинет · 152-ФЗ',
        meta: '54 модуля · 33 шаблона · РКН № 77-26-527195',
        match: 'Сканер соответствия 152-ФЗ',
        extraRawKey: '/products/scanner-152fz/cabinet',
        extraSource: 'productsRaw',
        extraHeading: 'Модули SaaS-кабинета 152-ФЗ'
      },
      {
        slug: 'site-audit',
        title: 'Оценка эффективности сайта',
        url: '/services',
        groupLabel: 'Услуга · Диагностика и аналитика',
        meta: '24 часа · 100+ параметров аудита',
        match: 'Оценка эффективности сайта'
      },
      {
        slug: 'tax-defense',
        title: 'Налоговое сопровождение (ФНС)',
        url: '/services/tax-defense',
        groupLabel: 'Услуга · Налоговая защита ФНС',
        meta: 'Опыт 20+ лет · Ответ ФНС 5–10 дн.',
        match: 'Налоговое сопровождение',
        extraRawKey: '/services/tax-defense',
        extraSource: 'servicesRaw',
        extraHeading: 'Подробная программа налогового сопровождения'
      },
      {
        slug: 'ai-strategy',
        title: 'Стратегия ИИ-трансформации',
        url: '/services/ai-consulting',
        groupLabel: 'Услуга · Стратегия и проектирование',
        meta: '21 день · Дорожная карта на 12–24 мес.',
        match: 'Стратегия ИИ-трансформации',
        extraRawKey: '/services/ai-consulting',
        extraSource: 'servicesRaw',
        extraHeading: 'Методология ИИ-консалтинга'
      },
      {
        slug: 'management-systems',
        title: 'Системы управления (BI и Радар)',
        url: '/services/ai-analytics',
        groupLabel: 'Услуга · Системы управления',
        meta: '+73% прибыль (кейс) · 60 сек вместо 3–4 дней',
        match: 'Системы управления',
        extraRawKey: '/services/ai-analytics',
        extraSource: 'servicesRaw',
        extraHeading: 'Архитектура ИИ-аналитики'
      },
      {
        slug: 'process-automation',
        title: 'Автоматизация процессов (RPA и агенты)',
        url: '/services/ai-integration',
        groupLabel: 'Услуга · Внедрение и автоматизация',
        meta: '1С, CRM, ERP · 24/7 без перерывов',
        match: 'Автоматизация процессов',
        extraRawKey: '/services/ai-integration',
        extraSource: 'servicesRaw',
        extraHeading: 'Этапы внедрения ИИ на предприятии'
      },
      {
        slug: 'ai-on-premise',
        title: 'ИИ в контуре заказчика (On-Premise)',
        url: '/services/ai-integration',
        groupLabel: 'Услуга · Закрытый контур РФ',
        meta: '0 внешних API · На серверах заказчика',
        match: 'ИИ в контуре заказчика',
        extraRawKey: '/services/ai-integration',
        extraSource: 'servicesRaw',
        extraHeading: 'Цикл внедрения в закрытом контуре'
      }
    ];

    const map = new Map();
    specs.forEach(function (spec) {
      let blocks = extractSectionFromServices(mainBlocks, spec.match);
      if (spec.extraRawKey) {
        const container = content[spec.extraSource || 'servicesRaw'] || {};
        const sub = container[spec.extraRawKey];
        if (sub && Array.isArray(sub.blocks) && sub.blocks.length) {
          let subBlocks = sub.blocks.slice();
          if (spec.slug === 'tax-defense') {
            const chartStart = subBlocks.findIndex(function (b) {
              return b && b.type === 'h3' && String(b.text || '').indexOf('Доля суммы требований') === 0;
            });
            const chartEnd = subBlocks.findIndex(function (b) {
              return b && b.type === 'p' && String(b.text || '').indexOf('+13% за 2025 год') === 0;
            });
            if (chartStart !== -1 && chartEnd >= chartStart) {
              subBlocks.splice(chartStart, chartEnd - chartStart + 1, {
                type: 'kpi',
                items: [
                  '89,8% — доли суммы требований суды разрешили в пользу ФНС (2025; было 84,7%)',
                  '98% — выездных проверок организаций выявили нарушения (2024–2025)',
                  '94 / 120 млн ₽ — средние доначисления на 1 проверку по РФ и Москве (2025)',
                  '5 068 (+13%) — выездных проверок организаций за 2025 год'
                ]
              });
            }
          }
          if (blocks.length && spec.extraHeading) {
            blocks.push({ type: 'h2', text: spec.extraHeading });
          }
          blocks = blocks.concat(subBlocks);
        }
      }
      blocks = stripTrailingCta(blocks);
      map.set(spec.slug, {
        kind: 'service',
        slug: spec.slug,
        url: spec.url,
        groupLabel: spec.groupLabel,
        meta: spec.meta,
        title: spec.title,
        blocks: blocks
      });
    });

    servicesCache.set(content, map);
    return map;
  }

  function buildProductsMap(content) {
    if (!content || typeof content !== 'object') return new Map();
    if (productsCache.has(content)) return productsCache.get(content);

    const praw = content.productsRaw || {};
    const sraw = content.servicesRaw || {};
    const mainServices = (sraw['/services'] && sraw['/services'].blocks) || [];

    const specs = [
      {
        slug: 'owners-radar',
        rawKey: '/products/owners-radar',
        title: '«Радар управления» (Owner’s Radar)',
        groupLabel: 'Продукт · Live · 11 модулей',
        meta: 'Ответ за 60 сек · Кейс +73% прибыли'
      },
      {
        slug: 'digital-board',
        rawKey: '/products/digital-board',
        title: 'Цифровой совет директоров',
        groupLabel: 'Продукт · Live · 8 агентов',
        meta: 'Обследование 3–4 нед. · Без найма в штат'
      },
      {
        slug: 'axioma-law',
        rawKey: '/products/axioma-law',
        title: 'AXIOMA LAW — ИИ-юрист без выдуманных норм',
        groupLabel: 'Продукт · Бета · 7 юрисдикций',
        meta: '92,2% точность цитирования · 5-канальный консенсус'
      },
      {
        slug: 'axioma-contract-analytics',
        rawKey: '/products/axioma-contract-analytics',
        title: 'AXIOMA Контракт-Аналитика (LAW Corp)',
        groupLabel: 'Продукт · Свидетельство № 2026667934',
        meta: '12 факторов риска · Протокол разногласий в Word'
      },
      {
        slug: 'axioma-confer',
        rawKey: '/products/axioma-confer',
        title: 'AXIOMA Confer — совещания и переговоры',
        groupLabel: 'Продукт · Бета · Локально',
        meta: '10 поведенческих шкал · 98–100% достоверность цитат'
      },
      {
        slug: 'scanner-152fz-box',
        url: '/products/scanner-152fz',
        title: 'Сканер 152-ФЗ (Коробочная версия Air-Gap)',
        groupLabel: 'Продукт · Box · Ed25519',
        meta: '82 проверки в 64 модулях · Без интернета',
        customBlocks: extractSectionFromServices(mainServices, 'Сканер соответствия 152-ФЗ')
          .concat([{ type: 'h2', text: 'Материалы справочника 152-ФЗ' }])
          .concat((praw['/152fz'] && praw['/152fz'].blocks) || [])
      },
      {
        slug: 'scanner-152fz-cabinet',
        rawKey: '/products/scanner-152fz/cabinet',
        title: 'Кабинет сканера 152-ФЗ (SaaS)',
        groupLabel: 'Продукт · SaaS · 8 модулей',
        meta: 'Экспресс 6 / Стандарт 22 / Deep 54 · Доска DSAR'
      },
      {
        slug: 'axioma-agents',
        rawKey: '/products/axioma-agents',
        title: 'AXIOMA Агенты контроля',
        groupLabel: 'Продукт · Live · Read-Only',
        meta: 'Сверка 1С и мониторинг серверов 24/7'
      }
    ];

    const map = new Map();
    specs.forEach(function (spec) {
      const entry = spec.rawKey ? praw[spec.rawKey] : null;
      const url = spec.url || spec.rawKey || '/products';
      const blocks = spec.customBlocks
        ? spec.customBlocks
        : ((entry && entry.blocks) || []);
      map.set(spec.slug, {
        kind: 'product',
        slug: spec.slug,
        url: url,
        groupLabel: spec.groupLabel,
        meta: spec.meta,
        title: spec.title,
        blocks: stripTrailingCta(blocks)
      });
    });

    productsCache.set(content, map);
    return map;
  }

  function buildTitleIndex(content) {
    if (!content || typeof content !== 'object') return new Map();
    if (indexCache.has(content)) return indexCache.get(content);

    const map = new Map();
    (content.articles || []).forEach(function (a) {
      const key = normalizeTitle(a && a.title);
      if (!key) return;
      map.set(key, {
        item: a,
        isCase: false,
        slug: a.slug,
        group: a.group || '',
        groupLabel: a.groupLabel || '',
        date: a.date || '',
        readTime: a.readTime || ''
      });
    });

    (content.cases || []).forEach(function (c) {
      const key = normalizeTitle(c && c.title);
      if (!key) return;
      map.set(key, {
        item: c,
        isCase: true,
        slug: c.slug,
        group: 'cases',
        groupLabel: c.kind || 'Кейс',
        date: c.k1Val && c.k2Val ? (c.k1Val + ' · ' + c.k2Val) : '',
        readTime: 'Кейс'
      });
    });

    indexCache.set(content, map);
    return map;
  }

  function findBySlug(content, slug) {
    if (!content || !slug) return null;
    const art = (content.articles || []).find(function (a) { return a.slug === slug; });
    if (art) return { item: art, isCase: false, mode: 'article' };
    const cs = (content.cases || []).find(function (c) { return c.slug === slug; });
    if (cs) return { item: cs, isCase: true, mode: 'case' };
    const srv = buildServicesMap(content).get(slug);
    if (srv) return { item: srv, isCase: false, mode: 'service' };
    const prd = buildProductsMap(content).get(slug);
    if (prd) return { item: prd, isCase: false, mode: 'product' };
    return null;
  }

  function getService(content, slug) {
    return buildServicesMap(content).get(slug) || null;
  }

  function getProduct(content, slug) {
    return buildProductsMap(content).get(slug) || null;
  }

  function stripOrdinalPrefix(str, allowNoSpace) {
    const s = String(str || '').trim();
    const re = allowNoSpace ? /^\d{1,2}[.)]\s*/ : /^\d{1,2}[.)]\s+/;
    return s.replace(re, '').trim();
  }

  const SOLUTION_ALIASES = {
    'внедрение ии': { mode: 'service', slug: 'ai-on-premise' },
    'ии-консалтинг': { mode: 'service', slug: 'ai-strategy' },
    'ии-аналитика': { mode: 'service', slug: 'management-systems' },
    'радар управления': { mode: 'product', slug: 'owners-radar' },
    'axioma law': { mode: 'product', slug: 'axioma-law' },
    'цифровой совет директоров': { mode: 'product', slug: 'digital-board' },
    'контракт-аналитика': { mode: 'product', slug: 'axioma-contract-analytics' },
    'axioma контракт-аналитика': { mode: 'product', slug: 'axioma-contract-analytics' },
    'axioma confer': { mode: 'product', slug: 'axioma-confer' },
    'сканер 152-фз': { mode: 'service', slug: 'scanner-152fz' },
    'сканер соответствия 152-фз': { mode: 'service', slug: 'scanner-152fz' },
    'кабинет 152-фз': { mode: 'product', slug: 'scanner-152fz-cabinet' },
    'агенты контроля': { mode: 'product', slug: 'axioma-agents' },
    'axioma агенты контроля': { mode: 'product', slug: 'axioma-agents' },
    'налоговое сопровождение': { mode: 'service', slug: 'tax-defense' }
  };

  function resolveSolutionRef(content, headingText) {
    const entry = SOLUTION_ALIASES[normalizeTitle(headingText)];
    if (!entry) return null;
    const item = entry.mode === 'service'
      ? getService(content, entry.slug)
      : getProduct(content, entry.slug);
    if (!item) return null;
    return {
      item: item,
      mode: entry.mode,
      slug: item.slug,
      displayTitle: headingText,
      groupLabel: item.groupLabel,
      meta: item.meta || ''
    };
  }

  function renderInlineLinks(str) {
    const esc = escapeHtml(str);
    return esc.replace(
      /(\binfo@axioma-ai\.ru\b)|((?:https?:\/\/)?(?:axioma-ai\.ru|pd\.rkn\.gov\.ru)(?:\/[a-zA-Z0-9_/?=#&.-]*)?)|(@Ruskem\b)/g,
      function (match, email, url, tg) {
        if (email) {
          return '<a class="prose-inline-link" href="mailto:info@axioma-ai.ru">info@axioma-ai.ru</a>';
        }
        if (tg) {
          return '<a class="prose-inline-link" href="https://t.me/Ruskem" target="_blank" rel="noopener noreferrer">@Ruskem</a>';
        }
        const clean = url.replace(/[.,);]+$/, '');
        const trailing = url.slice(clean.length);
        const href = /^https?:\/\//i.test(clean) ? clean : 'https://' + clean;
        return '<a class="prose-inline-link" href="' + href + '" target="_blank" rel="noopener noreferrer">' + clean + '</a>' + trailing;
      }
    );
  }

  function renderExternalArchiveCard(titleText, url, desc) {
    const descHtml = desc
      ? '<span class="related-article-desc">' + escapeHtml(desc) + '</span>'
      : '';
    return (
      '<a class="related-article-link" href="' + escapeHtml(url) + '" target="_blank" rel="noopener noreferrer">' +
        '<span class="related-article-meta tabular">Архив axioma-ai.ru</span>' +
        '<span class="related-article-title">' + escapeHtml(titleText) + '</span>' +
        descHtml +
        '<span class="related-article-cta">Открыть на axioma-ai.ru <span aria-hidden="true">↗</span></span>' +
      '</a>'
    );
  }

  function renderRelatedCard(ref, desc) {
    const kind = ref.mode || (ref.isCase ? 'case' : 'article');
    const href = './articles.html#' + kind + '=' + encodeURIComponent(ref.slug);
    const meta = kind === 'service' || kind === 'product'
      ? [ref.groupLabel, ref.meta].filter(Boolean).join(' · ')
      : [ref.groupLabel, ref.date, ref.readTime].filter(Boolean).join(' · ');
    const titleText = ref.displayTitle || (ref.item && ref.item.title) || '';
    const ctaText = kind === 'service' || kind === 'product' ? 'Открыть решение' : 'Читать материал';
    const descHtml = desc
      ? '<span class="related-article-desc">' + escapeHtml(desc) + '</span>'
      : '';

    return (
      '<a class="related-article-link" href="' + escapeHtml(href) + '" data-internal-slug="' + escapeHtml(ref.slug) + '" data-internal-kind="' + kind + '">' +
        (meta ? '<span class="related-article-meta tabular">' + escapeHtml(meta) + '</span>' : '') +
        '<span class="related-article-title">' + escapeHtml(titleText) + '</span>' +
        descHtml +
        '<span class="related-article-cta">' + ctaText + ' <span aria-hidden="true">→</span></span>' +
      '</a>'
    );
  }

  function splitKpiItem(str) {
    const s = String(str || '').trim();
    const mDash = s.match(/^([^—]{2,26}?)\s+—\s+(.+)$/);
    if (mDash) return { val: mDash[1].trim(), label: mDash[2].trim() };

    const mMetric = s.match(/^([+−-]?\d[\d\s,.–\/-]*\+?\s*(?:%|млн\s*₽|млрд\s*₽|₽|дней|дня|дн\.|часов|часа|лет|года|год|сек|модуля|модулей|шаблона|шаблонов)?)\s+(.+)$/i);
    if (mMetric && mMetric[2].length >= 6) {
      return { val: mMetric[1].trim(), label: mMetric[2].trim() };
    }
    return { val: '', label: s };
  }

  function renderKpiStrip(items) {
    return (
      '<div class="prose-kpi-strip">' +
        (items || []).map(function (it) {
          const parsed = splitKpiItem(it);
          return '<div class="prose-kpi-tile">' +
            (parsed.val ? '<span class="prose-kpi-val tabular">' + escapeHtml(parsed.val) + '</span>' : '') +
            '<span class="prose-kpi-label">' + escapeHtml(parsed.label) + '</span>' +
          '</div>';
        }).join('') +
      '</div>'
    );
  }

  function renderBlocksHTML(blocks, options) {
    const opts = options || {};
    const content = opts.content || window.AXIOMA_CONTENT || { articles: [], cases: [] };
    const currentSlug = opts.currentSlug || '';
    const titleIndex = buildTitleIndex(content);
    const list = Array.isArray(blocks) ? blocks : [];
    const currentArticle = (content.articles || []).find(function (a) { return a.slug === currentSlug; });
    const out = [];
    let inRelatedGroup = false;
    let relatedGroupIsSolutions = false;
    let seenFirstH2 = false;
    let inSolutionSection = false;
    let inRelatedListSection = false;
    let relatedArchiveUrl = 'https://axioma-ai.ru/news';

    function closeRelatedGroup() {
      if (inRelatedGroup) {
        out.push('</div>');
        inRelatedGroup = false;
        relatedGroupIsSolutions = false;
      }
    }

    function isLinkedHeading(block) {
      if (!block || (block.type !== 'h2' && block.type !== 'h3' && block.type !== 'h4')) return null;
      const ref = titleIndex.get(normalizeTitle(block.text));
      if (ref && ref.slug !== currentSlug) {
        return {
          item: ref.item,
          isCase: ref.isCase,
          mode: ref.isCase ? 'case' : 'article',
          slug: ref.slug,
          groupLabel: ref.groupLabel,
          date: ref.date,
          readTime: ref.readTime
        };
      }
      if (inSolutionSection && (block.type === 'h3' || block.type === 'h4')) {
        const sol = resolveSolutionRef(content, block.text);
        if (sol && sol.slug !== currentSlug) return sol;
      }
      return null;
    }

    function isFeaturePairAt(idx) {
      const h = list[idx];
      const p = list[idx + 1];
      if (!h || !p) return false;
      if (h.type !== 'h3' || p.type !== 'p') return false;
      if (isLinkedHeading(h)) return false;
      const txt = String(p.text || '').trim();
      return txt.length > 0 && txt.length <= 340;
    }

    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (!b) continue;

      // 1. Linked internal article / case / solution cards take top priority
      const linkedRef = isLinkedHeading(b);
      if (linkedRef) {
        let desc = '';
        const next = list[i + 1];
        if (next && next.type === 'p' && next.text) {
          desc = next.text;
          i += 1;
        }
        const isSol = linkedRef.mode === 'service' || linkedRef.mode === 'product';
        if (inRelatedGroup && relatedGroupIsSolutions !== isSol) {
          closeRelatedGroup();
        }
        if (!inRelatedGroup) {
          out.push('<div class="related-articles-list' + (isSol ? ' is-solutions' : '') + '">');
          inRelatedGroup = true;
          relatedGroupIsSolutions = isSol;
        }
        out.push(renderRelatedCard(linkedRef, desc));
        continue;
      }

      if (inRelatedListSection && b.type === 'h3' && b.text) {
        let desc = '';
        const next = list[i + 1];
        if (next && next.type === 'p' && next.text && String(next.text).length <= 340) {
          desc = next.text;
          i += 1;
        }
        if (inRelatedGroup && relatedGroupIsSolutions) {
          closeRelatedGroup();
        }
        if (!inRelatedGroup) {
          out.push('<div class="related-articles-list">');
          inRelatedGroup = true;
          relatedGroupIsSolutions = false;
        }
        out.push(renderExternalArchiveCard(b.text, relatedArchiveUrl, desc));
        continue;
      }

      closeRelatedGroup();

      if (b.type === 'h2') {
        const hText = String(b.text || '').trim();
        seenFirstH2 = true;
        inSolutionSection = /^(решения axioma|подробнее об ии-услугах)/i.test(hText);
        inRelatedListSection = /^(читайте также|ещё по теме|эта тема в)/i.test(hText);
        if (inRelatedListSection) {
          const isRussiaTopic = /в россии|наука|медицина|технологии/i.test(hText) ||
            (currentSlug && currentSlug.indexOf('ru-') === 0 && /^ещё по теме/i.test(hText));
          relatedArchiveUrl = isRussiaTopic ? 'https://axioma-ai.ru/ai-russia' : 'https://axioma-ai.ru/news';
        }
      }

      // 2. Leading standfirst paragraph before the first section heading
      if (!seenFirstH2 && b.type === 'p' && out.length === 0) {
        const leadParts = [renderInlineLinks(b.text)];
        if (list[i + 1] && list[i + 1].type === 'p' && String(list[i + 1].text || '').length <= 220) {
          i += 1;
          leadParts.push(renderInlineLinks(list[i].text));
        }
        out.push('<div class="prose-lead">' + leadParts.map(function (t) { return '<p>' + t + '</p>'; }).join('') + '</div>');
        continue;
      }

      // 3. Explicit or lead KPI metric strip
      if (
        b.type === 'kpi' ||
        (!seenFirstH2 &&
          b.type === 'ul' &&
          Array.isArray(b.items) &&
          b.items.length >= 2 &&
          b.items.length <= 4 &&
          b.items.every(function (it) { return String(it || '').length <= 95; }))
      ) {
        out.push(renderKpiStrip(b.items));
        if (
          b.type === 'ul' &&
          list[i + 1] && list[i + 1].type === 'p' &&
          list[i + 2] && list[i + 2].type === 'p'
        ) {
          out.push(
            '<div class="prose-duo-row">' +
              '<div class="prose-duo-card"><p>' + renderInlineLinks(list[i + 1].text) + '</p></div>' +
              '<div class="prose-duo-card is-accent"><p>' + renderInlineLinks(list[i + 2].text) + '</p></div>' +
            '</div>'
          );
          i += 2;
        }
        continue;
      }

      // 3b. Scope list where every <li> is formatted as "Title — Description"
      if (
        b.type === 'ul' &&
        Array.isArray(b.items) &&
        b.items.length >= 2 &&
        b.items.every(function (it) { return /^[^—]{3,70}\s+—\s+.{16,}$/.test(String(it || '').trim()); })
      ) {
        const scopePairs = b.items.map(function (it) {
          const m = String(it || '').trim().match(/^([^—]+?)\s+—\s+(.+)$/);
          return m ? { title: m[1].trim(), desc: m[2].trim() } : { title: it, desc: '' };
        });
        out.push(
          '<div class="prose-feature-grid" data-cols="2">' +
            scopePairs.map(function (pair, idx) {
              const num = (idx + 1 < 10 ? '0' : '') + (idx + 1);
              return (
                '<div class="prose-feature-card">' +
                  '<span class="prose-feature-num tabular">' + num + '</span>' +
                  '<h3 class="prose-feature-title">' + escapeHtml(pair.title) + '</h3>' +
                  '<p class="prose-feature-desc">' + renderInlineLinks(pair.desc) + '</p>' +
                '</div>'
              );
            }).join('') +
          '</div>'
        );
        continue;
      }

      // 4. Side-by-side 2-column comparison block: (h3 + ul) followed by (h3 + ul)
      if (
        b.type === 'h3' &&
        list[i + 1] && list[i + 1].type === 'ul' &&
        list[i + 2] && list[i + 2].type === 'h3' && !isLinkedHeading(list[i + 2]) &&
        list[i + 3] && list[i + 3].type === 'ul'
      ) {
        const leftTitle = b.text;
        const leftItems = list[i + 1].items || [];
        const rightTitle = list[i + 2].text;
        const rightItems = list[i + 3].items || [];
        out.push(
          '<div class="prose-compare-grid">' +
            '<div class="prose-compare-card">' +
              '<h3 class="prose-compare-title">' + escapeHtml(leftTitle) + '</h3>' +
              '<ul class="prose-compare-list">' + leftItems.map(function (it) { return '<li>' + renderInlineLinks(it) + '</li>'; }).join('') + '</ul>' +
            '</div>' +
            '<div class="prose-compare-card is-highlight">' +
              '<h3 class="prose-compare-title">' + escapeHtml(rightTitle) + '</h3>' +
              '<ul class="prose-compare-list">' + rightItems.map(function (it) { return '<li>' + renderInlineLinks(it) + '</li>'; }).join('') + '</ul>' +
            '</div>' +
          '</div>'
        );
        i += 3;
        continue;
      }

      // 5. Run of 2+ consecutive (h3 + concise p) pairs -> structured feature/step card grid
      if (isFeaturePairAt(i) && isFeaturePairAt(i + 2)) {
        const pairs = [];
        let cursor = i;
        while (isFeaturePairAt(cursor)) {
          pairs.push({ title: list[cursor].text, desc: list[cursor + 1].text });
          cursor += 2;
        }
        const countAttr = pairs.length % 3 === 0 ? '3' : '2';
        out.push(
          '<div class="prose-feature-grid" data-cols="' + countAttr + '">' +
            pairs.map(function (pair, idx) {
              const num = (idx + 1 < 10 ? '0' : '') + (idx + 1);
              return (
                '<div class="prose-feature-card">' +
                  '<span class="prose-feature-num tabular">' + num + '</span>' +
                  '<h3 class="prose-feature-title">' + escapeHtml(stripOrdinalPrefix(pair.title, false)) + '</h3>' +
                  '<p class="prose-feature-desc">' + renderInlineLinks(pair.desc) + '</p>' +
                '</div>'
              );
            }).join('') +
          '</div>'
        );
        i = cursor - 1;
        continue;
      }

      if (b.type === 'h2' || b.type === 'h3' || b.type === 'h4') {
        out.push('<' + b.type + '>' + escapeHtml(b.text) + '</' + b.type + '>');
      } else if (b.type === 'quote') {
        out.push('<blockquote>' + renderInlineLinks(b.text) + '</blockquote>');
      } else if (b.type === 'ul' || b.type === 'ol') {
        const itemsHtml = (b.items || []).map(function (it) {
          const text = b.type === 'ol' ? stripOrdinalPrefix(it, true) : it;
          return '<li>' + renderInlineLinks(text) + '</li>';
        }).join('');
        out.push('<' + b.type + '>' + itemsHtml + '</' + b.type + '>');
      } else if (b.type === 'table') {
        const ths = (b.headers || []).length
          ? '<thead><tr>' + b.headers.map(function (h) { return '<th>' + escapeHtml(h) + '</th>'; }).join('') + '</tr></thead>'
          : '';
        const trs = '<tbody>' + (b.rows || []).map(function (row) {
          return '<tr>' + row.map(function (cell) { return '<td>' + escapeHtml(cell) + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody>';
        out.push('<div class="prose-table-wrap"><table>' + ths + trs + '</table></div>');
      } else {
        let pHtml = renderInlineLinks(b.text);
        if (/доступен на сайте источника:\s*$/i.test(String(b.text || '').trim())) {
          const srcUrl = 'https://axioma-ai.ru' + ((currentArticle && currentArticle.url) || '/news');
          pHtml += ' <a class="prose-inline-link" href="' + escapeHtml(srcUrl) + '" target="_blank" rel="noopener noreferrer">axioma-ai.ru ↗</a>';
        }
        out.push('<p>' + pHtml + '</p>');
      }
    }

    closeRelatedGroup();
    return out.join('');
  }

  window.AXIOMA_BLOCKS = {
    escapeHtml: escapeHtml,
    normalizeTitle: normalizeTitle,
    cleanGluedText: cleanGluedText,
    buildTitleIndex: buildTitleIndex,
    findBySlug: findBySlug,
    getService: getService,
    getProduct: getProduct,
    renderBlocksHTML: renderBlocksHTML
  };
})();

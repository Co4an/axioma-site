(function (global) {
  'use strict';

  var Axioma = global.Axioma = global.Axioma || {};
  var api = Axioma.checkoutApi;
  if (!api) return;

  if (typeof Axioma.initLiquidGlassNav === 'function') {
    Axioma.initLiquidGlassNav({ staticActiveTarget: 'online' });
  }

  var CHECK_SVG = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.5"/></svg>';
  var UPLOAD_SVG = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4m0 0-4 4m4-4 4 4"/><path d="M4 17v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1"/></svg>';
  var SBP_QR_SVG = '<svg width="96" height="96" viewBox="0 0 48 48" fill="none" aria-label="Демо QR-код СБП"><rect width="48" height="48" rx="8" fill="#FFFFFF" stroke="rgba(0,0,0,0.12)"/><rect x="6" y="6" width="12" height="12" rx="2" stroke="#000" stroke-width="2.5"/><rect x="10" y="10" width="4" height="4" fill="#000"/><rect x="30" y="6" width="12" height="12" rx="2" stroke="#000" stroke-width="2.5"/><rect x="34" y="10" width="4" height="4" fill="#000"/><rect x="6" y="30" width="12" height="12" rx="2" stroke="#000" stroke-width="2.5"/><rect x="10" y="34" width="4" height="4" fill="#000"/><path d="M23 7h4v4h-4zM23 15h4v8h-4zM23 27h4v4h-4zM23 35h4v7h-4zM31 23h11v4H31zM31 31h5v5h-5zM38 35h4v7h-4zM6 22h11v4H6z" fill="#000"/></svg>';

  var state = {
    service: 'law',
    submode152: '152fz-audit',
    tariffId: 'law-contract',
    step: 1,
    files: [],
    siteUrl: 'https://company-demo.ru',
    inn: '7734018505',
    email: 'lawyer@company.ru',
    taskNote: '',
    consentPdn: true,
    consentOffer: true,
    payMethod: 'card',
    invoiceInn: '',
    processing: false,
    stages: [],
    stageIdx: 0,
    orderId: '',
    report: null,
    emailMeta: null,
    resultTab: 'site',
    errorMsg: '',
    runToken: 0
  };

  function formatRub(val) {
    return Number(val || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽';
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatBytes(bytes) {
    if (!bytes) return '128 КБ';
    if (bytes < 1024) return bytes + ' Б';
    if (bytes < 1048576) return Math.round(bytes / 1024) + ' КБ';
    return (bytes / 1048576).toFixed(1).replace('.', ',') + ' МБ';
  }

  function getTariffList() {
    if (state.service === 'law') return api.TARIFFS.law;
    return api.TARIFFS[state.submode152];
  }

  function getSelectedTariff() {
    var list = getTariffList();
    var found = list.find(function (t) { return t.id === state.tariffId; });
    if (!found) {
      found = list[0];
      state.tariffId = found.id;
    }
    return found;
  }

  function syncUrlQuery() {
    if (!global.history || !global.history.replaceState) return;
    var url = new URL(global.location.href);
    url.searchParams.set('service', state.service);
    if (state.service === '152fz') {
      url.searchParams.set('mode', state.submode152);
    } else {
      url.searchParams.delete('mode');
    }
    url.searchParams.set('tariff', state.tariffId);
    global.history.replaceState(null, '', url.toString());
  }

  function setServiceMode(service, submode, customTariffId) {
    state.runToken += 1;
    state.processing = false;
    state.service = service === '152fz' ? '152fz' : 'law';
    if (state.service === '152fz' && submode) {
      state.submode152 = submode === '152fz-docs' ? '152fz-docs' : '152fz-audit';
    }
    var list = getTariffList();
    var matched = customTariffId && list.find(function (t) { return t.id === customTariffId; });
    state.tariffId = matched ? matched.id : list[0].id;
    state.step = 1;
    state.report = null;
    state.errorMsg = '';
    syncUrlQuery();
    render();
  }

  function parseInitialParams() {
    var params = new URLSearchParams(global.location.search || '');
    var svc = params.get('service');
    var mode = params.get('mode');
    var tariff = params.get('tariff');
    var orderId = params.get('order');

    if (orderId) {
      var hist = api.loadHistory();
      var found = hist.find(function (h) { return h.orderId === orderId; });
      if (found) {
        state.service = found.service;
        state.submode152 = found.submode || '152fz-audit';
        state.tariffId = found.tariffId;
        state.orderId = found.orderId;
        state.email = found.email;
        state.report = found.report;
        state.emailMeta = found.emailMeta;
        state.step = 4;
        return;
      }
    }

    if (svc === '152fz') {
      state.service = '152fz';
      if (mode === '152fz-docs' || (tariff && tariff.indexOf('fz-pack-') === 0)) {
        state.submode152 = '152fz-docs';
      } else {
        state.submode152 = '152fz-audit';
      }
      var list152 = getTariffList();
      var m152 = tariff && list152.find(function (t) { return t.id === tariff; });
      state.tariffId = m152 ? m152.id : list152[0].id;
    } else if (svc === 'law' || tariff) {
      state.service = 'law';
      var listLaw = getTariffList();
      var mLaw = tariff && listLaw.find(function (t) { return t.id === tariff; });
      state.tariffId = mLaw ? mLaw.id : listLaw[0].id;
    }
  }

  function downloadDemoReport(kind) {
    var rep = state.report;
    if (!rep) return;
    var t = getSelectedTariff();
    var content = '';
    var mime = 'text/plain;charset=utf-8';
    var ext = 'txt';

    if (kind === 'html') {
      mime = 'text/html;charset=utf-8';
      ext = 'html';
      content = '<!DOCTYPE html><html lang="ru"><head><meta charset="UTF-8"><title>' + escapeHtml(rep.title) + '</title>' +
        '<style>body{font-family:system-ui,sans-serif;max-width:780px;margin:40px auto;padding:0 20px;color:#111;line-height:1.6}h1{font-size:1.5rem}.box{border:1px solid #ddd;border-radius:10px;padding:14px 16px;margin:12px 0}</style></head><body>' +
        '<h1>' + escapeHtml(rep.title) + '</h1>' +
        '<p><strong>Заказ:</strong> ' + escapeHtml(state.orderId) + ' · <strong>Тариф:</strong> ' + escapeHtml(t.name) + ' (' + formatRub(t.price) + ') · <strong>E-mail:</strong> ' + escapeHtml(state.email) + '</p>' +
        '<p>' + escapeHtml(rep.contextLine) + '</p>' +
        rep.findings.map(function (f) {
          return '<div class="box"><strong>' + escapeHtml(f.sevLabel) + ': ' + escapeHtml(f.title) + '</strong><div><em>' + escapeHtml(f.norm) + '</em></div><p>' + escapeHtml(f.detail) + '</p></div>';
        }).join('') +
        '<div class="box"><strong>Рекомендация:</strong> ' + escapeHtml(rep.recommendation) + '</div></body></html>';
    } else {
      content = rep.title + '\nЗаказ: ' + state.orderId + '\nТариф: ' + t.name + ' (' + formatRub(t.price) + ')\n' +
        rep.contextLine + '\n\n' +
        rep.findings.map(function (f, i) {
          return (i + 1) + '. [' + f.sevLabel + '] ' + f.title + '\n   Норма: ' + f.norm + '\n   ' + f.detail;
        }).join('\n\n') + '\n\nРекомендация: ' + rep.recommendation + '\n';
    }

    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'axioma-' + state.orderId + '.' + ext;
    document.body.appendChild(a);
    a.click();
    a.remove();
    global.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function handleFilesAdd(fileList) {
    for (var i = 0; i < fileList.length; i++) {
      state.files.push({
        name: fileList[i].name,
        size: fileList[i].size || 128000,
        type: fileList[i].type || 'application/octet-stream'
      });
    }
    state.errorMsg = '';
    render();
  }

  function renderFlowHtml() {
    var t = getSelectedTariff();
    var stepNames = ['Тариф', 'Материалы', t.price === 0 ? 'Подтверждение' : 'ЮKassa', 'Результат'];
    var stepperHtml = '<div class="flow-stepper">' + stepNames.map(function (label, i) {
      var n = i + 1;
      var cls = 'step-pill' + (state.step === n ? ' is-active' : (state.step > n ? ' is-done' : ''));
      var canClick = n < state.step && !state.processing;
      return '<button type="button" class="' + cls + '" data-goto-step="' + n + '"' + (canClick ? '' : ' disabled') + '>' +
        '<span class="step-num tabular">' + (state.step > n ? '✓' : n) + '</span>' +
        '<span>' + escapeHtml(label) + '</span></button>';
    }).join('') + '</div>';

    var bodyHtml = '';

    if (state.step === 1) {
      var subRow = '';
      if (state.service === '152fz') {
        subRow = '<div class="submode-row">' +
          '<div class="submode-pills" role="tablist" aria-label="Формат услуги 152-ФЗ">' +
            '<button type="button" class="submode-btn ' + (state.submode152 === '152fz-audit' ? 'is-active' : '') + '" data-sub152="152fz-audit">Проверка сайта (Сценарий A)</button>' +
            '<button type="button" class="submode-btn ' + (state.submode152 === '152fz-docs' ? 'is-active' : '') + '" data-sub152="152fz-docs">Пакет документов (Сценарий B)</button>' +
          '</div>' +
          '<span style="font-size:0.78rem; color:var(--text-muted);">Тарифы с axioma-ai.ru/152fz-check</span>' +
        '</div>';
      } else {
        subRow = '<div class="submode-row">' +
          '<strong style="font-size:0.96rem; font-weight:500; color:var(--neutral-black);">Выберите глубину правового разбора</strong>' +
          '<span class="status-badge is-demo">ИИ-юрист · демо-тарифы</span>' +
        '</div>';
      }

      var cardsHtml = '<div class="tariff-grid">' + getTariffList().map(function (item) {
        var isSel = item.id === t.id;
        var badgeCls = item.badgeType === 'gain' ? 'status-badge is-gain' : 'status-badge is-demo';
        return '<button type="button" class="tariff-card ' + (isSel ? 'is-selected' : '') + '" data-select-tariff="' + item.id + '">' +
          '<div>' +
            '<div class="tariff-name">' + escapeHtml(item.name) + '</div>' +
            '<div style="margin-top:8px;"><span class="' + badgeCls + '">' + escapeHtml(item.badge) + '</span></div>' +
            '<div class="tariff-price tabular">' + formatRub(item.price) + '</div>' +
            '<div class="tariff-subnote">' + escapeHtml(item.priceNote) + ' · ' + escapeHtml(item.eta) + '</div>' +
          '</div>' +
          '<ul class="tariff-features">' + item.features.map(function (f) {
            return '<li>' + CHECK_SVG + '<span>' + escapeHtml(f) + '</span></li>';
          }).join('') + '</ul>' +
        '</button>';
      }).join('') + '</div>';

      bodyHtml = subRow + cardsHtml +
        '<div class="flow-footer-nav">' +
          '<span style="font-size:0.82rem; color:var(--text-muted);">Выбран: <strong style="color:var(--neutral-black); font-weight:500;">' + escapeHtml(t.name) + ' (' + formatRub(t.price) + ')</strong></span>' +
          '<button type="button" class="pill-btn pill-black" data-next-step="2">Далее: загрузить материалы →</button>' +
        '</div>';
    } else if (state.step === 2) {
      var presetLabel = state.service === 'law'
        ? 'Подставить тестовый договор (.docx + иск)'
        : 'Подставить тестовый сайт и политику ПДн';

      var chipsHtml = state.files.length
        ? '<div class="file-chips">' + state.files.map(function (f, i) {
            return '<span class="file-chip"><span class="tabular">' + escapeHtml(f.name) + '</span><span style="color:var(--text-muted);">' + formatBytes(f.size) + '</span><button type="button" class="file-chip-rm" data-rm-file="' + i + '" aria-label="Удалить файл">×</button></span>';
          }).join('') + '</div>'
        : '<div style="font-size:0.78rem; color:var(--text-muted); margin-top:6px;">Файлы ещё не прикреплены — загрузите с устройства или подставьте демо-набор одной кнопкой.</div>';

      var contextFields = '';
      if (state.service === '152fz') {
        contextFields = '<div class="form-grid-2">' +
          '<div class="field-group">' +
            '<label class="field-label" for="inp-site-url">Адрес проверяемого сайта *</label>' +
            '<input id="inp-site-url" type="url" class="field-input" data-bind="siteUrl" value="' + escapeHtml(state.siteUrl) + '" placeholder="https://example.ru">' +
          '</div>' +
          '<div class="field-group">' +
            '<label class="field-label" for="inp-company-inn">ИНН компании (для документов и РКН)</label>' +
            '<input id="inp-company-inn" type="text" class="field-input tabular" data-bind="inn" value="' + escapeHtml(state.inn) + '" placeholder="7734018505">' +
          '</div>' +
        '</div>';
      }

      bodyHtml = '' +
        '<div class="dropzone" id="online-dropzone">' +
          UPLOAD_SVG +
          '<div style="font-weight:500; color:var(--neutral-black); font-size:0.94rem;">Перетащите документы сюда или выберите файлы</div>' +
          '<div style="font-size:0.78rem; color:var(--text-muted);">PDF, DOCX, TXT, сканы или выгрузки до 25 МБ · передача по TLS, серверы в РФ</div>' +
          '<div class="dropzone-actions">' +
            '<label class="pill-btn pill-outline" style="min-height:38px; padding:7px 14px; font-size:0.8rem; cursor:pointer;">Выбрать файлы<input type="file" multiple accept=".pdf,.doc,.docx,.txt,.rtf,.png,.jpg" data-file-input hidden></label>' +
            '<button type="button" class="pill-btn pill-outline" style="min-height:38px; padding:7px 14px; font-size:0.8rem;" data-fill-preset>' + presetLabel + '</button>' +
          '</div>' +
          chipsHtml +
        '</div>' +
        contextFields +
        '<div class="form-grid-2">' +
          '<div class="field-group">' +
            '<label class="field-label" for="inp-user-email">E-mail для отчёта и чека 54-ФЗ *</label>' +
            '<input id="inp-user-email" type="email" class="field-input" data-bind="email" value="' + escapeHtml(state.email) + '" placeholder="director@company.ru">' +
          '</div>' +
          '<div class="field-group">' +
            '<label class="field-label" for="inp-user-note">Комментарий или вопрос к анализу</label>' +
            '<input id="inp-user-note" type="text" class="field-input" data-bind="taskNote" value="' + escapeHtml(state.taskNote) + '" placeholder="Например: проверить риски расторжения и штрафы">' +
          '</div>' +
        '</div>' +
        '<div style="display:flex; flex-direction:column; gap:8px;">' +
          '<label class="consent-row"><input type="checkbox" data-bind-check="consentPdn"' + (state.consentPdn ? ' checked' : '') + '><span>Согласие на обработку ПДн ООО «Аксиома ИИ» (ИНН 9734018505, РКН № 77-26-527195) для проведения анализа и отправки результата на e-mail.</span></label>' +
          '<label class="consent-row"><input type="checkbox" data-bind-check="consentOffer"' + (state.consentOffer ? ' checked' : '') + '><span>Принимаю условия публичной оферты на оказание онлайн-услуг (демо-режим без реального списания).</span></label>' +
        '</div>' +
        (state.errorMsg ? '<div class="field-error" role="alert">' + escapeHtml(state.errorMsg) + '</div>' : '') +
        '<div class="flow-footer-nav">' +
          '<button type="button" class="pill-btn pill-outline" data-next-step="1">← Назад к тарифам</button>' +
          '<button type="button" class="pill-btn pill-black" data-go-pay>' + (t.price === 0 ? 'Перейти к бесплатному запуску →' : 'Перейти к оплате в ЮKassa (' + formatRub(t.price) + ') →') + '</button>' +
        '</div>';
    } else if (state.step === 3) {
      var methodPanel = '';
      if (t.price === 0) {
        methodPanel = '<div class="yk-panel"><div style="font-weight:500; color:var(--neutral-black); margin-bottom:4px;">Бесплатная экспресс-проверка 152-ФЗ (0 ₽)</div><div style="font-size:0.84rem;">Оплата не требуется. После запуска система проверит сайт <strong>' + escapeHtml(state.siteUrl) + '</strong> по 6 модулям и отправит отчёт на <strong>' + escapeHtml(state.email) + '</strong>.</div></div>';
      } else if (state.payMethod === 'card') {
        methodPanel = '<div class="yk-panel"><div class="form-grid-2">' +
          '<div class="field-group"><label class="field-label">Номер карты (тест ЮKassa)</label><input class="field-input tabular" value="4276 •••• •••• 4242" readonly></div>' +
          '<div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;"><div class="field-group"><label class="field-label">Срок</label><input class="field-input tabular" value="12/28" readonly></div><div class="field-group"><label class="field-label">CVC</label><input class="field-input tabular" value="•••" readonly></div></div>' +
        '</div></div>';
      } else if (state.payMethod === 'sbp') {
        methodPanel = '<div class="yk-panel sbp-qr-wrap">' + SBP_QR_SVG +
          '<div><div style="font-weight:500; color:var(--neutral-black); margin-bottom:4px;">Оплата по QR-коду через СБП</div><div style="font-size:0.82rem; max-width:40ch;">В рабочей интеграции здесь выводится динамический QR Системы быстрых платежей. В демо подтверждение срабатывает по кнопке ниже.</div></div></div>';
      } else if (state.payMethod === 'sberpay') {
        methodPanel = '<div class="yk-panel"><div style="font-weight:500; color:var(--neutral-black); margin-bottom:4px;">SberPay · мгновенное подтверждение</div><div style="font-size:0.82rem;">После подключения реального магазина ЮKassa откроется push-подтверждение в приложении СберБанк Онлайн.</div></div>';
      } else {
        methodPanel = '<div class="yk-panel"><div class="field-group"><label class="field-label">ИНН организации для выставления счёта ЮKassa B2B</label><input class="field-input tabular" data-bind="invoiceInn" value="' + escapeHtml(state.invoiceInn || state.inn) + '" placeholder="7734018505"></div><div style="font-size:0.78rem; color:var(--text-muted); margin-top:8px;">Счёт и акт формируются автоматически; в демо запуск выполняется сразу.</div></div>';
      }

      var methodsTabs = t.price === 0 ? '' : (
        '<div class="yk-methods" role="tablist" aria-label="Способ оплаты ЮKassa">' +
          '<button type="button" class="yk-method-btn ' + (state.payMethod === 'card' ? 'is-active' : '') + '" data-pay-method="card">Банковская карта</button>' +
          '<button type="button" class="yk-method-btn ' + (state.payMethod === 'sbp' ? 'is-active' : '') + '" data-pay-method="sbp">СБП (QR)</button>' +
          '<button type="button" class="yk-method-btn ' + (state.payMethod === 'sberpay' ? 'is-active' : '') + '" data-pay-method="sberpay">SberPay</button>' +
          '<button type="button" class="yk-method-btn ' + (state.payMethod === 'invoice' ? 'is-active' : '') + '" data-pay-method="invoice">Счёт по ИНН</button>' +
        '</div>'
      );

      bodyHtml = '' +
        '<div class="yookassa-box">' +
          '<div class="yk-topbar">' +
            '<div class="yk-brand"><span class="yk-logo-mark">Ю</span><span>ЮKassa · ООО «Аксиома ИИ»</span></div>' +
            '<div style="text-align:right;"><div class="tabular" style="font-size:1.15rem; font-weight:500; color:var(--neutral-black);">' + formatRub(t.price) + '</div><div style="font-size:0.74rem; color:var(--text-muted);">Чек 54-ФЗ на ' + escapeHtml(state.email) + '</div></div>' +
          '</div>' +
          '<div class="yk-body">' +
            '<div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; font-size:0.84rem;"><span>Услуга: <strong style="font-weight:500; color:var(--neutral-black);">' + escapeHtml(t.name) + '</strong></span><span class="tabular" style="color:var(--text-muted);">Файлов: ' + state.files.length + '</span></div>' +
            methodsTabs +
            methodPanel +
            '<div class="yk-demo-note"><span>Демо-режим ЮKassa · деньги не списываются, интеграция подключается через <code>js/services/checkout-api.js</code>.</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="flow-footer-nav">' +
          '<button type="button" class="pill-btn pill-outline" data-next-step="2">← Изменить материалы</button>' +
          '<button type="button" class="pill-btn pill-black" data-confirm-pay>' + (t.price === 0 ? 'Запустить проверку →' : 'Оплатить (демо) и запустить →') + '</button>' +
        '</div>';
    } else if (state.step === 4) {
      if (state.processing || !state.report) {
        bodyHtml = '<div class="proc-card">' +
          '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">' +
            '<div><div class="tabular" style="font-size:0.76rem; color:var(--text-muted);">Заказ ' + escapeHtml(state.orderId) + ' · оплата подтверждена</div><h2 style="font-size:1.2rem; font-weight:500; color:var(--neutral-black); margin-top:2px;">Система анализирует материалы и готовит отчёт</h2></div>' +
            '<span class="status-badge is-gain">В работе</span>' +
          '</div>' +
          '<div class="proc-stages">' + state.stages.map(function (st, idx) {
            var stCls = idx < state.stageIdx ? 'is-done' : (idx === state.stageIdx ? 'is-running' : '');
            var stLbl = idx < state.stageIdx ? 'Готово' : (idx === state.stageIdx ? 'Выполняется…' : 'В очереди');
            return '<div class="proc-stage ' + stCls + '"><span>' + escapeHtml(st) + '</span><span class="tabular" style="font-size:0.76rem; color:' + (idx < state.stageIdx ? 'var(--status-gain)' : 'var(--text-muted)') + ';">' + stLbl + '</span></div>';
          }).join('') + '</div>' +
        '</div>';
      } else {
        var rep = state.report;
        var em = state.emailMeta || { from: 'AXIOMA AI <robot@axioma-ai.ru>', to: state.email, subject: rep.emailSubject, deliveredAt: 'сейчас' };

        var tabsBar = '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">' +
          '<div class="result-tabs" role="tablist" aria-label="Канал выдачи результата">' +
            '<button type="button" class="result-tab-btn ' + (state.resultTab === 'site' ? 'is-active' : '') + '" data-res-tab="site">Результат на сайте</button>' +
            '<button type="button" class="result-tab-btn ' + (state.resultTab === 'email' ? 'is-active' : '') + '" data-res-tab="email">Письмо на e-mail</button>' +
          '</div>' +
          '<span class="status-badge is-gain tabular">Заказ ' + escapeHtml(state.orderId) + ' · Отправлено на ' + escapeHtml(em.to) + '</span>' +
        '</div>';

        var innerResult = '';
        if (state.resultTab === 'site') {
          innerResult = '' +
            '<div style="padding:18px 20px; border-radius:16px; border:1px solid var(--hairline-light); background:var(--surface-base); display:flex; flex-direction:column; gap:16px;">' +
              '<div><h2 style="font-size:1.22rem; font-weight:500; color:var(--neutral-black);">' + escapeHtml(rep.title) + '</h2>' +
              '<p style="font-size:0.82rem; color:var(--text-muted); margin-top:4px;">' + escapeHtml(rep.contextLine) + '</p></div>' +
              '<div class="report-kpi-row">' + rep.kpis.map(function (k) {
                return '<div class="report-kpi ' + (k.dark ? 'is-dark' : '') + '"><div style="font-size:0.74rem; opacity:0.74;">' + escapeHtml(k.label) + '</div><div class="tabular" style="font-size:1.22rem; font-weight:500; margin-top:4px;">' + escapeHtml(k.val) + '</div></div>';
              }).join('') + '</div>' +
              '<div class="finding-list">' + rep.findings.map(function (f) {
                var sCls = f.sev === 'high' ? 'is-high' : (f.sev === 'med' ? 'is-med' : 'is-ok');
                return '<div class="finding-item"><div class="finding-head"><strong style="font-weight:500; font-size:0.92rem; color:var(--neutral-black);">' + escapeHtml(f.title) + '</strong><span class="sev-pill ' + sCls + '">' + escapeHtml(f.sevLabel) + '</span></div><div class="tabular" style="font-size:0.74rem; color:var(--text-muted);">' + escapeHtml(f.norm) + '</div><p style="font-size:0.85rem; line-height:1.52;">' + escapeHtml(f.detail) + '</p></div>';
              }).join('') + '</div>' +
              '<div style="padding:14px 16px; border-radius:12px; background:var(--surface-badge); font-size:0.85rem;"><strong style="font-weight:500; color:var(--neutral-black);">Рекомендация: </strong>' + escapeHtml(rep.recommendation) + '</div>' +
              '<div style="display:flex; flex-wrap:wrap; gap:10px; align-items:center;">' +
                '<button type="button" class="pill-btn pill-black" data-download-report="html">Скачать отчёт (.html)</button>' +
                '<button type="button" class="pill-btn pill-outline" data-download-report="txt">Скачать сводку (.txt)</button>' +
                '<button type="button" class="pill-btn pill-outline" data-reset-flow>Новый расчёт</button>' +
              '</div>' +
            '</div>';
        } else {
          innerResult = '' +
            '<div class="email-frame">' +
              '<div class="email-meta">' +
                '<div><span style="color:var(--text-muted);">От:</span> <strong>' + escapeHtml(em.from) + '</strong></div>' +
                '<div><span style="color:var(--text-muted);">Кому:</span> <strong class="tabular">' + escapeHtml(em.to) + '</strong> <span class="status-badge is-gain" style="margin-left:8px;">Доставлено · ' + escapeHtml(em.deliveredAt) + '</span></div>' +
                '<div><span style="color:var(--text-muted);">Тема:</span> <strong style="color:var(--neutral-black);">' + escapeHtml(em.subject) + '</strong></div>' +
              '</div>' +
              '<div class="email-body">' +
                '<p>Здравствуйте.</p>' +
                '<p>Ваш заказ <strong class="tabular">' + escapeHtml(state.orderId) + '</strong> («' + escapeHtml(t.name) + '») успешно выполнен. Ниже — краткое резюме, а полный комплект документов прикреплён к этому письму и доступен на сайте.</p>' +
                '<div style="padding:14px 16px; border-radius:12px; background:#FAFAFB; border:1px solid var(--hairline-light);">' +
                  '<div style="font-weight:500; color:var(--neutral-black); margin-bottom:6px;">Ключевые выводы:</div>' +
                  '<ul style="padding-left:18px; display:flex; flex-direction:column; gap:4px; font-size:0.84rem;">' +
                    rep.findings.map(function (f) { return '<li>' + escapeHtml(f.title) + ' (' + escapeHtml(f.norm) + ')</li>'; }).join('') +
                  '</ul>' +
                '</div>' +
                '<div style="display:flex; flex-wrap:wrap; gap:8px;">' +
                  rep.attachmentNames.map(function (fn) {
                    return '<span class="file-chip tabular">' + escapeHtml(fn) + '</span>';
                  }).join('') +
                '</div>' +
                '<div style="display:flex; flex-wrap:wrap; gap:10px; padding-top:8px;">' +
                  '<button type="button" class="pill-btn pill-black" data-res-tab="site">Открыть результат на сайте</button>' +
                  '<button type="button" class="pill-btn pill-outline" data-download-report="html">Скачать вложение</button>' +
                '</div>' +
              '</div>' +
            '</div>';
        }

        bodyHtml = tabsBar + innerResult;
      }
    }

    return '<div class="flow-shell">' + stepperHtml + bodyHtml + '</div>';
  }

  function renderSummaryAndHistory() {
    var sumEl = document.getElementById('online-summary');
    var histEl = document.getElementById('online-history');
    var t = getSelectedTariff();

    if (sumEl) {
      sumEl.innerHTML = '' +
        '<div style="display:flex; justify-content:space-between; align-items:center;">' +
          '<span style="font-size:0.76rem; color:var(--text-muted);">Сводка заказа</span>' +
          '<span class="status-badge">' + (state.service === 'law' ? 'ИИ-юрист' : '152-ФЗ') + '</span>' +
        '</div>' +
        '<div style="font-size:1.15rem; font-weight:500; color:var(--neutral-black); line-height:1.28;">' + escapeHtml(t.name) + '</div>' +
        '<div class="summary-total tabular">' + formatRub(t.price) + '</div>' +
        '<div style="display:flex; flex-direction:column; gap:7px;">' +
          t.deliverables.map(function (d) {
            return '<div class="summary-check">' + CHECK_SVG + '<span>' + escapeHtml(d) + '</span></div>';
          }).join('') +
        '</div>' +
        '<div class="summary-row"><span>Файлов прикреплено</span><strong class="tabular">' + state.files.length + '</strong></div>' +
        '<div class="summary-row"><span>Выдача результата</span><strong>Сайт + e-mail</strong></div>' +
        '<div class="summary-row"><span>Оператор ПДн</span><strong class="tabular">РКН № 77-26-527195</strong></div>';
    }

    if (histEl) {
      var list = api.loadHistory();
      if (!list.length) {
        histEl.innerHTML = '<div style="font-size:0.84rem; font-weight:500; color:var(--neutral-black);">История демо-заказов</div><p style="font-size:0.78rem; color:var(--text-muted); margin-top:6px;">Завершённые в этом браузере проверки появятся здесь — можно будет обновить страницу и снова открыть отчёт.</p>';
      } else {
        histEl.innerHTML = '<div style="font-size:0.84rem; font-weight:500; color:var(--neutral-black); margin-bottom:8px;">История демо-заказов</div>' +
          list.map(function (item, idx) {
            return '<div class="history-item"><div><div style="font-weight:500; color:var(--neutral-black);">' + escapeHtml(item.tariffName) + '</div><div class="tabular" style="font-size:0.72rem; color:var(--text-muted);">' + escapeHtml(item.orderId) + ' · ' + escapeHtml(item.email) + '</div></div><button type="button" class="pill-btn pill-outline" style="min-height:32px; padding:4px 10px; font-size:0.74rem;" data-open-history="' + idx + '">Открыть</button></div>';
          }).join('');
      }
    }
  }

  function wireEvents(root) {
    root.querySelectorAll('[data-goto-step]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (state.processing) return;
        state.step = Number(btn.getAttribute('data-goto-step'));
        state.errorMsg = '';
        render();
      });
    });

    root.querySelectorAll('[data-sub152]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setServiceMode('152fz', btn.getAttribute('data-sub152'));
      });
    });

    root.querySelectorAll('[data-select-tariff]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.tariffId = btn.getAttribute('data-select-tariff');
        syncUrlQuery();
        render();
      });
    });

    root.querySelectorAll('[data-next-step]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.step = Number(btn.getAttribute('data-next-step'));
        state.errorMsg = '';
        render();
      });
    });

    root.querySelectorAll('[data-fill-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (state.service === 'law') {
          state.files = [
            { name: 'Договор-поставки-2026-ред4.docx', size: 248000, type: 'docx' },
            { name: 'Претензия-контрагента-от-12.11.pdf', size: 614000, type: 'pdf' }
          ];
          state.taskNote = 'Проверить риски одностороннего изменения цены и неустойки';
        } else {
          state.siteUrl = 'https://axioma-client-demo.ru';
          state.inn = '7734018505';
          state.files = [
            { name: 'Политика-обработки-ПДн-текущая.pdf', size: 312000, type: 'pdf' }
          ];
          state.taskNote = 'Проверить сайт на соответствие 420-ФЗ и подготовить формы согласий';
        }
        state.errorMsg = '';
        render();
      });
    });

    var fileInput = root.querySelector('[data-file-input]');
    if (fileInput) {
      fileInput.addEventListener('change', function () {
        if (fileInput.files && fileInput.files.length) handleFilesAdd(fileInput.files);
      });
    }

    var dz = root.querySelector('#online-dropzone');
    if (dz) {
      dz.addEventListener('dragover', function (e) { e.preventDefault(); dz.classList.add('is-dragover'); });
      dz.addEventListener('dragleave', function () { dz.classList.remove('is-dragover'); });
      dz.addEventListener('drop', function (e) {
        e.preventDefault();
        dz.classList.remove('is-dragover');
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) handleFilesAdd(e.dataTransfer.files);
      });
    }

    root.querySelectorAll('[data-rm-file]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = Number(btn.getAttribute('data-rm-file'));
        state.files.splice(idx, 1);
        render();
      });
    });

    root.querySelectorAll('[data-bind]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        state[inp.getAttribute('data-bind')] = inp.value;
      });
    });

    root.querySelectorAll('[data-bind-check]').forEach(function (chk) {
      chk.addEventListener('change', function () {
        state[chk.getAttribute('data-bind-check')] = chk.checked;
      });
    });

    var goPayBtn = root.querySelector('[data-go-pay]');
    if (goPayBtn) {
      goPayBtn.addEventListener('click', function () {
        var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((state.email || '').trim());
        if (!emailOk) {
          state.errorMsg = 'Укажите корректный e-mail — на него придёт копия отчёта и чек 54-ФЗ.';
          render();
          return;
        }
        if (state.service === '152fz' && !(state.siteUrl || '').trim()) {
          state.errorMsg = 'Укажите адрес сайта для проверки или подставьте тестовый пример.';
          render();
          return;
        }
        if (!state.consentPdn || !state.consentOffer) {
          state.errorMsg = 'Отметьте оба согласия (обработка ПДн по 152-ФЗ и оферта), чтобы перейти к оплате.';
          render();
          return;
        }
        if (state.service === 'law' && state.files.length === 0 && !(state.taskNote || '').trim()) {
          state.errorMsg = 'Прикрепите хотя бы один документ (или нажмите «Подставить тестовый договор»).';
          render();
          return;
        }
        state.errorMsg = '';
        api.uploadMaterials(state.files, {
          siteUrl: state.siteUrl,
          inn: state.inn,
          email: state.email,
          taskNote: state.taskNote
        }).then(function () {
          state.step = 3;
          render();
        });
      });
    }

    root.querySelectorAll('[data-pay-method]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.payMethod = btn.getAttribute('data-pay-method');
        render();
      });
    });

    var confirmPayBtn = root.querySelector('[data-confirm-pay]');
    if (confirmPayBtn) {
      confirmPayBtn.addEventListener('click', function () {
        var tariff = getSelectedTariff();
        var token = ++state.runToken;
        var orderPayload = {
          service: state.service,
          submode: state.submode152,
          tariff: tariff,
          files: state.files.slice(),
          siteUrl: state.siteUrl,
          inn: state.inn,
          email: state.email,
          taskNote: state.taskNote,
          payMethod: state.payMethod
        };

        api.createYooKassaPayment(orderPayload).then(function (payRes) {
          orderPayload.orderId = payRes.orderId;
          state.orderId = payRes.orderId;
          state.step = 4;
          state.processing = true;
          state.report = null;
          state.resultTab = 'site';

          api.runAnalysisJob(
            orderPayload,
            function (stages, stageIdx) {
              state.stages = stages;
              state.stageIdx = stageIdx;
              render();
            },
            function () { return state.runToken !== token; }
          ).then(function (report) {
            if (state.runToken !== token) return;
            api.sendResultEmail(orderPayload, report).then(function (emailMeta) {
              if (state.runToken !== token) return;
              state.processing = false;
              state.report = report;
              state.emailMeta = emailMeta;
              api.saveHistory({
                orderId: state.orderId,
                service: state.service,
                submode: state.submode152,
                tariffId: tariff.id,
                tariffName: tariff.name,
                email: state.email,
                report: report,
                emailMeta: emailMeta
              });
              render();
            });
          });
        });
      });
    }

    root.querySelectorAll('[data-res-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.resultTab = btn.getAttribute('data-res-tab');
        render();
      });
    });

    root.querySelectorAll('[data-download-report]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        downloadDemoReport(btn.getAttribute('data-download-report'));
      });
    });

    var resetBtn = root.querySelector('[data-reset-flow]');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        state.step = 1;
        state.report = null;
        state.processing = false;
        render();
      });
    }
  }

  function render() {
    document.querySelectorAll('[data-online-service]').forEach(function (btn) {
      var active = btn.getAttribute('data-online-service') === state.service;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    var flowEl = document.getElementById('online-flow-mount');
    if (flowEl) {
      flowEl.innerHTML = renderFlowHtml();
      wireEvents(flowEl);
    }
    renderSummaryAndHistory();
  }

  document.querySelectorAll('[data-online-service]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var svc = btn.getAttribute('data-online-service');
      setServiceMode(svc, svc === '152fz' ? state.submode152 : undefined);
    });
  });

  document.addEventListener('click', function (e) {
    var histBtn = e.target.closest('[data-open-history]');
    if (!histBtn) return;
    var list = api.loadHistory();
    var item = list[Number(histBtn.getAttribute('data-open-history'))];
    if (!item) return;
    state.service = item.service;
    state.submode152 = item.submode || '152fz-audit';
    state.tariffId = item.tariffId;
    state.orderId = item.orderId;
    state.email = item.email;
    state.report = item.report;
    state.emailMeta = item.emailMeta;
    state.processing = false;
    state.step = 4;
    state.resultTab = 'site';
    render();
  });

  parseInitialParams();
  render();
})(window);

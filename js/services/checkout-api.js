(function (global) {
  'use strict';

  var Axioma = global.Axioma = global.Axioma || {};

  var STORAGE_KEY = 'axioma_online_orders_v1';

  /**
   * Конфигурация адаптера онлайн-сервисов.
   * Для подключения реальных бэкенда, ЮKassa и SMTP переключите mode на 'live'
   * и замените методы ниже на fetch() к вашим эндпоинтам.
   */
  var CONFIG = {
    mode: 'demo',
    apiBaseUrl: '/api',
    endpoints: {
      upload: '/api/online/materials',
      createPayment: '/api/payments/yookassa/create',
      jobStatus: '/api/online/jobs',
      sendEmail: '/api/online/notifications/email'
    }
  };

  /**
   * Реальные тарифы 152-ФЗ взяты с axioma-ai.ru/152fz-check (сценарии A и B).
   * Для AXIOMA LAW публичных цен на сайте нет — помечены как демо-тарифы.
   */
  var TARIFFS = {
    law: [
      {
        id: 'law-contract',
        service: 'law',
        submode: 'law',
        name: 'Проверка договора',
        badge: 'Демо-тариф',
        badgeType: 'demo',
        price: 9900,
        priceNote: 'ориентир демо · без НДС',
        eta: '~2 мин',
        features: [
          'Скоринг по 12 факторам риска',
          'Цитаты пунктов и ссылки на ГК / АПК РФ',
          'Протокол разногласий в .docx и .html'
        ],
        deliverables: [
          'Отчёт по 12 факторам риска',
          'Протокол разногласий (.docx)',
          'Копия результата на e-mail'
        ]
      },
      {
        id: 'law-opinion',
        service: 'law',
        submode: 'law',
        name: 'Правовое заключение',
        badge: 'Популярный · Демо',
        badgeType: 'demo',
        price: 24900,
        priceNote: 'ориентир демо · без НДС',
        eta: '~4 мин',
        features: [
          '5-канальная сверка норм на дату',
          'Подбор релевантной практики ВС РФ',
          'Заключение с метками достоверности'
        ],
        deliverables: [
          'Правовое заключение (.docx / .pdf)',
          'Реестр норм и практики ВС РФ',
          'Копия результата на e-mail'
        ]
      },
      {
        id: 'law-litigation',
        service: 'law',
        submode: 'law',
        name: 'Заключение + процессуальный пакет',
        badge: 'Демо-тариф',
        badgeType: 'demo',
        price: 49900,
        priceNote: 'ориентир демо · без НДС',
        eta: '~7 мин',
        features: [
          'Полное правовое заключение по делу',
          'Проекты претензии, иска или жалобы',
          'Расчёт госпошлины и ст. 395 ГК РФ'
        ],
        deliverables: [
          'Правовое заключение',
          'Пакет процессуальных документов',
          'Расчёт госпошлины и процентов'
        ]
      }
    ],
    '152fz-audit': [
      {
        id: 'fz-express',
        service: '152fz',
        submode: '152fz-audit',
        name: 'Экспресс-проверка сайта',
        badge: 'Бесплатно · axioma-ai.ru',
        badgeType: 'gain',
        price: 0,
        priceNote: 'сценарий A · 5 минут',
        eta: '~1 мин',
        features: [
          '6 базовых модулей проверки сайта',
          'Проверка политики ПДн и форм',
          'Первичная сводка рисков по 152-ФЗ'
        ],
        deliverables: [
          'Экспресс-отчёт по 6 модулям',
          'Список критичных замечаний',
          'Отправка отчёта на e-mail'
        ]
      },
      {
        id: 'fz-standard',
        service: '152fz',
        submode: '152fz-audit',
        name: 'Проверка «Стандарт»',
        badge: 'Популярный · axioma-ai.ru',
        badgeType: 'gain',
        price: 50000,
        priceNote: 'без НДС · тариф axioma-ai.ru',
        eta: '~3 мин',
        features: [
          '22 модуля проверки сайта и трекеров',
          'Полная картина рисков и штрафов 420-ФЗ',
          'Расчёт рисков по ст. 13.11 КоАП РФ'
        ],
        deliverables: [
          'Отчёт по 22 модулям',
          'Таблица штрафов по ст. 13.11 КоАП',
          'Копия отчёта на e-mail'
        ]
      },
      {
        id: 'fz-deep',
        service: '152fz',
        submode: '152fz-audit',
        name: 'Полная проверка (Deep)',
        badge: '54 модуля · axioma-ai.ru',
        badgeType: 'gain',
        price: 75000,
        priceNote: 'без НДС · тариф axioma-ai.ru',
        eta: '~5 мин',
        features: [
          '42 модуля по 152-ФЗ + 12 по безопасности',
          'ИИ-оценка полноты политики ПДн',
          'Пакет доказательств и отчёт для РКН'
        ],
        deliverables: [
          'Отчёт по 54 модулям (PDF/HTML)',
          'ИИ-оценка политики ПДн',
          'Пакет доказательств для РКН'
        ]
      }
    ],
    '152fz-docs': [
      {
        id: 'fz-pack-std',
        service: '152fz',
        submode: '152fz-docs',
        name: 'Пакет «Стандарт»',
        badge: 'Доступ 30 дн. · axioma-ai.ru',
        badgeType: 'gain',
        price: 14900,
        priceNote: 'сценарий B · автозаполнение по ИНН',
        eta: '~2 мин',
        features: [
          '7 базовых шаблонов DOCX по 152-ФЗ',
          'Политика ПДн, согласия, формы сайта',
          'Автоподстановка реквизитов по ИНН'
        ],
        deliverables: [
          '7 готовых документов DOCX',
          'Инструкция по размещению',
          'Копия архива на e-mail'
        ]
      },
      {
        id: 'fz-pack-pro',
        service: '152fz',
        submode: '152fz-docs',
        name: 'Пакет «Профессиональный»',
        badge: 'Рекомендуем · axioma-ai.ru',
        badgeType: 'gain',
        price: 39900,
        priceNote: 'доступ 60 дн. · тариф axioma-ai.ru',
        eta: '~3 мин',
        features: [
          '23 шаблона DOCX с реквизитами компании',
          'Приказы, журналы, регламенты ответов',
          'Уведомление для подачи в РКН'
        ],
        deliverables: [
          '23 документа DOCX',
          'Проект уведомления в РКН',
          'Копия архива на e-mail'
        ]
      },
      {
        id: 'fz-pack-prem',
        service: '152fz',
        submode: '152fz-docs',
        name: 'Пакет «Premium»',
        badge: '33 шаблона · axioma-ai.ru',
        badgeType: 'gain',
        price: 89900,
        priceNote: 'доступ 90 дн. · тариф axioma-ai.ru',
        eta: '~4 мин',
        features: [
          'Полный комплект из 33 шаблонов DOCX',
          'Спецкатегории, биометрия, трансграничка',
          'Регламенты инцидентов 24 / 72 ч'
        ],
        deliverables: [
          '33 документа DOCX',
          'Регламенты инцидентов 24/72 ч',
          'Копия архива на e-mail'
        ]
      }
    ]
  };

  function buildDemoReport(order) {
    var fileLabel = order.files.length
      ? order.files.map(function (f) { return f.name; }).join(', ')
      : (order.siteUrl || 'Материалы по задаче');
    var siteLabel = order.siteUrl || 'company-site.ru';
    var innLabel = order.inn || '7734018505';

    if (order.service === 'law') {
      return {
        title: 'Правовой разбор: ' + order.tariff.name,
        emailSubject: '[' + order.orderId + '] Готов результат AXIOMA LAW — ' + order.tariff.name,
        kpis: [
          { label: 'Статус проверки', val: 'Завершено', dark: true },
          { label: 'Проверено норм', val: '18 актов', dark: false },
          { label: 'Критических рисков', val: '2 флага', dark: false },
          { label: 'Точность сверки', val: '5 каналов', dark: false }
        ],
        contextLine: 'Проанализированные файлы: ' + fileLabel + (order.taskNote ? ' · Запрос: «' + order.taskNote + '»' : ''),
        findings: [
          {
            sev: 'high',
            sevLabel: 'Высокий риск',
            title: 'Одностороннее изменение цены и сроков поставки без предельного порога',
            norm: 'ст. 310, п. 1 ст. 424 ГК РФ · Постановление Пленума ВС РФ № 54',
            detail: 'В материалах («' + (order.files[0] ? order.files[0].name : 'Договор.docx') + '») условие о пересмотре стоимости не ограничено индексом или согласием заказчика, что создаёт риск неконтролируемого удорожания.'
          },
          {
            sev: 'med',
            sevLabel: 'Рекомендуется правка',
            title: 'Несимметричная неустойка 0,5% в день за просрочку оплаты без верхнего лимита',
            norm: 'ст. 330, ст. 333 ГК РФ · Обзор судебной практики ВС РФ',
            detail: 'Рекомендуется снизить ставку до 0,1% в день и зафиксировать предельный размер ответственности на уровне 10% от суммы этапа.'
          },
          {
            sev: 'ok',
            sevLabel: 'Проверено',
            title: 'Подсудность и досудебный претензионный порядок соответствуют АПК РФ',
            norm: 'ч. 5 ст. 4 АПК РФ · ст. 37 АПК РФ',
            detail: 'Претензионный срок 15 календарных дней и договорная подсудность сформулированы корректно.'
          }
        ],
        recommendation: 'Направить контрагенту приложенный протокол разногласий до подписания договора. При возникновении спора приложить расчёт процентов по ст. 395 ГК РФ и претензию по шаблону.',
        attachmentNames: ['AXIOMA-LAW-Отчёт-' + order.orderId + '.html', 'Протокол-разногласий-' + order.orderId + '.txt']
      };
    }

    if (order.submode === '152fz-docs') {
      var tplCount = order.tariff.id === 'fz-pack-prem' ? '33 файла' : (order.tariff.id === 'fz-pack-pro' ? '23 файла' : '7 файлов');
      var accessDays = order.tariff.id === 'fz-pack-prem' ? '90 дн.' : (order.tariff.id === 'fz-pack-pro' ? '60 дн.' : '30 дн.');
      return {
        title: 'Сформирован комплект документов 152-ФЗ: ' + order.tariff.name,
        emailSubject: '[' + order.orderId + '] Готов пакет документов 152-ФЗ (' + order.tariff.name + ')',
        kpis: [
          { label: 'Собрано шаблонов', val: tplCount, dark: true },
          { label: 'ИНН оператора', val: innLabel, dark: false },
          { label: 'Соответствие 420-ФЗ', val: 'Актуально', dark: false },
          { label: 'Срок доступа', val: accessDays, dark: false }
        ],
        contextLine: 'Реквизиты применены для ИНН ' + innLabel + ' (сайт: ' + siteLabel + ')' + (order.files.length ? ' · Загружены файлы: ' + fileLabel : ''),
        findings: [
          {
            sev: 'ok',
            sevLabel: 'Сформировано',
            title: 'Политика обработки ПДн и уведомление о cookie для сайта ' + siteLabel,
            norm: 'ч. 2 ст. 18.1 152-ФЗ · Приказ РКН № 180',
            detail: 'Прописаны цели, категории субъектов, сроки хранения, порядок уничтожения ПДн и реквизиты оператора (ИНН ' + innLabel + ').'
          },
          {
            sev: 'ok',
            sevLabel: 'Сформировано',
            title: 'Раздельные согласия в формах обратной связи, оплаты и рассылки',
            norm: 'ч. 1 ст. 9 152-ФЗ · ст. 13.11 КоАП РФ',
            detail: 'Исключены объединённые чекбоксы — согласие на обработку ПДн отделено от маркетинговых рассылок.'
          },
          {
            sev: 'med',
            sevLabel: 'Следующий шаг',
            title: 'Подача сведений об изменении или первичное уведомление в реестр РКН',
            norm: 'ч. 1 и ч. 7 ст. 22 152-ФЗ',
            detail: 'Черновик уведомления для портала pd.rkn.gov.ru приложен к сформированному комплекту.'
          }
        ],
        recommendation: 'Разместите политику в подвале сайта ' + siteLabel + ', замените чекбоксы под формами и подпишите приказы о назначении ответственного за организацию обработки ПДн.',
        attachmentNames: ['Пакет-152ФЗ-' + order.orderId + '.html', 'Реестр-документов-' + order.orderId + '.txt']
      };
    }

    var modDepth = order.tariff.id === 'fz-deep' ? '54 модуля' : (order.tariff.id === 'fz-standard' ? '22 модуля' : '6 модулей');
    return {
      title: 'Отчёт аудита 152-ФЗ для ' + siteLabel + ' (' + order.tariff.name + ')',
      emailSubject: '[' + order.orderId + '] Отчёт проверки 152-ФЗ для ' + siteLabel,
      kpis: [
        { label: 'Общий риск штрафа', val: 'до 6,7 млн ₽', dark: true },
        { label: 'Найдено нарушений', val: '4 критичных', dark: false },
        { label: 'Статус в РКН', val: 'Требует сверки', dark: false },
        { label: 'Глубина проверки', val: modDepth, dark: false }
      ],
      contextLine: 'Проверенный ресурс: ' + siteLabel + (order.files.length ? ' · Документы: ' + fileLabel : ''),
      findings: [
        {
          sev: 'high',
          sevLabel: 'Штраф до 700 000 ₽',
          title: 'Скрипты аналитики загружаются до согласия в cookie-баннере',
          norm: 'ч. 1 ст. 13.11 КоАП РФ · ч. 1 ст. 9 152-ФЗ',
          detail: 'На главной странице ' + siteLabel + ' счётчики инициализируются при первом открытии без явного согласия посетителя.'
        },
        {
          sev: 'high',
          sevLabel: 'Штраф до 6 000 000 ₽',
          title: 'Отсутствует явное подтверждение локализации баз ПДн и реквизиты оператора в политике',
          norm: 'ч. 5 ст. 18 152-ФЗ · ч. 8 ст. 13.11 КоАП РФ (ред. 420-ФЗ)',
          detail: 'В тексте политики ПДн не указан адрес ЦОД на территории РФ и контакт ответственного лица для отзывов согласия.'
        },
        {
          sev: 'med',
          sevLabel: 'Штраф до 300 000 ₽',
          title: 'Не заполнена ссылка на реестровую запись оператора ПДн в РКН',
          norm: 'ч. 1 ст. 22 152-ФЗ · ч. 10 ст. 13.11 КоАП РФ',
          detail: 'Рекомендуется сверить сведения на pd.rkn.gov.ru и добавить номер записи в футер и политику сайта.'
        }
      ],
      recommendation: 'Настроить отложенную загрузку трекеров до клика по cookie-баннеру, обновить политику конфиденциальности по ч. 2 ст. 18.1 152-ФЗ и повторно запустить проверку.',
      attachmentNames: ['Аудит-152ФЗ-' + order.orderId + '.html', 'План-исправлений-' + order.orderId + '.txt']
    };
  }

  function loadHistory() {
    try {
      return JSON.parse(global.localStorage.getItem(STORAGE_KEY) || '[]');
    } catch (e) {
      return [];
    }
  }

  function saveHistory(entry) {
    try {
      var list = loadHistory().filter(function (x) { return x.orderId !== entry.orderId; });
      list.unshift(entry);
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 6)));
    } catch (e) {}
  }

  Axioma.checkoutApi = {
    CONFIG: CONFIG,
    TARIFFS: TARIFFS,
    loadHistory: loadHistory,
    saveHistory: saveHistory,

    uploadMaterials: function (files, meta) {
      return Promise.resolve({
        draftId: 'DRF-' + Math.floor(100000 + Math.random() * 900000),
        files: (files || []).map(function (f) {
          return { name: f.name, size: f.size, type: f.type };
        }),
        meta: meta || {},
        createdAt: new Date().toISOString()
      });
    },

    createYooKassaPayment: function (order) {
      var num = 'AX-2026-' + Math.floor(1000 + Math.random() * 9000);
      return Promise.resolve({
        orderId: num,
        paymentId: 'yk_demo_' + Date.now(),
        status: order.tariff.price === 0 ? 'free_approved' : 'succeeded_demo',
        method: order.payMethod,
        amount: order.tariff.price,
        confirmationUrl: null
      });
    },

    runAnalysisJob: function (order, onStage, shouldCancel) {
      var stages = order.service === 'law'
        ? [
            'Извлечение текста и реквизитов из загруженных документов',
            '5-канальная сверка действующих редакций ГК, АПК и Пленумов ВС РФ',
            'Формирование риск-флагов, выводов и проекта документа',
            'Генерация итогового отчёта и отправка копии на e-mail'
          ]
        : [
            order.submode === '152fz-audit'
              ? 'Сканирование URL и проверка форм, cookie и трекеров'
              : 'Заполнение реквизитов оператора по ИНН и профилю обработки',
            'Сверка требований 152-ФЗ, 420-ФЗ и приказов РКН / ФСТЭК',
            order.submode === '152fz-audit'
              ? 'Расчёт рисков штрафов по ст. 13.11 КоАП РФ'
              : 'Сборка комплекта DOCX-шаблонов для публикации и РКН',
            'Публикация результата в личном окне и отправка письма на e-mail'
          ];

      return new Promise(function (resolve) {
        var idx = 0;
        function step() {
          if (shouldCancel && shouldCancel()) return;
          if (onStage) onStage(stages, idx, false);
          if (idx < stages.length - 1) {
            idx += 1;
            global.setTimeout(step, 540);
          } else {
            global.setTimeout(function () {
              if (shouldCancel && shouldCancel()) return;
              if (onStage) onStage(stages, stages.length, true);
              resolve(buildDemoReport(order));
            }, 460);
          }
        }
        step();
      });
    },

    sendResultEmail: function (order, report) {
      return Promise.resolve({
        from: 'AXIOMA AI <robot@axioma-ai.ru>',
        to: order.email,
        subject: report.emailSubject,
        deliveredAt: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
      });
    }
  };
})(window);

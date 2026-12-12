# AXIOMA AI — Модульная архитектура сайта (Светлый архитектурный минимализм + Liquid Glass)

## Структура проекта

```
axioma-site/
├── index.html                  # Главная страница (Band 1–9, единая верхняя Liquid Glass навигация)
├── online.html                 # Страница онлайн-сервисов (ИИ-юрист AXIOMA LAW и проверка/пакеты 152-ФЗ)
├── articles.html               # Портал базы знаний (31 материал: статьи, справочник 152-ФЗ, исследования, кейсы)
├── assets/
│   └── images/                 # Локальные изображения и портрет основателя
├── css/
│   ├── tokens.css              # Цветовые токены, типографика, кривые анимации, отступы
│   ├── base.css                # Сброс стилей, базовая типографика, focus-visible, skip-link, reduced-motion
│   ├── components.css          # Кнопки, бейджи, эффекты рифлёного стекла/призмы, модальный ридер статей
│   ├── liquid-glass-nav.css    # Верхняя Liquid Glass панель, адаптивная тема dark/light, скользящая линза, мобильная шторка
│   ├── sections.css            # Секции главной страницы (Hero, Проблема, Пирамида, Кокпит, Орбита ОС РФ, Услуги, Кейсы, База, Контакты)
│   ├── catalog-glass.css       # Каталог 8 продуктов в стиле Obsidian Ambient + Liquid Glass
│   ├── online.css              # Стили страницы онлайн-оформления и выдачи результата (online.html)
│   └── articles.css            # Стили портала базы знаний articles.html
└── js/
    ├── data/
    │   ├── content.js          # Полная база контента (31 материал + продукты и услуги)
    │   ├── blocks.js           # Рендерер структурных блоков статей и перекрёстных ссылок
    │   └── catalog.js          # Каталог модулей пирамиды, отраслей, архитектуры ОС РФ и 9 услуг
    ├── services/
    │   └── checkout-api.js     # Адаптер онлайн-оформления (демо-режим ЮKassa, загрузка, запуск анализа, отправка e-mail)
    ├── components/
    │   ├── liquid-glass-nav.js # Адаптация темы шапки к секциям, скользящая линза, блик от курсора, мобильная шторка
    │   ├── reader-modal.js     # Полноэкранная модалка чтения статей, кейсов, услуг и продуктов
    │   └── tagline-reveal.js   # Пословное проявление цитаты при прокрутке
    ├── sections/
    │   ├── ecosystem.js        # 5-карточная пирамида продуктов и отраслевой селектор
    │   ├── cockpit.js          # Интерактивный кокпит «Радар управления» и передача поручений в 1С
    │   ├── enclave.js          # Полукруговая схема закрытого контура и российских ОС
    │   ├── services-cases.js   # Фильтр 9 услуг, карточки 8 продуктов и переключатель 5 кейсов
    │   ├── knowledge-index.js  # Превью базы знаний на главной странице
    │   └── conversion.js       # Калькулятор ROI, аккордеон шагов и форма связи 152-ФЗ
    └── pages/
        ├── home.js             # Инициализация главной страницы
        ├── online.js           # Логика страницы online.html
        └── articles.js         # Логика портала articles.html
```

## Подключение реальной ЮKassa, бэкенда и почты

Вся логика интеграции изолирована в `js/services/checkout-api.js` (`window.Axioma.checkoutApi`).
Для перехода из демонстрационного режима в боевой замените тела четырёх методов:
- `uploadMaterials(files, meta)` → `POST` с `FormData` в ваше объектное хранилище / API.
- `createYooKassaPayment(order)` → `POST` на ваш сервер создания платежа ЮKassa (`confirmation.confirmation_url` и `return_url` вида `https://axioma-ai.ru/online.html?order=<id>`).
- `runAnalysisJob(order, onStage, shouldCancel)` → polling/SSE статуса реального воркера AXIOMA LAW / Сканера 152-ФЗ.
- `sendResultEmail(order, report)` → вызов почтового сервиса (SMTP / Unisender / Dashamail и т.п.) на стороне сервера.

## Локальный запуск

Сайт не требует сборки и работает как через локальный HTTP-сервер, так и при прямом открытии `index.html` в браузере:

```bash
python3 -m http.server 8080 --directory axioma-site
```

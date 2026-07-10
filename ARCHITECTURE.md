# معماری پروژه ایران‌نامه

## چرا دو بخش جدا (frontend دمو / backend واقعی)؟

فایلی که مستقیم با دوبار کلیک باز می‌شود (پروتکل `file://`) به دلایل امنیتی مرورگرها نمی‌تواند به سرورهای خارجی درخواست بزند یا از ماژول‌های ES وارد (`import/export`) به‌صورت پویا بارگذاری کند. برای همین:

- تمام فایل‌های جاوااسکریپت در `frontend/assets/js` به‌صورت **اسکریپت کلاسیک** نوشته شده‌اند (نه ES Module) و همه چیز را روی یک فضای نام مشترک `window.IranNameh` سوار می‌کنند. این یعنی صرفاً با تگ‌های `<script src="...">` به ترتیب درست بارگذاری می‌شوند و در `file://` هم بدون خطای CORS اجرا می‌شوند.
- داده‌ی اخبار دمو مستقیماً در یک فایل جاوااسکریپت (`data/news-data.js`) تعریف شده، نه یک فایل JSON جدا که نیاز به `fetch` داشته باشد (چون `fetch` هم روی `file://` در بسیاری از مرورگرها مسدود است).

## نقشه‌ی وابستگی اسکریپت‌ها (ترتیب بارگذاری در هر صفحه)

```
data/news-data.js
data/history-data.js
data/chatbot-responses.js
      │
core/storage.js
core/state.js
core/i18n.js
      │
modules/theme-switcher.js
modules/font-scaler.js
modules/ticker.js
modules/search.js
modules/accessibility.js
modules/audio-nav.js
modules/news-loader.js
      │
components/news-card.js
components/category-menu.js
components/accessibility-toolbar.js
components/chatbot-widget.js
      │
main.js   ← نقطه‌ی شروع؛ بر اساس data-page روی <body> تصمیم می‌گیرد چه چیزی رندر شود
```

## چرا صفحات fa/ و en/ جدا هستند، نه یک صفحه با تعویض زبان زنده؟

برای یک سایت خبری بزرگ، صفحات جدا برای هر زبان (`pages/fa/*.html` و `pages/en/*.html`) از نظر سئو و سادگی نگهداری بهتر از تعویض زبان با جاوااسکریپت روی یک صفحه است، و دقیقاً همان الگویی است که سایت‌های خبری بزرگ واقعی (نسخه فارسی/انگلیسی BBC و مشابه آن) استفاده می‌کنند. سوییچ زبان (`#langSwitch` در هدر) مسیر معادل را در پوشه‌ی زبان دیگر می‌سازد.

## معماری بک‌اند واقعی (`backend/`)

```
server.js                 نقطه ورود: Express + Socket.io + اتصال Mongo
config/
  db.js                   اتصال Mongoose
  sources.js              فهرست فیدهای RSS و تنظیمات NewsAPI
models/
  Article.js              مدل خبر (یکتا بر اساس link برای جلوگیری از تکرار)
  Source.js               وضعیت هر منبع خبری (آخرین اجرا، خطا و ...)
  ChatLog.js               تاریخچه گفتگو با ربات
services/
  rssAggregator.js         واکشی و ذخیره‌ی RSS با upsert
  newsApiAggregator.js     واکشی اختیاری از NewsAPI
  scheduler.js             زمان‌بندی node-cron برای هر دو aggregator
  aiChatService.js         پاسخ‌دهی ربات از دیتابیس، یا هوش مصنوعی خارجی (اختیاری)
sockets/index.js           رویدادهای Socket.io: news:update ، chat:message/chat:reply
routes/ + controllers/     REST API: /api/news ، /api/chat ، /api/sources
```

## جریان داده در نسخه واقعی

```
RSS فیدها / NewsAPI  →  aggregator سرویس‌ها  →  MongoDB (Article)
                                   │
                                   ├──► REST API  →  فرانت‌اند (fetch)
                                   └──► Socket.io "news:update"  →  فرانت‌اند (زنده، بدون رفرش)
```

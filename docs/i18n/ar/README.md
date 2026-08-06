<!-- docs-i18n: generated translation — do not edit by hand.
     locale: ar
     source: README.md (c6be6b9709101fb7)
     model: gpt-4o
     generated: 2026-07-31T13:04:52.716Z
     Edit README.md and re-run `docs-i18n translate` instead. -->

> 🌐 This is a generated translation. The canonical document is [README.md](../../../README.md).

<!-- docs-i18n:switcher -->
<p align="center"><sub><a href="../../../README.md">English</a> · <a href="../ru/README.md">Русский</a> · <a href="../ro/README.md">Română</a> · <a href="../de/README.md">Deutsch</a> · <a href="../es/README.md">Español</a> · <a href="../fr/README.md">Français</a> · <a href="../it/README.md">Italiano</a> · <a href="../pt/README.md">Português</a> · <a href="../uk/README.md">Українська</a> · <a href="../pl/README.md">Polski</a> · <a href="../tr/README.md">Türkçe</a> · <a href="../sv/README.md">Svenska</a> · <a href="../nl/README.md">Nederlands</a> · <a href="../el/README.md">Ελληνικά</a> · <b>العربية</b> · <a href="../he/README.md">עברית</a></sub></p>
<!-- /docs-i18n:switcher -->

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo-white.png">
    <img src="docs/logo-dark.png" alt="Ridewolf" width="260">
  </picture>
  <h1>cf-deploy-notify</h1>
  <p>إشعارات Telegram لكل نشر Cloudflare في حسابك.<br>
  يكتشف تلقائيًا جميع مشاريع Pages و Workers scripts، ولا يفقد أي نشر<br>
  بين الاستطلاعات، ويحرر رسائله الخاصة عند انتهاء البناء. بدون تبعيات.</p>
</div>

<p align="center">
  <a href="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6">
  <img alt="Platform" src="https://img.shields.io/badge/platform-Cloudflare%20Workers-f38020">
  <img alt="Dependencies" src="https://img.shields.io/badge/dependencies-0-3fb950">
  <a href="LICENSE"><img alt="license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

---

عامل يقوم باستطلاع API الخاص بـ Cloudflare على كرون، يكتشف النشرات الجديدة عبر
**الحساب بالكامل**، وينشرها في دردشة Telegram:

```
✅ my-app • Pages production

🚦 Status: success
🖖 Branch: main @ abcdef1
🔗 URL: https://my-app.pages.dev
⏱ Time: 31/07/2026, 10:04
```

النشر الذي يصل كـ `⚒️ building` لا يرسل رسالة ثانية عند الانتهاء —
العامل **يحرر الأصل** إلى `✅ success` أو `❌ failure`.

## البداية السريعة

يتطلب [Bun](https://bun.sh) وحساب Cloudflare.

```bash
git clone https://github.com/Ridewolf/cf-deploy-notify.git
cd cf-deploy-notify && bun install

wrangler kv namespace create STATE       # paste the id into wrangler.jsonc
# edit wrangler.jsonc: CF_ACCOUNT_ID, CHAT_ID
wrangler secret put CF_API_TOKEN         # Pages:Read + Workers Scripts:Read
wrangler secret put BOT_TOKEN            # from @BotFather
bun run deploy
```

هذا هو الإعداد الكامل — لا توجد webhooks لكل مشروع لتكوينها. يتم التقاط المشاريع الجديدة
تلقائيًا في الاستطلاع التالي.

## كيف يبقى صحيحًا

- **لا فقدان للنشرات.** يحتفظ العامل بمؤشر لكل مشروع في KV ويمر عبر
  قائمة النشر وصولاً إليه — ثلاث نشرات بين استطلاعين تعني ثلاث
  إشعارات، بترتيب زمني. إذا سقط المؤشر خارج النافذة المسترجعة،
  فإنه يعلن فقط عن الأحدث بدلاً من التخمين.
- **لا رسائل مكررة.** يتم الإعلان عن نشرات Pages مرة واحدة؛ انتقال الحالة
  `building → success/failure` يحرر الرسالة الحالية عبر `editMessageText`.
- **لا فشل متسلسل.** الاكتشاف والفحوصات لكل مشروع تعمل تحت
  `Promise.allSettled` — مشروع واحد مكسور يبلغ عن خطأ في الملخص ولا
  يعيق الباقي.
- **تثبيت هادئ.** في المرة الأولى التي يُرى فيها مشروع يتم زرع مؤشره بصمت —
  لا يوجد بريد عشوائي تاريخي في اليوم الأول.

## سطح HTTP

| المسار | الغرض |
| --- | --- |
| `GET /api/health` | الحياة. |
| `GET /api/check-deploys` | تفعيل استطلاع يدويًا. |
| `POST /api/deploy-webhook` | تفعيل من CI للحصول على إشعارات فورية؛ محمي بواسطة `X-Webhook-Secret` عندما يتم تعيين `DEPLOY_WEBHOOK_SECRET`. |

## التكوين

كل شيء موجود في [wrangler.jsonc](wrangler.jsonc) (مشروح) — معرف الحساب، معرف الدردشة،
قائمة الاستبعاد، تردد الاستطلاع، المنطقة الزمنية/اللغة للرسائل. الأسرار (`CF_API_TOKEN`،
`BOT_TOKEN`، اختياري `DEPLOY_WEBHOOK_SECRET`) تمر عبر `wrangler secret put`، ولا تدخل
في الملف.

## الوثائق

- [الهيكلية](docs/architecture.md) — نموذج المؤشر، دورة حياة الرسالة، عزل الفشل،
  والواجهات التي تجعل كل ذلك قابلاً للاختبار.

## لماذا بنينا هذا

في [Ridewolf](https://ridewolf.com) عشرات مشاريع Pages و Workers تنشر عدة
مرات في اليوم، و"هل بناء لوحة التحكم أصبح أخضر بالفعل؟" كان يتم الإجابة عليه
بفتح وحدة تحكم Cloudflare. نقل هذا العامل الإجابة إلى دردشة الفريق —
ولأنه يكتشف المشاريع بدلاً من تكوينها لكل مشروع، لم يحتج
أبدًا إلى صيانة عندما تم شحن شيء جديد.

## المساهمة

المساهمات مرحب بها — انظر [دليل المساهمة](https://github.com/Ridewolf/.github/blob/main/CONTRIBUTING.md).
قم بتشغيل `bun test`، `bun run lint`، `bun run typecheck` قبل PR. قضايا الأمان:
[SECURITY.md](https://github.com/Ridewolf/.github/blob/main/SECURITY.md) — أبدًا في قضية عامة.

## الترخيص

[MIT](LICENSE) © [Ridewolf](https://ridewolf.com)

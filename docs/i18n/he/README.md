<!-- docs-i18n: generated translation — do not edit by hand.
     locale: he
     source: README.md (c6be6b9709101fb7)
     model: gpt-4o
     generated: 2026-07-31T13:05:02.514Z
     Edit README.md and re-run `docs-i18n translate` instead. -->

> 🌐 This is a generated translation. The canonical document is [README.md](../../../README.md).

<!-- docs-i18n:switcher -->
<p align="center"><sub><a href="../../../README.md">English</a> · <a href="../ru/README.md">Русский</a> · <a href="../ro/README.md">Română</a> · <a href="../de/README.md">Deutsch</a> · <a href="../es/README.md">Español</a> · <a href="../fr/README.md">Français</a> · <a href="../it/README.md">Italiano</a> · <a href="../pt/README.md">Português</a> · <a href="../uk/README.md">Українська</a> · <a href="../pl/README.md">Polski</a> · <a href="../tr/README.md">Türkçe</a> · <a href="../sv/README.md">Svenska</a> · <a href="../nl/README.md">Nederlands</a> · <a href="../el/README.md">Ελληνικά</a> · <a href="../ar/README.md">العربية</a> · <b>עברית</b></sub></p>
<!-- /docs-i18n:switcher -->

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo-white.png">
    <img src="docs/logo-dark.png" alt="Ridewolf" width="260">
  </picture>
  <h1>cf-deploy-notify</h1>
  <p>התראות Telegram עבור כל פריסה של Cloudflare בחשבונך.<br>
  מזהה אוטומטית את כל פרויקטי Pages וסקריפטים של Workers, לעולם לא מפספס פריסה<br>
  בין סקרים, ועורך את ההודעות שלו כשהבניות מסתיימות. ללא תלות.</p>
</div>

<p align="center">
  <a href="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6">
  <img alt="Platform" src="https://img.shields.io/badge/platform-Cloudflare%20Workers-f38020">
  <img alt="Dependencies" src="https://img.shields.io/badge/dependencies-0-3fb950">
  <a href="LICENSE"><img alt="license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

---

עובד שמבצע סקרים ל-API של Cloudflare על בסיס cron, מזהה פריסות חדשות בכל
**החשבון שלך**, ומפרסם אותן בצ'אט של Telegram:

```
✅ my-app • Pages production

🚦 Status: success
🖖 Branch: main @ abcdef1
🔗 URL: https://my-app.pages.dev
⏱ Time: 31/07/2026, 10:04
```

פריסה שמגיעה כ-`⚒️ building` לא שולחת הודעה שנייה כשהיא מסתיימת —
העובד **עורך את המקורית** ל-`✅ success` או `❌ failure`.

## התחלה מהירה

נדרש [Bun](https://bun.sh) וחשבון Cloudflare.

```bash
git clone https://github.com/Ridewolf/cf-deploy-notify.git
cd cf-deploy-notify && bun install

wrangler kv namespace create STATE       # paste the id into wrangler.jsonc
# edit wrangler.jsonc: CF_ACCOUNT_ID, CHAT_ID
wrangler secret put CF_API_TOKEN         # Pages:Read + Workers Scripts:Read
wrangler secret put BOT_TOKEN            # from @BotFather
bun run deploy
```

זה כל ההגדרה — אין צורך להגדיר webhooks לכל פרויקט. פרויקטים חדשים מזוהים
אוטומטית בסקר הבא.

## איך זה נשאר נכון

- **אין פריסות אבודות.** העובד שומר סמן לכל פרויקט ב-KV ועובר על רשימת
  הפריסות עד אליו — שלוש פריסות בין שני סקרים משמעותן שלוש
  התראות, בסדר כרונולוגי. אם הסמן יוצא מהחלון שנשלף,
  הוא מכריז רק על האחרונה במקום לנחש.
- **אין הודעות כפולות.** פריסות Pages מוכרזות פעם אחת; המעבר במצב
  `building → success/failure` עורך את ההודעה הקיימת דרך `editMessageText`.
- **אין כשלי שרשרת.** גילוי ובדיקות לכל פרויקט מתבצעים תחת
  `Promise.allSettled` — פרויקט שבור אחד מדווח על שגיאה בסיכום ולעולם
  לא חוסם את השאר.
- **התקנה שקטה.** בפעם הראשונה שפרויקט מזוהה, הסמן שלו מוזן בשקט —
  אין ספאם היסטורי ביום הראשון.

## ממשק HTTP

| נתיב | מטרה |
| --- | --- |
| `GET /api/health` | חיות. |
| `GET /api/check-deploys` | להפעיל סקר ידנית. |
| `POST /api/deploy-webhook` | להפעיל מ-CI להתראות מיידיות; מוגן על ידי הכותרת `X-Webhook-Secret` כאשר `DEPLOY_WEBHOOK_SECRET` מוגדר. |

## תצורה

הכל נמצא ב-[wrangler.jsonc](wrangler.jsonc) (מוערך) — מזהה חשבון, מזהה צ'אט,
רשימת אי הכללה, תדירות סקרים, אזור זמן/שפה של הודעות. סודות (`CF_API_TOKEN`,
`BOT_TOKEN`, אופציונלי `DEPLOY_WEBHOOK_SECRET`) עוברים דרך `wrangler secret put`, לעולם
לא לקובץ.

## תיעוד

- [ארכיטקטורה](docs/architecture.md) — מודל הסמן, מחזור חיי הודעה, בידוד כשל,
  והממשקים שהופכים את הכל לבדיק.

## למה בנינו את זה

ב-[Ridewolf](https://ridewolf.com) תריסר פרויקטי Pages ו-Workers נפרסים פעמים רבות ביום,
ו-"האם הבנייה בלוח המחוונים באמת הצליחה?" המשיכה להיענות על ידי פתיחת
הקונסולה של Cloudflare. עובד זה העביר את התשובה לצ'אט הצוות —
ובגלל שהוא מזהה פרויקטים במקום להיות מוגדר לכל פרויקט, הוא מעולם לא נזקק
לתחזוקה כאשר משהו חדש נשלח.

## תרומה

תרומות מתקבלות בברכה — ראה את [מדריך התרומה](https://github.com/Ridewolf/.github/blob/main/CONTRIBUTING.md).
הרץ `bun test`, `bun run lint`, `bun run typecheck` לפני PR. בעיות אבטחה:
[SECURITY.md](https://github.com/Ridewolf/.github/blob/main/SECURITY.md) — לעולם לא בבעיה ציבורית.

## רישיון

[MIT](LICENSE) © [Ridewolf](https://ridewolf.com)

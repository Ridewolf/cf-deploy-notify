<!-- docs-i18n: generated translation — do not edit by hand.
     locale: el
     source: README.md (c6be6b9709101fb7)
     model: gpt-4o
     generated: 2026-07-31T13:04:42.368Z
     Edit README.md and re-run `docs-i18n translate` instead. -->

> 🌐 This is a generated translation. The canonical document is [README.md](../../../README.md).

<!-- docs-i18n:switcher -->
<p align="center"><sub><a href="../../../README.md">English</a> · <a href="../ru/README.md">Русский</a> · <a href="../ro/README.md">Română</a> · <a href="../de/README.md">Deutsch</a> · <a href="../es/README.md">Español</a> · <a href="../fr/README.md">Français</a> · <a href="../it/README.md">Italiano</a> · <a href="../pt/README.md">Português</a> · <a href="../uk/README.md">Українська</a> · <a href="../pl/README.md">Polski</a> · <a href="../tr/README.md">Türkçe</a> · <a href="../sv/README.md">Svenska</a> · <a href="../nl/README.md">Nederlands</a> · <b>Ελληνικά</b> · <a href="../ar/README.md">العربية</a> · <a href="../he/README.md">עברית</a></sub></p>
<!-- /docs-i18n:switcher -->

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo-white.png">
    <img src="docs/logo-dark.png" alt="Ridewolf" width="260">
  </picture>
  <h1>cf-deploy-notify</h1>
  <p>Ειδοποιήσεις Telegram για κάθε ανάπτυξη Cloudflare στον λογαριασμό σας.<br>
  Ανακαλύπτει αυτόματα όλα τα έργα Pages και τα σενάρια Workers, δεν χάνει ποτέ μια ανάπτυξη<br>
  μεταξύ των ελέγχων και επεξεργάζεται τα δικά του μηνύματα καθώς ολοκληρώνονται οι κατασκευές. Μηδενικές εξαρτήσεις.</p>
</div>

<p align="center">
  <a href="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6">
  <img alt="Platform" src="https://img.shields.io/badge/platform-Cloudflare%20Workers-f38020">
  <img alt="Dependencies" src="https://img.shields.io/badge/dependencies-0-3fb950">
  <a href="LICENSE"><img alt="license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

---

Ένας worker που ελέγχει το API του Cloudflare σε ένα cron, εντοπίζει νέες αναπτύξεις σε όλο τον
**λογαριασμό σας** και τις δημοσιεύει σε μια συνομιλία Telegram:

```
✅ my-app • Pages production

🚦 Status: success
🖖 Branch: main @ abcdef1
🔗 URL: https://my-app.pages.dev
⏱ Time: 31/07/2026, 10:04
```

Μια ανάπτυξη που φτάνει ως `⚒️ building` δεν στέλνει δεύτερο μήνυμα όταν ολοκληρωθεί —
ο worker **επεξεργάζεται το αρχικό** σε `✅ success` ή `❌ failure`.

## Γρήγορη εκκίνηση

Απαιτεί [Bun](https://bun.sh) και έναν λογαριασμό Cloudflare.

```bash
git clone https://github.com/Ridewolf/cf-deploy-notify.git
cd cf-deploy-notify && bun install

wrangler kv namespace create STATE       # paste the id into wrangler.jsonc
# edit wrangler.jsonc: CF_ACCOUNT_ID, CHAT_ID
wrangler secret put CF_API_TOKEN         # Pages:Read + Workers Scripts:Read
wrangler secret put BOT_TOKEN            # from @BotFather
bun run deploy
```

Αυτή είναι όλη η ρύθμιση — δεν χρειάζονται webhooks ανά έργο για διαμόρφωση. Τα νέα έργα εντοπίζονται
αυτόματα στον επόμενο έλεγχο.

## Πώς παραμένει σωστό

- **Καμία χαμένη ανάπτυξη.** Ο worker διατηρεί έναν δείκτη ανά έργο στο KV και διατρέχει τη
  λίστα ανάπτυξης μέχρι αυτόν — τρεις αναπτύξεις μεταξύ δύο ελέγχων σημαίνουν τρεις
  ειδοποιήσεις, με χρονολογική σειρά. Αν ο δείκτης πέσει εκτός του παραθύρου που ανακτήθηκε,
  ανακοινώνει μόνο την τελευταία αντί να μαντεύει.
- **Καμία διπλή ειδοποίηση.** Οι αναπτύξεις Pages ανακοινώνονται μία φορά· η μετάβαση κατάστασης
  `building → success/failure` επεξεργάζεται το υπάρχον μήνυμα μέσω `editMessageText`.
- **Καμία αλυσιδωτή αποτυχία.** Η ανακάλυψη και οι έλεγχοι ανά έργο εκτελούνται υπό
  `Promise.allSettled` — ένα σπασμένο έργο αναφέρει ένα σφάλμα στη σύνοψη και ποτέ
  δεν μπλοκάρει τα υπόλοιπα.
- **Ήσυχη εγκατάσταση.** Την πρώτη φορά που βλέπεται ένα έργο, ο δείκτης του τοποθετείται σιωπηλά —
  καμία ιστορική ανεπιθύμητη αλληλογραφία την πρώτη ημέρα.

## Επιφάνεια HTTP

| Διαδρομή | Σκοπός |
| --- | --- |
| `GET /api/health` | Ζωντάνια. |
| `GET /api/check-deploys` | Ενεργοποίηση ενός ελέγχου χειροκίνητα. |
| `POST /api/deploy-webhook` | Ενεργοποίηση από CI για άμεσες ειδοποιήσεις· προστατεύεται από την κεφαλίδα `X-Webhook-Secret` όταν έχει οριστεί το `DEPLOY_WEBHOOK_SECRET`. |

## Διαμόρφωση

Όλα βρίσκονται στο [wrangler.jsonc](wrangler.jsonc) (σχολιασμένο) — id λογαριασμού, id συνομιλίας,
λίστα αποκλεισμού, συχνότητα ελέγχου, ζώνη ώρας/τοπική ρύθμιση μηνυμάτων. Τα μυστικά (`CF_API_TOKEN`,
`BOT_TOKEN`, προαιρετικό `DEPLOY_WEBHOOK_SECRET`) περνούν μέσω `wrangler secret put`, ποτέ
στο αρχείο.

## Τεκμηρίωση

- [Αρχιτεκτονική](docs/architecture.md) — το μοντέλο δείκτη, ο κύκλος ζωής μηνυμάτων, η απομόνωση
  αποτυχιών και οι διεπαφές που το καθιστούν όλο δοκιμαστικό.

## Γιατί το κατασκευάσαμε

Στο [Ridewolf](https://ridewolf.com) μια ντουζίνα έργα Pages και Workers αναπτύσσονται πολλές
φορές την ημέρα, και το "πήγε πράσινο η κατασκευή του πίνακα ελέγχου;" συνέχιζε να απαντάται με
το άνοιγμα της κονσόλας Cloudflare. Αυτός ο worker μετέφερε αυτή την απάντηση στη συνομιλία της ομάδας —
και επειδή ανακαλύπτει έργα αντί να διαμορφώνεται ανά έργο, δεν χρειάστηκε ποτέ συντήρηση όταν κάτι νέο κυκλοφόρησε.

## Συνεισφορά

Οι συνεισφορές είναι ευπρόσδεκτες — δείτε τον [οδηγό συνεισφοράς](https://github.com/Ridewolf/.github/blob/main/CONTRIBUTING.md).
Εκτελέστε `bun test`, `bun run lint`, `bun run typecheck` πριν από ένα PR. Θέματα ασφαλείας:
[SECURITY.md](https://github.com/Ridewolf/.github/blob/main/SECURITY.md) — ποτέ σε δημόσιο ζήτημα.

## Άδεια

[MIT](LICENSE) © [Ridewolf](https://ridewolf.com)

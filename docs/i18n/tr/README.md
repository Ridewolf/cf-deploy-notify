<!-- docs-i18n: generated translation — do not edit by hand.
     locale: tr
     source: README.md (c6be6b9709101fb7)
     model: gpt-4o
     generated: 2026-07-31T13:04:10.934Z
     Edit README.md and re-run `docs-i18n translate` instead. -->

> 🌐 This is a generated translation. The canonical document is [README.md](../../../README.md).

<!-- docs-i18n:switcher -->
<p align="center"><sub><a href="../../../README.md">English</a> · <a href="../ru/README.md">Русский</a> · <a href="../ro/README.md">Română</a> · <a href="../de/README.md">Deutsch</a> · <a href="../es/README.md">Español</a> · <a href="../fr/README.md">Français</a> · <a href="../it/README.md">Italiano</a> · <a href="../pt/README.md">Português</a> · <a href="../uk/README.md">Українська</a> · <a href="../pl/README.md">Polski</a> · <b>Türkçe</b> · <a href="../sv/README.md">Svenska</a> · <a href="../nl/README.md">Nederlands</a> · <a href="../el/README.md">Ελληνικά</a> · <a href="../ar/README.md">العربية</a> · <a href="../he/README.md">עברית</a></sub></p>
<!-- /docs-i18n:switcher -->

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo-white.png">
    <img src="docs/logo-dark.png" alt="Ridewolf" width="260">
  </picture>
  <h1>cf-deploy-notify</h1>
  <p>Hesabınızdaki her Cloudflare dağıtımı için Telegram bildirimleri.<br>
  Tüm Pages projelerini ve Workers betiklerini otomatik olarak keşfeder, anketler arasında<br>
  hiçbir dağıtımı kaçırmaz ve yapılar tamamlandıkça kendi mesajlarını düzenler. Sıfır bağımlılık.</p>
</div>

<p align="center">
  <a href="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6">
  <img alt="Platform" src="https://img.shields.io/badge/platform-Cloudflare%20Workers-f38020">
  <img alt="Dependencies" src="https://img.shields.io/badge/dependencies-0-3fb950">
  <a href="LICENSE"><img alt="license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

---

Cloudflare API'sini bir cron üzerinde anketleyen, hesabınızın **tamamında** yeni dağıtımları
tespit eden ve bunları bir Telegram sohbetine gönderen bir worker:

```
✅ my-app • Pages production

🚦 Status: success
🖖 Branch: main @ abcdef1
🔗 URL: https://my-app.pages.dev
⏱ Time: 31/07/2026, 10:04
```

`⚒️ building` olarak gelen bir dağıtım tamamlandığında ikinci bir mesajla spam yapmaz —
worker **orijinali düzenler** ve `✅ success` veya `❌ failure` yapar.

## Hızlı Başlangıç

[Bun](https://bun.sh) ve bir Cloudflare hesabı gerektirir.

```bash
git clone https://github.com/Ridewolf/cf-deploy-notify.git
cd cf-deploy-notify && bun install

wrangler kv namespace create STATE       # paste the id into wrangler.jsonc
# edit wrangler.jsonc: CF_ACCOUNT_ID, CHAT_ID
wrangler secret put CF_API_TOKEN         # Pages:Read + Workers Scripts:Read
wrangler secret put BOT_TOKEN            # from @BotFather
bun run deploy
```

Tüm kurulum bu kadar — proje başına yapılandırılacak webhook yok. Yeni projeler bir sonraki ankette otomatik olarak alınır.

## Nasıl doğru kalır

- **Kaybolan dağıtım yok.** Worker, KV'de proje başına bir imleç tutar ve
  dağıtım listesini ona kadar yürür — iki anket arasında üç dağıtım varsa, üç
  bildirim kronolojik sırayla gelir. İmleç alınan pencerenin dışına düşerse, tahmin etmek yerine yalnızca en sonuncusunu duyurur.
- **Yinelenen mesaj yok.** Pages dağıtımları bir kez duyurulur; durum geçişi
  `building → success/failure` mevcut mesajı `editMessageText` aracılığıyla düzenler.
- **Kademeli arıza yok.** Keşif ve proje başına kontroller
  `Promise.allSettled` altında çalışır — bozuk bir proje özet içinde bir hata raporlar ve asla
  geri kalanını engellemez.
- **Sessiz kurulum.** Bir proje ilk kez görüldüğünde, imleci sessizce başlatılır —
  ilk günde geçmiş spam yok.

## HTTP yüzeyi

| Rota | Amaç |
| --- | --- |
| `GET /api/health` | Canlılık. |
| `GET /api/check-deploys` | Manuel olarak bir anket tetikleyin. |
| `POST /api/deploy-webhook` | Anında bildirimler için CI'den tetikleyin; `DEPLOY_WEBHOOK_SECRET` ayarlandığında `X-Webhook-Secret` başlığı ile korunur. |

## Yapılandırma

Her şey [wrangler.jsonc](wrangler.jsonc) (açıklamalı) içinde bulunur — hesap kimliği, sohbet kimliği,
hariç tutma listesi, anket sıklığı, mesaj saat dilimi/yerel ayar. Sırlar (`CF_API_TOKEN`,
`BOT_TOKEN`, isteğe bağlı `DEPLOY_WEBHOOK_SECRET`) `wrangler secret put` üzerinden geçer, asla
dosyaya girmez.

## Dokümantasyon

- [Mimari](docs/architecture.md) — imleç modeli, mesaj yaşam döngüsü, arıza
  izolasyonu ve hepsini test edilebilir kılan arayüz dikişleri.

## Neden bunu inşa ettik

[Ridewolf](https://ridewolf.com)'ta bir düzine Pages projesi ve Workers günde birçok kez dağıtım yapar ve "dashboard yapısı gerçekten yeşil mi oldu?" sorusu sürekli olarak Cloudflare konsolunu açarak yanıtlanıyordu. Bu worker, bu yanıtı ekip sohbetine taşıdı —
ve proje başına yapılandırılmak yerine projeleri keşfettiği için, yeni bir şey gönderildiğinde asla bakım gerektirmedi.

## Katkıda Bulunma

Katkılar memnuniyetle karşılanır — [katkı rehberine](https://github.com/Ridewolf/.github/blob/main/CONTRIBUTING.md) bakın.
Bir PR'dan önce `bun test`, `bun run lint`, `bun run typecheck` çalıştırın. Güvenlik sorunları:
[SECURITY.md](https://github.com/Ridewolf/.github/blob/main/SECURITY.md) — asla herkese açık bir sorunda değil.

## Lisans

[MIT](LICENSE) © [Ridewolf](https://ridewolf.com)

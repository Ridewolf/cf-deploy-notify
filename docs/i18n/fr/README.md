<!-- docs-i18n: generated translation — do not edit by hand.
     locale: fr
     source: README.md (c6be6b9709101fb7)
     model: gpt-4o
     generated: 2026-07-31T13:02:53.812Z
     Edit README.md and re-run `docs-i18n translate` instead. -->

> 🌐 This is a generated translation. The canonical document is [README.md](../../../README.md).

<!-- docs-i18n:switcher -->
<p align="center"><sub><a href="../../../README.md">English</a> · <a href="../ru/README.md">Русский</a> · <a href="../ro/README.md">Română</a> · <a href="../de/README.md">Deutsch</a> · <a href="../es/README.md">Español</a> · <b>Français</b> · <a href="../it/README.md">Italiano</a> · <a href="../pt/README.md">Português</a> · <a href="../uk/README.md">Українська</a> · <a href="../pl/README.md">Polski</a> · <a href="../tr/README.md">Türkçe</a> · <a href="../sv/README.md">Svenska</a> · <a href="../nl/README.md">Nederlands</a> · <a href="../el/README.md">Ελληνικά</a> · <a href="../ar/README.md">العربية</a> · <a href="../he/README.md">עברית</a></sub></p>
<!-- /docs-i18n:switcher -->

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo-white.png">
    <img src="docs/logo-dark.png" alt="Ridewolf" width="260">
  </picture>
  <h1>cf-deploy-notify</h1>
  <p>Notifications Telegram pour chaque déploiement Cloudflare dans votre compte.<br>
  Découvre automatiquement tous les projets Pages et scripts Workers, ne perd jamais un déploiement<br>
  entre les sondages, et édite ses propres messages à mesure que les builds se terminent. Aucune dépendance.</p>
</div>

<p align="center">
  <a href="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6">
  <img alt="Platform" src="https://img.shields.io/badge/platform-Cloudflare%20Workers-f38020">
  <img alt="Dependencies" src="https://img.shields.io/badge/dependencies-0-3fb950">
  <a href="LICENSE"><img alt="license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

---

Un worker qui interroge l'API Cloudflare sur un cron, détecte les nouveaux déploiements sur l'ensemble de votre
**compte**, et les publie dans un chat Telegram :

```
✅ my-app • Pages production

🚦 Status: success
🖖 Branch: main @ abcdef1
🔗 URL: https://my-app.pages.dev
⏱ Time: 31/07/2026, 10:04
```

Un déploiement qui arrive en tant que `⚒️ building` n'envoie pas un deuxième message lorsqu'il se termine —
le worker **édite l'original** en `✅ success` ou `❌ failure`.

## Démarrage rapide

Nécessite [Bun](https://bun.sh) et un compte Cloudflare.

```bash
git clone https://github.com/Ridewolf/cf-deploy-notify.git
cd cf-deploy-notify && bun install

wrangler kv namespace create STATE       # paste the id into wrangler.jsonc
# edit wrangler.jsonc: CF_ACCOUNT_ID, CHAT_ID
wrangler secret put CF_API_TOKEN         # Pages:Read + Workers Scripts:Read
wrangler secret put BOT_TOKEN            # from @BotFather
bun run deploy
```

C'est toute l'installation — pas de webhooks par projet à configurer. Les nouveaux projets sont détectés
automatiquement lors du prochain sondage.

## Comment il reste correct

- **Aucun déploiement perdu.** Le worker garde un curseur par projet dans KV et parcourt la
  liste des déploiements jusqu'à celui-ci — trois déploiements entre deux sondages signifient trois
  notifications, dans l'ordre chronologique. Si le curseur sort de la fenêtre récupérée,
  il annonce uniquement le dernier au lieu de deviner.
- **Pas de messages en double.** Les déploiements Pages sont annoncés une fois ; la transition de statut
  `building → success/failure` édite le message existant via `editMessageText`.
- **Pas de défaillances en cascade.** La découverte et les vérifications par projet s'exécutent sous
  `Promise.allSettled` — un projet défaillant signale une erreur dans le résumé et ne bloque jamais le reste.
- **Installation silencieuse.** La première fois qu'un projet est vu, son curseur est initialisé silencieusement —
  pas de spam historique le premier jour.

## Surface HTTP

| Route | Objectif |
| --- | --- |
| `GET /api/health` | Vivacité. |
| `GET /api/check-deploys` | Déclencher un sondage manuellement. |
| `POST /api/deploy-webhook` | Déclencher depuis CI pour des notifications instantanées ; protégé par l'en-tête `X-Webhook-Secret` lorsque `DEPLOY_WEBHOOK_SECRET` est défini. |

## Configuration

Tout se trouve dans [wrangler.jsonc](wrangler.jsonc) (annoté) — id de compte, id de chat,
liste d'exclusion, cadence de sondage, fuseau horaire/locale des messages. Les secrets (`CF_API_TOKEN`,
`BOT_TOKEN`, optionnel `DEPLOY_WEBHOOK_SECRET`) passent par `wrangler secret put`, jamais
dans le fichier.

## Documentation

- [Architecture](docs/architecture.md) — le modèle de curseur, le cycle de vie des messages, l'isolation des échecs,
  et les interfaces qui rendent le tout testable.

## Pourquoi nous avons construit cela

Chez [Ridewolf](https://ridewolf.com) une douzaine de projets Pages et Workers se déploient plusieurs
fois par jour, et "le tableau de bord a-t-il vraiment réussi à se construire ?" était souvent répondu en
ouvrant la console Cloudflare. Ce worker a déplacé cette réponse dans le chat de l'équipe —
et parce qu'il découvre les projets au lieu d'être configuré par projet, il n'a jamais eu besoin de maintenance
lorsque quelque chose de nouveau a été expédié.

## Contribuer

Contributions bienvenues — voir le [guide de contribution](https://github.com/Ridewolf/.github/blob/main/CONTRIBUTING.md).
Exécutez `bun test`, `bun run lint`, `bun run typecheck` avant une PR. Problèmes de sécurité :
[SECURITY.md](https://github.com/Ridewolf/.github/blob/main/SECURITY.md) — jamais dans un problème public.

## Licence

[MIT](LICENSE) © [Ridewolf](https://ridewolf.com)

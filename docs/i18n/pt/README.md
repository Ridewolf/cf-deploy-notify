<!-- docs-i18n: generated translation — do not edit by hand.
     locale: pt
     source: README.md (c6be6b9709101fb7)
     model: gpt-4o
     generated: 2026-07-31T13:03:26.779Z
     Edit README.md and re-run `docs-i18n translate` instead. -->

> 🌐 This is a generated translation. The canonical document is [README.md](../../../README.md).

<!-- docs-i18n:switcher -->
<p align="center"><sub><a href="../../../README.md">English</a> · <a href="../ru/README.md">Русский</a> · <a href="../ro/README.md">Română</a> · <a href="../de/README.md">Deutsch</a> · <a href="../es/README.md">Español</a> · <a href="../fr/README.md">Français</a> · <a href="../it/README.md">Italiano</a> · <b>Português</b> · <a href="../uk/README.md">Українська</a> · <a href="../pl/README.md">Polski</a> · <a href="../tr/README.md">Türkçe</a> · <a href="../sv/README.md">Svenska</a> · <a href="../nl/README.md">Nederlands</a> · <a href="../el/README.md">Ελληνικά</a> · <a href="../ar/README.md">العربية</a> · <a href="../he/README.md">עברית</a></sub></p>
<!-- /docs-i18n:switcher -->

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo-white.png">
    <img src="docs/logo-dark.png" alt="Ridewolf" width="260">
  </picture>
  <h1>cf-deploy-notify</h1>
  <p>Notificações do Telegram para cada implantação do Cloudflare na sua conta.<br>
  Descobre automaticamente todos os projetos do Pages e scripts do Workers, nunca perde uma implantação<br>
  entre pesquisas, e edita suas próprias mensagens à medida que as compilações terminam. Zero dependências.</p>
</div>

<p align="center">
  <a href="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6">
  <img alt="Platform" src="https://img.shields.io/badge/platform-Cloudflare%20Workers-f38020">
  <img alt="Dependencies" src="https://img.shields.io/badge/dependencies-0-3fb950">
  <a href="LICENSE"><img alt="license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

---

Um worker que pesquisa a API do Cloudflare em um cron, detecta novas implantações em toda a sua
**conta inteira**, e as publica em um chat do Telegram:

```
✅ my-app • Pages production

🚦 Status: success
🖖 Branch: main @ abcdef1
🔗 URL: https://my-app.pages.dev
⏱ Time: 31/07/2026, 10:04
```

Uma implantação que chega como `⚒️ building` não envia uma segunda mensagem quando termina —
o worker **edita a original** para `✅ success` ou `❌ failure`.

## Início Rápido

Requer [Bun](https://bun.sh) e uma conta Cloudflare.

```bash
git clone https://github.com/Ridewolf/cf-deploy-notify.git
cd cf-deploy-notify && bun install

wrangler kv namespace create STATE       # paste the id into wrangler.jsonc
# edit wrangler.jsonc: CF_ACCOUNT_ID, CHAT_ID
wrangler secret put CF_API_TOKEN         # Pages:Read + Workers Scripts:Read
wrangler secret put BOT_TOKEN            # from @BotFather
bun run deploy
```

Essa é toda a configuração — sem webhooks por projeto para configurar. Novos projetos são detectados
automaticamente na próxima pesquisa.

## Como ele se mantém correto

- **Sem implantações perdidas.** O worker mantém um cursor por projeto em KV e percorre a
  lista de implantações até ele — três implantações entre duas pesquisas significam três
  notificações, em ordem cronológica. Se o cursor sair da janela buscada,
  ele anuncia apenas a mais recente em vez de adivinhar.
- **Sem mensagens duplicadas.** Implantações do Pages são anunciadas uma vez; a transição de status
  `building → success/failure` edita a mensagem existente via `editMessageText`.
- **Sem falhas em cascata.** Descoberta e verificações por projeto são executadas sob
  `Promise.allSettled` — um projeto quebrado relata um erro no resumo e nunca
  bloqueia o restante.
- **Instalação silenciosa.** A primeira vez que um projeto é visto, seu cursor é inicializado silenciosamente —
  sem spam histórico no primeiro dia.

## Superfície HTTP

| Rota | Finalidade |
| --- | --- |
| `GET /api/health` | Vivacidade. |
| `GET /api/check-deploys` | Acionar uma pesquisa manualmente. |
| `POST /api/deploy-webhook` | Acionar a partir do CI para notificações instantâneas; protegido pelo cabeçalho `X-Webhook-Secret` quando `DEPLOY_WEBHOOK_SECRET` está definido. |

## Configuração

Tudo está em [wrangler.jsonc](wrangler.jsonc) (anotado) — id da conta, id do chat,
lista de exclusão, cadência de pesquisa, fuso horário/localidade da mensagem. Segredos (`CF_API_TOKEN`,
`BOT_TOKEN`, opcional `DEPLOY_WEBHOOK_SECRET`) passam por `wrangler secret put`, nunca
no arquivo.

## Documentação

- [Arquitetura](docs/architecture.md) — o modelo de cursor, ciclo de vida da mensagem, isolamento de falhas,
  e as interfaces que tornam tudo testável.

## Por que construímos isso

Na [Ridewolf](https://ridewolf.com) uma dúzia de projetos do Pages e Workers são implantados muitas
vezes ao dia, e "o build do dashboard realmente ficou verde?" continuava sendo respondido
abrindo o console do Cloudflare. Este worker moveu essa resposta para o chat da equipe —
e porque descobre projetos em vez de ser configurado por projeto, nunca precisou de manutenção
quando algo novo foi lançado.

## Contribuindo

Contribuições são bem-vindas — veja o [guia de contribuição](https://github.com/Ridewolf/.github/blob/main/CONTRIBUTING.md).
Execute `bun test`, `bun run lint`, `bun run typecheck` antes de um PR. Questões de segurança:
[SECURITY.md](https://github.com/Ridewolf/.github/blob/main/SECURITY.md) — nunca em uma issue pública.

## Licença

[MIT](LICENSE) © [Ridewolf](https://ridewolf.com)

# Daryn Cup

## Күзгі нәтижелерді толық қалпына келтіру

2026 жылғы күзгі маусым бастапқы ChatGPT сайтынан алынған толық 13-нұсқамен қалпына келтіріледі: 8 команда, 51 ойыншы, 28 лига матчы, 4 плей-офф матчы, 7 мұрағаттық тур және 6 трансфер. Snapshot: `data/autumn-2026-source.json`. Бір реттік импорт алдында бұрынғы дерек `tournaments` кестесінде сақталады. Кейінгі ұйымдастырушы өзгерістері мен көктемгі өтінімдер өзгермейді. Тексеру: `node scripts/test-autumn-restore.mjs`.

## Маусымдар және тіркелу

- Басты бет: **Көктемгі маусым · 2027**. 7, 8, 9 және 10-сынып оқушылары аты-жөнін, сыныбын, қалауы бойынша сынып әрпін енгізеді.
- Тіркелуге және сайтты көруге ChatGPT немесе басқа аккаунт қажет емес. Өтінім `POST /api/registrations` арқылы осы сайттың D1 дерекқорында сақталады. Google Forms қолданылмайды.
- Барлық көрермен басты бетте тіркелген оқушылардың аты-жөні мен сыныбын, сынып сүзгісін және сынып бойынша жалпы санды көреді. Тізім 30 секунд сайын және өтінім жіберілгеннен кейін жаңарады; кіру немесе `ADMIN_PASSWORD` баптауы қажет емес. Тіркелу формасында аты-жөні мен сыныбы жарияланатыны көрсетілген.
- Ұйымдастырушы `/login` арқылы кіргенде, қосымша тіркелген күнді және Excel-де ашылатын CSV жүктеу батырмасын көреді. Жазба идентификаторы мен тіркелу уақыты тек ұйымдастырушыға қайтарылады; сервер деректерді өзгертуге рұқсатты бұрынғыдай тексереді.
- Қайталанған аты-жөн, сынып және сынып әрпі бар өтінімдер қабылданбайды. Қате деректер, басқа сайттан жіберілген сұраулар және жиі жіберу тексеріледі.
- **Күзгі маусым · 2026** батырмасы бұрынғы турнирді ашады. Қазіргі `tournaments` жазбасы мен нәтижелері өзгермейді; жаңа өтінімдер бөлек кестеде сақталады.
- `migrations/0002_spring_registrations.sql` жаңа тіркелу кестелерін қосады. `pnpm run deploy` миграцияларды жариялаудан бұрын орындайды.
- Тексеру: `pnpm test:registrations`, `pnpm test:cloudflare`, `pnpm run build`.

Тіркелу серверді қажет етеді. GitHub Pages бұл серверді және D1 дерекқорын орындай алмайды. Жаңартуды қолжетімді ету үшін репозиторийді Cloudflare Workers-ке жариялау керек (төмендегі баптаулар). Бастапқы ChatGPT Sites сілтемесінің кіру шектеуін GitHub-тағы кодты өзгерту алып тастамайды.

Полноценный сайт футбольного турнира: матчи, таблица, составы, плей-офф, аукцион и посты.

## Cloudflare Workers

- Worker name: `daryncup`
- Branch: `main`
- Build command: `pnpm run build`
- Deploy command: `pnpm run deploy`
- Node version: 24 (build variable `NODE_VERSION=24`)
- Protect with Cloudflare Access: off (spectators can visit without an account).
- Disable preview builds until production is configured; previews must not share production D1.

D1 is configured in `wrangler.json` with binding `DB`. Deployment applies idempotent SQL migrations. The initial dataset is the workbook snapshot of **4 November 2026**. Later changes from the ChatGPT-hosted site must be imported from its JSON backup; they are not automatically transferred.

## Organizer access

In the deployed Worker's Settings → Variables and Secrets, add **Secret** `ADMIN_PASSWORD`: a unique password of 16–256 characters. Do not put it in GitHub, build logs, or chat. Redeploy after setting the secret. Open `/login` to manage the tournament. Changing the secret invalidates previous sessions.

Spectators do not need a password. Mutations require a signed HttpOnly secure cookie, same-origin requests, and the organizer's password. Login attempts are limited in D1.

## Move current results

1. On the original site, sign in as organizer and download `Деректер көшірмесі ↓`.
2. On the new site, log in, select `Көшірмені қалпына келтіру`, and upload the JSON backup.
3. Review and click Save. Download the new site's backup before replacing any existing data.

The repository contains source code; GitHub Pages cannot execute the backend.


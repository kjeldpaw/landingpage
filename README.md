# figge.dk

The homepage of Figgé Consulting: one static English page (hero, About, CV,
Open source, Contact) built with [Astro](https://astro.build) from data files in
this repository. The build outputs plain HTML and CSS, with no client-side
JavaScript, cookies, analytics or third-party requests. See
[ADR 0001](docs/adr/0001-static-site-with-astro.md) for why, and
[GLOSSARY.md](GLOSSARY.md) for the words used here (Position, Project,
Intermediary, Availability, ...).

## Run

Requires Node.js 22.12 or newer (CI uses Node 24).

```sh
npm ci          # install dependencies
npm run dev     # dev server with live reload at http://localhost:4321
```

## Build

```sh
npm run build    # writes the static site to dist/
npm run preview  # serves dist/ locally to check the production build
```

## Test

```sh
npm test
```

Vitest runs the production build once and the tests read the generated HTML, as
a visitor or crawler would see it. Some tests build the site again from fixture
content to show that malformed data fails the build. Tests live in `test/`; the
harness is `test/site.ts`. `test/deploy-workflow.test.ts` checks the deploy
workflow's triggers, gate and secrets.

## Editing content

All content on the page (names, titles, dates, descriptions, contact details)
comes from data files, never from markup. Only fixed UI labels live in the
markup, such as section headings, "Earlier roles", "via", "freelance" and
"present". The one exception is the Logo (`src/components/Logo.astro`): its
wordmark "Figgé Consulting" is fixed brand art, not content. Each kind of content is a *collection* made of two parts:

- `src/collections/<name>.ts`: exports the collection's `schema` (which
  fields exist, which are required, their types). Collections are discovered
  automatically and their loader is derived from the file name in
  `src/content.config.ts`; adding one means adding this file and its data
  folder, nothing else.
- `src/content/<name>/`: the data, as YAML files that must match the schema.
  For example, `src/content/profile/profile.yaml` holds the name and headline
  shown in the hero.

To change the page, edit the YAML under `src/content/` and run `npm test` (or
`npm run build`). A missing or malformed field fails the build with a message
naming the file and field, so broken data never reaches production.

Intermediaries (the agency in "via 7N") are a fixed list: the `intermediary`
enum in `src/collections/positions.ts`. A Position contracted through a new
agency needs that agency added to the enum first. This is deliberate: a typo
in a Position's `intermediary` fails the build instead of reaching the page.

The CV follows LinkedIn ([linkedin.com/in/pawfk](https://www.linkedin.com/in/pawfk))
for company, title and dates. If the site and LinkedIn disagree, update LinkedIn
first, then the data file.

The page layout lives in `src/pages/index.astro`, `src/sections/` (one file per
section) and `src/layouts/`; you only need these to change how content looks.

## Deploy

`.github/workflows/deploy.yml` runs on every push to `master` and on every pull
request:

1. **Install, test and build** (`npm ci`, `npm test`, `npm run build`). This is
   all that runs for pull requests.
2. **Deploy to one.com**, only on a push to `master`, only if step 1 passed, and
   only when the deploy switch is on. It mirrors `dist/` to the one.com web root
   over SFTP with `lftp mirror --reverse --delete`: files on the server that are
   not in the build are removed, so the web root matches the build exactly.
   It transfers one file at a time, because one.com rate-limits rapid requests
   (HTTP 429).

### Current setup

Deploy is **on**: every push to `master` that passes the tests goes live on
https://figge.dk within a few minutes. The first deploy ran on 8 December 2026
and replaced the old hand-edited template site, which was archived outside this
repository beforehand.

- To publish a change, merge or push it to `master`, then watch the
  "Deploy to one.com" job under the repository's Actions tab.
- There is no manual "Run workflow" button. To redeploy without a content
  change, push an empty commit: `git commit --allow-empty -m "Redeploy"`.
- To roll back, revert the commit on `master` and push. The next deploy mirrors
  the reverted build.
- The deploy logs in with the password (`SFTP_PASSWORD`); no
  `SFTP_PRIVATE_KEY` is set.

### Deploy switch

The repository variable `DEPLOY_ENABLED` (GitHub: Settings → Secrets and
variables → Actions → Variables) turns deploy on or off. It is set to `true`.
Any other value, or no variable, skips the deploy job; install, test and build
still run. To pause deploys, for example while making several changes that
should go live together, set it to `false`.

### Required secrets

These repository secrets (Settings → Secrets and variables → Actions → Secrets)
are set. They are never committed; the workflow reads them only through
`secrets.*`, and only in the deploy job. Secret names must match exactly: a
missing `SFTP_REMOTE_PATH`, for example, would mirror into the wrong directory.

| Secret             | Value                                                         |
| ------------------ | ------------------------------------------------------------- |
| `SFTP_HOST`        | one.com SFTP host name, e.g. `ssh.example.one.com`            |
| `SFTP_USER`        | SFTP user name                                                |
| `SFTP_PASSWORD`    | SFTP password (not needed when `SFTP_PRIVATE_KEY` is set)     |
| `SFTP_PRIVATE_KEY` | Optional: an SSH private key (unencrypted, PEM/OpenSSH text)  |
| `SFTP_REMOTE_PATH` | Web root on the server to mirror into, e.g. `/www`            |

Set either `SFTP_PASSWORD` or `SFTP_PRIVATE_KEY`. When `SFTP_PRIVATE_KEY` is set
the deploy logs in with the key and ignores the password; otherwise it uses the
password. Both reach the deploy through environment variables, never a command
line.

The deploy job trusts the server's SSH host key as scanned at deploy time
(`ssh-keyscan`).

### If a deploy fails

- **Install, test or build failed:** nothing was uploaded and the live site is
  unchanged. Fix the cause and push again.
- **Login failed:** check that the four secrets above exist with exactly these
  names, and that the one.com SFTP password has not changed.
- **HTTP 429 or dropped connections:** one.com rate-limits rapid requests. The
  mirror already transfers one file at a time and retries, so rerun the failed
  job from the Actions tab.

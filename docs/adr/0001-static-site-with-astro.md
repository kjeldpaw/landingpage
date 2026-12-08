# Static Astro site deployed to one.com, with LinkedIn as the CV's source of truth

figge.dk is one page with no backend. It is hosted as plain files on one.com (Apache), and until now it was a hand-edited HTML template, while this repo held an Angular 8 app that was never deployed. We replaced the Angular app with an Astro static site: content lives in data files, the build outputs plain HTML/CSS with no client framework, and a GitHub Action uploads it to one.com over SFTP. An upgraded Angular app was rejected as heavy for a single static page, and plain hand-written HTML was rejected because it makes the CV harder to keep current.

The CV follows LinkedIn for company, title and dates. A separate agency CV (Darize) supplies Project descriptions and technology tags, and its descriptive Project names are used where LinkedIn's names are internal codenames. When the two disagree, update LinkedIn first and then the data file, rather than editing the site on its own.

## Consequences

- No analytics, no cookies and self-hosted fonts, so the site needs no consent banner.
- Deploying replaces the one.com web root. The previous template site was archived outside the repo before the first deploy.

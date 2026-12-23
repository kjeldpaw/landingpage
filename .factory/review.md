# Review standards

The software factory's automated review reads this file. This repository has no
`AGENTS.md`; its standards are this file, `README.md`, `GLOSSARY.md` and
`docs/adr/`. A PR fails review only for breaching a rule written in one of
them, or the ticket it closes.

Add a rule each time a human reviewer catches something the automated review missed.

## Checks

- `npm test` must pass. It builds the site and reads the generated HTML.
- `npm run build` must pass.

## Rules

- All content on the page comes from data files under `src/content/`, never
  from markup, as `README.md` describes. Only fixed UI labels and the Logo live
  in markup.
- The built site has no client-side JavaScript, cookies, analytics or
  third-party requests (`README.md`, `docs/adr/0001-static-site-with-astro.md`).
- Words follow `GLOSSARY.md`. A new term is added there in the same PR.
- A PR does not contradict an accepted ADR in `docs/adr/`. Changing a decision
  means a new ADR in the same PR.

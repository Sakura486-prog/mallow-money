[![make.fun bounty](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/Sakura486-prog/mallow-money/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/Sakura486-prog/mallow-money/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)

# Mallow Money — a household budget workbench

An offline household budget workbench, entered in the
[make.fun best household budget site bounty](https://make.fun/bounty/best-household-budget-site-20261126-1457):
it tracks spending, budgets, bills and savings goals, with real figures
and every control doing what it says. Static files, desktop and phone,
fully offline — no network requests, no external fonts, images or scripts.

## Run it

```sh
node serve.ts            # serves app/ at http://localhost:8080
```

Open http://localhost:8080 — no build step. All data lives in `app/`
and is stored locally in the browser.

## How it was built

`main.ts` (Node 22, standard library only) copies `app/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored make.fun library (`vendor/makefun-frontend.ts`, unchanged from
the kit):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

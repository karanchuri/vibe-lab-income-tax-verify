# TaxVerify — Indian ITR JSON Verifier

![App Screenshot](./assets/result.png)

TaxVerify checks whether a filed or draft Indian income-tax return JSON looks internally consistent. It supports ITR-1, ITR-2, and ITR-3 from AY 2022-23 through AY 2026-27, plus a Tax Year 2026-27 placeholder.

All parsing and tax math run in the browser. The app does not upload PAN, Aadhaar, bank, or income data.

This is an assistive audit tool. It is not a filing utility and not a substitute for a chartered accountant.

## Disclaimer

TaxVerify can be wrong. Tax rules, JSON parsing, recalculation, and red-flag checks may miss issues, apply incomplete year data, or misread a return. Verify every figure yourself against the Income-tax Act, CBDT instructions, and a qualified professional before you rely on them or file. You use this software at your own risk. The authors accept no liability for tax, interest, penalty, or any other loss arising from its use.

## What it checks

- Recomputed slab tax, special-rate capital gains, VDA tax, 87A rebate, surcharge, cess, and DTAA credit
- Foreign-asset and Form 67 disclosures
- Wrong ITR form, missing Schedule AL, VDA loss set-off, quarterly capital-gains breakup, and belated loss carry-forward
- Old vs new regime comparison

## Run locally

```bash
npm install
npm run dev
```

Open the Vite URL, then drop an ITR JSON or load one of the three sample returns.

## Tests

```bash
npm test
```

## Docker

Production (Nginx on port 8080):

```bash
docker compose up --build prod
```

Development with hot reload:

```bash
docker compose up dev
```

## Tax rules

Rates live in `src/config/taxRules/`. Drop in a new `ay_YYYY_YY.json` or `ty_YYYY_YY.json` file and the app picks it up automatically. Do not hardcode slabs or exemptions in TypeScript. See `ARCHITECTURE.md` for the data flow, function catalog, CBDT path map, and the playbook for adding a year, a red flag, or a schedule.

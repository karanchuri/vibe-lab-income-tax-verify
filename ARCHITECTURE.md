# TaxVerify architecture

TaxVerify is a client-only React application. A user drops an ITR JSON file; the browser detects the form, normalizes it, recalculates tax from versioned JSON rules, runs red-flag checks, and renders an explainable audit report.

## Data flow

```mermaid
flowchart LR
  upload[Upload JSON] --> detect[detectItrForm]
  detect --> adapter[ITR adapter]
  adapter --> normalized[NormalizedITR]
  rules[taxRules JSON] --> engine[Tax engine]
  normalized --> engine
  normalized --> auditor[Red-flag auditor]
  engine --> report[AuditReport]
  auditor --> report
  report --> ui[Material UI dashboard]
```

## Function catalog

| File | Export | Inputs | Returns | Purpose | Rule keys read |
| --- | --- | --- | --- | --- | --- |
| `src/config/taxRules/index.ts` | `getTaxRules` | `TaxRulesId` | `TaxRules` | Loads a versioned rules file from the auto-discovered catalog | entire file |
| `src/config/taxRules/index.ts` | `resolveTaxRulesId` | assessment year | `TaxRulesId` | Matches `metadata.assessmentYear`, four-digit AY, or tax year from every JSON file in the folder | metadata years |
| `src/parsers/safeGet.ts` | `firstNumber` / `firstString` / `getAtPath` | JSON + path list | value + path | Resilient CBDT key lookup | none |
| `src/parsers/detectItrForm.ts` | `detectItrForm` | uploaded JSON | form, AY, root | Finds `ITR.ITR1` / `ITR2` / `ITR3` | none |
| `src/parsers/itr1Adapter.ts` | `adaptItr1` | detected form | `NormalizedITR` | Maps ITR-1 Sahaj fields | none |
| `src/parsers/itr2Adapter.ts` | `adaptItr2` | detected form | `NormalizedITR` | Maps ITR-2 schedules | none |
| `src/parsers/itr3Adapter.ts` | `adaptItr3` | detected form | `NormalizedITR` | Maps ITR-3 plus business schedules | none |
| `src/parsers/parseItrJson.ts` | `parseItrJson` | uploaded JSON | `NormalizedITR` | Detect + adapt | none |
| `src/engine/slabCalculator.ts` | `computeSlabTax` | income, slabs | tax + breakdown | Progressive slab math | `regimes.*.slabs` |
| `src/engine/slabCalculator.ts` | `applyRebate87A` | income, tax, rebate rules | rebate result | 87A and marginal relief | `regimes.*.rebate87A` |
| `src/engine/capitalGainsCalculator.ts` | `computeCapitalGainsTax` | `NormalizedITR`, rules | CG tax lines | 111A, 112A, 112, 50AA, VDA | `capitalGains`, `specialIncomes.vdaCrypto` |
| `src/engine/surchargeCessCalculator.ts` | `computeSurchargeAndCess` | tax buckets, income | surcharge + cess | High-income surcharge with 15% cap | `surchargeSlabs`, `cessRate` |
| `src/engine/foreignDtaaCalculator.ts` | `computeForeignTaxCredit` | ITR + tax | FTC cap | Average-rate foreign tax credit | none beyond ITR values |
| `src/engine/computeTax.ts` | `computeTax` | ITR, rules, regime | `TaxComputationResult` | Full explainable computation | regime, CG, cess, rebate |
| `src/engine/regimeComparator.ts` | `compareRegimes` | ITR, rules | comparison | Old vs new estimate | both regimes |
| `src/engine/runFullAnalysis.ts` | `runFullAnalysis` | JSON, optional rules | `AuditReport` | Orchestrator | selected rules file |
| `src/auditor/runAuditChecks.ts` | `runAuditChecks` | ITR, rules, computation | `RedFlag[]` | Runs every red-flag module | thresholds, due dates |
| `src/auditor/rules/checkTaxMathMismatch.ts` | `checkTaxMathMismatch` | ITR, rules, computation | flags | Filed vs expected tax | `roundingTolerance` |
| `src/auditor/rules/checkForeignCompliance.ts` | `checkForeignCompliance` | ITR, rules | flags | FA, FSI, TR, Form 67, 111A/112A misuse | `foreignAndDtaa` |
| `src/auditor/rules/checkRebateAndSurcharge.ts` | `checkRebateAndSurcharge` | ITR, rules, computation, comparison | flags | 87A, surcharge cap, regime choice | rebate + surcharge |
| `src/auditor/rules/checkCapitalGainsTraps.ts` | `checkCapitalGainsTraps` | ITR, rules | flags | Quarterly CG, VDA losses, belated CFL | VDA + tolerance |
| `src/auditor/rules/checkFormAndDisclosures.ts` | `checkFormAndDisclosures` | ITR, rules | flags | Wrong form, Schedule AL, VI-A in new regime | `thresholds` |

## CBDT JSON path map

Official AY 2026-27 schemas used as the path source:

- ITR-1: `ITR.ITR1`
- ITR-2: `ITR.ITR2`
- ITR-3: `ITR.ITR3`

### ITR-1

| Normalized field | Paths tried |
| --- | --- |
| Assessment year | `Form_ITR1.AssessmentYear` |
| Regime | `FilingStatus.OptOutNewTaxRegime` (`Y` = old) from AY 2024-25; `FilingStatus.NewTaxRegime` (`Y` = new) for AY 2022-23 and AY 2023-24 |
| Salary | `ITR1_IncomeDeductions.GrossSalary`, `IncomeFromSal`, `DeductionUs16ia` |
| House property | `ITR1_IncomeDeductions.TotalIncomeChargeableUnHP` |
| Other sources | `ITR1_IncomeDeductions.IncomeOthSrc` |
| LTCG 112A | `LTCG112A.LongCap112A` |
| Total income | `ITR1_IncomeDeductions.TotalIncome` |
| Tax | `ITR1_TaxComputation.TotalTaxPayable`, `Rebate87A`, `EducationCess`, `NetTaxLiability` |
| Taxes paid | `TaxPaid.TaxesPaid.*` |

### ITR-2 / ITR-3

| Normalized field | Paths tried |
| --- | --- |
| Identity / regime | `PartA_GEN1.PersonalInfo.*`, `PartA_GEN1.FilingStatus.OptOutNewTaxRegime` or `NewTaxRegime`, `OptingNewTaxRegime`, `ResidentialStatus` |
| Salary | `ScheduleS.TotIncUnderHeadSalaries`, `PartB-TI.Salaries` |
| House property | `ScheduleHP.TotalIncomeChargeableUnHP` |
| Capital gains | `ScheduleCGFor23`, `Schedule112A.TotalBalance112A`, `PartB-TI.CapGain.ShortTerm20Per` / `ShortTerm15Per`, `LongTerm12_5Per` / `LongTerm10Per` / `LongTerm20Per` |
| Quarterly CG | `ScheduleCGFor23.AccruOrRecOfCG.*.DateRange` (`Upto15Of6`, `Upto15Of9`, `Up16Of9To15Of12`, `Up16Of12To15Of3`, `Up16Of3To31Of3`) |
| Other sources | `ScheduleOS.IncChargeable`, `ScheduleOS.IncOthThanOwnRaceHorse.*` |
| VDA | `ScheduleVDA.TotIncCapGain`, `ScheduleVDA.ScheduleVDADtls` |
| Special rates | `ScheduleSI.SplCodeRateTax` |
| Foreign | `ScheduleFSI.ScheduleFSIDtls`, `ScheduleTR1`, `ScheduleFA` |
| Totals / tax | `PartB-TI.TotalIncome`, `PartB_TTI.ComputationOfTaxLiability.*`, `PartB_TTI.TaxPaid.TaxesPaid.*` |
| ITR-3 business | `ITR3ScheduleBP.IncChrgUnHdProftGain`, `SpecBusinessInc`, `BusinessIncOthThanSpec` |

When CBDT renames a key:

1. Add the new path to the front of the relevant `firstNumber` / `firstString` list in the adapter.
2. Keep the old path as a fallback so prior-year JSON still parses.
3. Update this table.
4. Add or extend a sample JSON and a parser test.

Do not read raw CBDT keys from React components.

## Playbook for AI agents

### Add a new assessment or tax year

1. Copy the closest file in `src/config/taxRules/`. For the next Income-tax Act, 1961 assessment year, copy the latest `ay_*.json`. For a Tax Year under the Income-tax Act, 2025, copy `ty_2026_27.json`.
2. Save it as a new file in the same folder, for example `ay_2027_28.json`.
3. Update `metadata.id` to match the filename without `.json`, then update the label, years, slabs, rebate, exemptions, due dates, and notes.
4. Restart or rebuild the app. Every `*.json` file in `src/config/taxRules/` is picked up automatically for the dropdown, catalog, and assessment-year resolver.
5. Add a unit test that loads the new file and checks one slab and one CG rate.
6. Update this document and the README if the supported-year range changed.

### Add a red-flag rule

1. Create `src/auditor/rules/checkYourRule.ts` exporting a pure function `(itr, rules, ...) => RedFlag[]`.
2. Give every flag `whatWentWrong`, `whyItMatters`, and `howToFix`.
3. Call it from `runAuditChecks.ts`.
4. Add a Vitest case with a sample or fixture that triggers the flag.
5. Add the function to the catalog above.

### Add a new ITR schedule

1. Extend `NormalizedITR` with the new traced fields.
2. Map the CBDT paths in the relevant adapter through `safeGet.ts`.
3. If the schedule changes tax, consume it in `computeTax.ts` and emit a `CalculationStep`.
4. If it is disclosure-only, add an auditor rule.
5. Document the paths in the CBDT map.

## Privacy

No network call is made with return data. Sample JSONs use fictional PAN and Aadhaar values. The JSON explorer can mask sensitive keys for screenshots.

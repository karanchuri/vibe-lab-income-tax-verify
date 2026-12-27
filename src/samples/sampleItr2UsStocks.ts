export const sampleItr2UsStocks = {
  ITR: {
    ITR2: {
      CreationInfo: {
        SWVersionNo: '1.0',
        JSONCreatedBy: 'TaxVerifySample',
        JSONCreationDate: '2026-07-20',
        IntermediaryCity: 'Mumbai',
        Digest: '-',
      },
      Form_ITR2: {
        FormName: 'ITR-2',
        Description: 'Sample ITR-2 with US stocks and filing errors',
        AssessmentYear: '2026',
        SchemaVer: 'Ver1.0',
        FormVer: 'Ver1.0',
      },
      PartA_GEN1: {
        PersonalInfo: {
          AssesseeName: { FirstName: 'Rohan', SurNameOrOrgName: 'Mehta' },
          PAN: 'PQRSX6789K',
          DOB: '1986-09-03',
          Status: 'I',
          AadhaarCardNo: '111122223333',
        },
        FilingStatus: {
          ReturnFileSec: 11,
          OptOutNewTaxRegime: 'N',
          ResidentialStatus: 'RES',
        },
      },
      ScheduleS: {
        TotalGrossSalary: 1800000,
        DeductionUnderSection16ia: 75000,
        TotIncUnderHeadSalaries: 1725000,
      },
      ScheduleHP: { TotalIncomeChargeableUnHP: 0, PropertyDetails: [] },
      ScheduleCGFor23: {
        ShortTermCapGainFor23: {
          EquityMFonSTT: [
            {
              MFSectionCode: '1A',
              EquityMFonSTTDtls: {
                FullConsideration: 850000,
                DeductSec48: { CostOfAcq: 800000 },
                BalanceCG: 50000,
                CapgainonAssets: 50000,
              },
            },
          ],
          TotalSTCG: 50000,
        },
        LongTermCapGain23: {
          SaleOfEquityShareUs112A: { BalanceCG: 180000, CapgainonAssets: 180000 },
          TotalLTCG: 180000,
        },
        TotScheduleCGFor23: 230000,
      },
      Schedule112A: {
        Schedule112ADtls: [
          {
            ISINCode: 'US0378331005',
            ShareUnitName: 'US listed share treated as 112A',
            TotSaleValue: 420000,
            CostAcqWithoutIndx: 240000,
            Balance: 180000,
          },
        ],
        TotalBalance112A: 180000,
      },
      ScheduleOS: {
        IncChargeable: 64000,
        IncOthThanOwnRaceHorse: {
          DividendGross: 40000,
          IntrstFrmSavingBank: 8000,
          IntrstFrmTermDeposit: 16000,
          InterestGross: 24000,
        },
      },
      ScheduleSI: {
        SplCodeRateTax: [
          { SecCode: '1A', SplRatePercent: 20, SplRateInc: 50000, SplRateIncTax: 10000 },
          { SecCode: '2A', SplRatePercent: 12.5, SplRateInc: 180000, SplRateIncTax: 6875 },
        ],
        TotSplRateInc: 230000,
        TotSplRateIncTax: 16875,
      },
      ScheduleFSI: {
        ScheduleFSIDtls: [
          {
            CountryName: 'UNITED STATES OF AMERICA',
            CountryCodeExcludingIndia: 'US',
            TaxIdentificationNo: 'XXX-XX-6789',
            IncCapGain: { IncFrmOutsideInd: 230000, TaxPaidOutsideInd: 0, TaxReliefinInd: 0 },
            IncOthSrc: { IncFrmOutsideInd: 40000, TaxPaidOutsideInd: 10000, TaxReliefinInd: 10000 },
            TotalCountryWise: { IncFrmOutsideInd: 270000, TaxPaidOutsideInd: 10000, TaxReliefinInd: 10000 },
          },
        ],
      },
      ScheduleTR1: {
        ScheduleTR: [
          {
            CountryName: 'UNITED STATES OF AMERICA',
            TaxPaidOutsideIndia: 10000,
            TaxReliefOutsideIndia: 10000,
            ReliefClaimedUsSection: '90',
          },
        ],
        TotalTaxPaidOutsideIndia: 10000,
        TotalTaxReliefOutsideIndia: 10000,
      },
      ScheduleFA: {},
      PartB_TI: {
        Salaries: 1725000,
        IncomeFromHP: 0,
        CapGain: {
          ShortTerm: { ShortTerm20Per: 50000, ShortTermAppRate: 0, TotalShortTerm: 50000 },
          LongTerm: { LongTerm12_5Per: 180000, TotalLongTerm: 180000 },
          TotalCapGains: 230000,
        },
        IncFromOS: { TotIncFromOS: 64000 },
        GrossTotalIncome: 2019000,
        DeductionsUnderScheduleVIA: 0,
        TotalIncome: 2019000,
      },
      PartB_TTI: {
        ComputationOfTaxLiability: {
          TaxPayableOnTI: {
            TaxAtNormalRatesOnAggrInc: 148200,
            TaxAtSpecialRates: 16875,
            TaxPayableOnTotInc: 165075,
          },
          Rebate87A: 0,
          TaxPayableOnRebate: 165075,
          TotalSurcharge: 0,
          EducationCess: 6603,
          GrossTaxLiability: 171678,
          TaxRelief: { Section89: 0, Section90: 10000, Section91: 0, TotTaxRelief: 10000 },
          NetTaxLiability: 161678,
          IntrstPay: {
            IntrstPayUs234A: 0,
            IntrstPayUs234B: 0,
            IntrstPayUs234C: 0,
            LateFilingFee234F: 0,
          },
          AggregateTaxInterestLiability: 161678,
        },
        TaxPaid: {
          TaxesPaid: {
            AdvanceTax: 50000,
            TDS: 120000,
            TCS: 0,
            SelfAssessmentTax: 0,
            TotalTaxesPaid: 170000,
          },
          BalTaxPayable: 0,
        },
      },
      Verification: { Date: '2026-07-20' },
    },
  },
}

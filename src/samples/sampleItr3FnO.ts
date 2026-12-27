export const sampleItr3FnO = {
  ITR: {
    ITR3: {
      CreationInfo: {
        SWVersionNo: '1.0',
        JSONCreatedBy: 'TaxVerifySample',
        JSONCreationDate: '2026-08-12',
        IntermediaryCity: 'Pune',
        Digest: '-',
      },
      Form_ITR3: {
        FormName: 'ITR-3',
        Description: 'Sample ITR-3 with salary, F&O and crypto',
        AssessmentYear: '2026',
        SchemaVer: 'Ver1.0',
        FormVer: 'Ver1.0',
      },
      PartA_GEN1: {
        PersonalInfo: {
          AssesseeName: { FirstName: 'Neel', SurNameOrOrgName: 'Kapoor' },
          PAN: 'AAAPK4321L',
          DOB: '1984-01-22',
          Status: 'I',
        },
        FilingStatus: {
          ReturnFileSec: 11,
          OptOutNewTaxRegime: 'N',
          ResidentialStatus: 'RES',
        },
      },
      ScheduleS: {
        TotalGrossSalary: 1500000,
        DeductionUnderSection16ia: 75000,
        TotIncUnderHeadSalaries: 1425000,
      },
      ScheduleHP: { TotalIncomeChargeableUnHP: 0, PropertyDetails: [] },
      ITR3ScheduleBP: {
        IncChrgUnHdProftGain: 220000,
        SpecBusinessInc: { NetPLFromSpecBus: 0 },
        BusinessIncOthThanSpec: { AdjustedPLOthThanSpecBus: 220000 },
      },
      ScheduleCGFor23: {
        ShortTermCapGainFor23: { TotalSTCG: 0 },
        LongTermCapGain23: { TotalLTCG: 0 },
        IncmFromVDATrnsf: 35000,
        TotScheduleCGFor23: 35000,
        AccruOrRecOfCG: {
          VDATrnsfGainsUnder30Per: {
            DateRange: {
              Upto15Of6: 0,
              Upto15Of9: 10000,
              Up16Of9To15Of12: 15000,
              Up16Of12To15Of3: 10000,
              Up16Of3To31Of3: 0,
            },
          },
        },
      },
      ScheduleVDA: {
        ScheduleVDADtls: [
          {
            DateofAcquisition: '2025-05-10',
            DateofTransfer: '2025-11-02',
            HeadUndIncTaxed: 'CG',
            AcquisitionCost: 40000,
            ConsidReceived: 75000,
            IncomeFromVDA: 35000,
          },
          {
            DateofAcquisition: '2025-08-01',
            DateofTransfer: '2026-01-15',
            HeadUndIncTaxed: 'CG',
            AcquisitionCost: 20000,
            ConsidReceived: 12000,
            IncomeFromVDA: -8000,
          },
        ],
        TotIncCapGain: 35000,
      },
      ScheduleOS: {
        IncChargeable: 12000,
        IncOthThanOwnRaceHorse: { IntrstFrmSavingBank: 12000, InterestGross: 12000, DividendGross: 0 },
      },
      ScheduleSI: {
        SplCodeRateTax: [{ SecCode: '21', SplRatePercent: 30, SplRateInc: 35000, SplRateIncTax: 10500 }],
        TotSplRateInc: 35000,
        TotSplRateIncTax: 10500,
      },
      PartB_TI: {
        Salaries: 1425000,
        IncomeFromHP: 0,
        ProfBusGain: 220000,
        CapGain: {
          ShortTerm: { ShortTerm20Per: 0, ShortTermAppRate: 0, TotalShortTerm: 0 },
          LongTerm: { LongTerm12_5Per: 0, TotalLongTerm: 0 },
          CapGains30Per115BBH: 35000,
          TotalCapGains: 35000,
        },
        IncFromOS: { TotIncFromOS: 12000 },
        GrossTotalIncome: 1692000,
        DeductionsUnderScheduleVIA: 0,
        TotalIncome: 1692000,
      },
      PartB_TTI: {
        ComputationOfTaxLiability: {
          TaxPayableOnTI: {
            TaxAtNormalRatesOnAggrInc: 131400,
            TaxAtSpecialRates: 10500,
            TaxPayableOnTotInc: 141900,
          },
          Rebate87A: 0,
          TotalSurcharge: 0,
          EducationCess: 5676,
          GrossTaxLiability: 147576,
          TaxRelief: { Section89: 0, Section90: 0, Section91: 0, TotTaxRelief: 0 },
          NetTaxLiability: 147576,
          IntrstPay: {
            IntrstPayUs234A: 0,
            IntrstPayUs234B: 0,
            IntrstPayUs234C: 0,
            LateFilingFee234F: 0,
          },
          AggregateTaxInterestLiability: 147576,
        },
        TaxPaid: {
          TaxesPaid: {
            AdvanceTax: 40000,
            TDS: 110000,
            TCS: 0,
            SelfAssessmentTax: 0,
            TotalTaxesPaid: 150000,
          },
        },
      },
      Verification: { Date: '2026-08-12' },
    },
  },
}

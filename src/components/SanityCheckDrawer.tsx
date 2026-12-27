import { useMemo, useState } from 'react'
import {
  Alert,
  Button,
  Divider,
  Drawer,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import type { AuditReport } from '../types/auditReport'
import type { TaxRules } from '../types/taxRules'
import { formatInr, roundRupee } from '../utils/money'
import { computeSlabTax } from '../engine/slabCalculator'

interface SanityCheckDrawerProps {
  open: boolean
  onClose: () => void
  report?: AuditReport
  rules: TaxRules
}

export function SanityCheckDrawer({ open, onClose, report, rules }: SanityCheckDrawerProps) {
  const [salary, setSalary] = useState('1200000')
  const [indianGain, setIndianGain] = useState('0')
  const [usGain, setUsGain] = useState('0')
  const [usDividend, setUsDividend] = useState('0')

  const estimate = useMemo(() => {
    const salaryGross = Number(salary) || 0
    const indian = Number(indianGain) || 0
    const us = Number(usGain) || 0
    const dividend = Number(usDividend) || 0
    const salaryNet = Math.max(0, salaryGross - rules.regimes.new.standardDeductionSalary)
    const ltcgExemption = Math.min(Math.max(indian, 0), rules.capitalGains.indianListedEquityLTCG.exemption)
    const slabIncome = salaryNet + Math.max(0, us) + dividend
    const slabTax = computeSlabTax(slabIncome, rules.regimes.new.slabs).tax
    const rebate =
      slabIncome + Math.max(0, indian) <= rules.regimes.new.rebate87A.incomeThreshold
        ? Math.min(rules.regimes.new.rebate87A.maxAmount, slabTax)
        : 0
    const special =
      roundRupee(Math.max(0, indian - ltcgExemption) * Number(rules.capitalGains.indianListedEquityLTCG.rate))
    const tax = Math.max(0, slabTax - rebate) + special
    const cess = roundRupee(tax * rules.cessRate)
    return { salaryNet, slabIncome, tax: tax + cess }
  }, [indianGain, rules, salary, usDividend, usGain])

  return (
    <Drawer anchor="right" open={open} onClose={onClose}>
      <Stack spacing={2} sx={{ width: { xs: 320, sm: 380 }, p: 3 }}>
        <Typography variant="h6">Quick sanity check</Typography>
        <Typography color="text.secondary">
          Enter the numbers you already know. This uses new-regime AY rules and is only a mental cross-check.
        </Typography>
        <TextField label="Form 16 gross salary" value={salary} onChange={(event) => setSalary(event.target.value)} />
        <TextField label="Indian listed equity LTCG" value={indianGain} onChange={(event) => setIndianGain(event.target.value)} />
        <TextField label="US / foreign short-term gain" value={usGain} onChange={(event) => setUsGain(event.target.value)} />
        <TextField label="US dividends" value={usDividend} onChange={(event) => setUsDividend(event.target.value)} />
        <Divider />
        <Typography>Approximate expected tax including cess: {formatInr(estimate.tax)}</Typography>
        {report ? (
          <Alert severity={Math.abs(report.expectedTax - estimate.tax) <= 5000 ? 'success' : 'warning'}>
            Uploaded ITR expected tax is {formatInr(report.expectedTax)}. Difference vs your estimate:{' '}
            {formatInr(report.expectedTax - estimate.tax)}.
          </Alert>
        ) : (
          <Alert severity="info">Load an ITR JSON to compare this estimate with the filed return.</Alert>
        )}
        <Button onClick={onClose}>Close</Button>
      </Stack>
    </Drawer>
  )
}

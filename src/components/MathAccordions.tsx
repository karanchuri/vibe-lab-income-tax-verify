import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Chip,
  Stack,
  Typography,
} from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import type { CalculationStep } from '../types/auditReport'
import { formatInr } from '../utils/money'

const STATUS_COLOR = {
  VERIFIED: 'success',
  MISMATCH: 'error',
  WARNING: 'warning',
  INFO: 'default',
} as const

export function MathAccordions({ steps }: { steps: CalculationStep[] }) {
  return (
    <Stack spacing={1}>
      {steps.map((step) => (
        <Accordion key={step.id} disableGutters>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ width: '100%', pr: 2, justifyContent: 'space-between' }}>
              <Typography sx={{ fontWeight: 700 }}>{step.head}</Typography>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Typography color="text.secondary">{step.section}</Typography>
                <Chip size="small" label={step.status} color={STATUS_COLOR[step.status]} />
              </Stack>
            </Stack>
          </AccordionSummary>
          <AccordionDetails>
            <Stack spacing={1}>
              <Typography>{step.formulaBreakdown}</Typography>
              <Typography variant="body2">Income / gain: {formatInr(step.netGainOrIncome)}</Typography>
              <Typography variant="body2">Exemption: {formatInr(step.exemptionApplied)}</Typography>
              <Typography variant="body2">Taxable amount: {formatInr(step.taxableAmount)}</Typography>
              <Typography variant="body2">Rate: {step.appliedRateLabel}</Typography>
              <Typography variant="body2">Expected tax: {formatInr(step.expectedTax)}</Typography>
              <Typography variant="body2">Filed tax: {formatInr(step.filedTax)}</Typography>
              <Typography variant="body2">JSON path: {step.jsonSourcePath}</Typography>
            </Stack>
          </AccordionDetails>
        </Accordion>
      ))}
    </Stack>
  )
}

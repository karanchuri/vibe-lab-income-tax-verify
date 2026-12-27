import { Alert, Chip, Grid, Paper, Stack, Typography } from '@mui/material'
import type { AuditReport } from '../types/auditReport'
import { formatInr } from '../utils/money'

const VERDICT_COPY = {
  VERIFIED: { severity: 'success' as const, label: 'VERIFIED' },
  NEEDS_REVIEW: { severity: 'warning' as const, label: 'NEEDS REVIEW' },
  CRITICAL_ISSUES: { severity: 'error' as const, label: 'CRITICAL ISSUES FOUND' },
}

export function VerdictBanner({ report }: { report: AuditReport }) {
  const copy = VERDICT_COPY[report.verdict]
  const payable = report.refundOrPayable
  return (
    <Paper sx={{ p: 3 }}>
      <Stack spacing={2}>
        <Alert severity={copy.severity} variant="filled">
          <Typography variant="h6">{copy.label}</Typography>
          <Typography>
            {report.taxpayerName} · {report.panMasked} · {report.formType} · AY {report.assessmentYear}
          </Typography>
        </Alert>
        <Grid container spacing={2}>
          {[
            ['Tax regime', report.regime === 'new' ? 'New regime' : 'Old regime'],
            ['Total income', formatInr(report.totalIncome)],
            ['Expected tax', formatInr(report.expectedTax)],
            ['Filed tax', formatInr(report.filedTax)],
            ['Taxes paid', formatInr(report.taxesPaid)],
            [payable >= 0 ? 'Refund estimate' : 'Payable estimate', formatInr(Math.abs(payable))],
          ].map(([label, value]) => (
            <Grid key={label} size={{ xs: 12, sm: 6, md: 4 }}>
              <Typography variant="body2" color="text.secondary">
                {label}
              </Typography>
              <Typography variant="h6">{value}</Typography>
            </Grid>
          ))}
        </Grid>
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
          <Chip label={report.rulesLabel} />
          <Chip label={`${report.flags.filter((flag) => flag.severity === 'CRITICAL').length} critical`} color="error" variant="outlined" />
          <Chip label={`${report.flags.filter((flag) => flag.severity === 'WARNING').length} warnings`} color="warning" variant="outlined" />
        </Stack>
      </Stack>
    </Paper>
  )
}

import { Box, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import type { RegimeComparison } from '../types/auditReport'
import { formatInr } from '../utils/money'

function Bar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const width = max > 0 ? Math.max(6, (value / max) * 100) : 6
  return (
    <Stack spacing={0.5}>
      <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
        <Typography variant="body2">{label}</Typography>
        <Typography variant="body2">{formatInr(value)}</Typography>
      </Stack>
      <Box sx={{ height: 12, bgcolor: 'action.hover', borderRadius: 99 }}>
        <Box sx={{ width: `${width}%`, height: '100%', bgcolor: color, borderRadius: 99 }} />
      </Box>
    </Stack>
  )
}

export function RegimeComparisonCard({ comparison }: { comparison: RegimeComparison }) {
  const max = Math.max(comparison.newRegimeTax, comparison.oldRegimeTax, 1)
  return (
    <Paper sx={{ p: 3 }}>
      <Stack spacing={2}>
        <Typography variant="h6">Old vs new regime</Typography>
        <Typography color="text.secondary">
          {comparison.filedIsCheaperOrEqual
            ? 'The filed regime is the cheaper or equal option on these numbers.'
            : `Switching to the ${comparison.recommended} regime could save about ${formatInr(comparison.savingsIfSwitched)}.`}
        </Typography>
        <Bar label="New regime" value={comparison.newRegimeTax} max={max} color="#0F3D4C" />
        <Bar label="Old regime" value={comparison.oldRegimeTax} max={max} color="#B45309" />
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Regime</TableCell>
              <TableCell align="right">Estimated tax</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow>
              <TableCell>New</TableCell>
              <TableCell align="right">{formatInr(comparison.newRegimeTax)}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell>Old</TableCell>
              <TableCell align="right">{formatInr(comparison.oldRegimeTax)}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell>Filed</TableCell>
              <TableCell align="right">{comparison.filedRegime === 'new' ? 'New' : 'Old'}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Stack>
    </Paper>
  )
}

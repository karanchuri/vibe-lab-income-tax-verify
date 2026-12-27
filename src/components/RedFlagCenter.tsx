import { useMemo, useState } from 'react'
import { Alert, Chip, List, ListItem, Paper, Stack, Typography } from '@mui/material'
import type { FlagSeverity, RedFlag } from '../types/auditReport'

const FILTERS: Array<FlagSeverity | 'ALL'> = ['ALL', 'CRITICAL', 'WARNING', 'INFO']

export function RedFlagCenter({ flags }: { flags: RedFlag[] }) {
  const [filter, setFilter] = useState<FlagSeverity | 'ALL'>('ALL')
  const visible = useMemo(
    () => (filter === 'ALL' ? flags : flags.filter((flag) => flag.severity === filter)),
    [filter, flags],
  )

  return (
    <Paper sx={{ p: 3 }}>
      <Stack spacing={2}>
        <Typography variant="h6">Red-flag audit center</Typography>
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
          {FILTERS.map((item) => (
            <Chip
              key={item}
              label={item}
              color={filter === item ? 'primary' : 'default'}
              onClick={() => setFilter(item)}
            />
          ))}
        </Stack>
        {visible.length === 0 ? (
          <Alert severity="success">No flags in this filter.</Alert>
        ) : (
          visible.map((flag) => (
            <Alert
              key={flag.id}
              severity={flag.severity === 'CRITICAL' ? 'error' : flag.severity === 'WARNING' ? 'warning' : 'info'}
            >
              <Typography sx={{ fontWeight: 700 }}>{flag.title}</Typography>
              <Typography variant="body2">What went wrong: {flag.whatWentWrong}</Typography>
              <Typography variant="body2">Why it matters: {flag.whyItMatters}</Typography>
              <Typography variant="body2">How to ask your CA to fix it: {flag.howToFix}</Typography>
              {flag.jsonSourcePath ? (
                <Typography variant="caption">JSON path: {flag.jsonSourcePath}</Typography>
              ) : null}
              {flag.checklist ? (
                <List dense>
                  {flag.checklist.map((item) => (
                    <ListItem key={item} sx={{ py: 0 }}>
                      {item}
                    </ListItem>
                  ))}
                </List>
              ) : null}
            </Alert>
          ))
        )}
      </Stack>
    </Paper>
  )
}

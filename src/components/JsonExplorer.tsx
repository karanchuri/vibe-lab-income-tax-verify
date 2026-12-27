import { useMemo, useState } from 'react'
import { Box, FormControlLabel, Paper, Stack, Switch, TextField, Typography } from '@mui/material'
import { maskJson } from '../utils/mask'

function TreeNode({ name, value }: { name: string; value: unknown }) {
  const [open, setOpen] = useState(name === 'ITR' || name === 'root')
  const isObject = value !== null && typeof value === 'object'
  if (!isObject) {
    return (
      <Typography variant="body2" sx={{ fontFamily: 'ui-monospace, monospace' }}>
        {name}: {String(value)}
      </Typography>
    )
  }
  const entries = Array.isArray(value)
    ? value.map((item, index) => [String(index), item] as const)
    : Object.entries(value as Record<string, unknown>)
  return (
    <Box sx={{ pl: 1.5, borderLeft: '1px solid', borderColor: 'divider' }}>
      <Typography
        variant="body2"
        onClick={() => setOpen((current) => !current)}
        sx={{ cursor: 'pointer', fontWeight: 700 }}
      >
        {open ? '▾' : '▸'} {name}
      </Typography>
      {open
        ? entries.map(([childName, child]) => <TreeNode key={childName} name={childName} value={child} />)
        : null}
    </Box>
  )
}

export function JsonExplorer({ payload }: { payload: unknown }) {
  const [query, setQuery] = useState('')
  const [masked, setMasked] = useState(true)
  const data = useMemo(() => (masked ? maskJson(payload) : payload), [masked, payload])
  const text = useMemo(() => JSON.stringify(data, null, 2), [data])
  const filtered = query
    ? text
        .split('\n')
        .filter((line) => line.toLowerCase().includes(query.toLowerCase()))
        .join('\n')
    : ''

  return (
    <Paper sx={{ p: 3 }}>
      <Stack spacing={2}>
        <Typography variant="h6">Raw JSON and schedule explorer</Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            size="small"
            label="Search JSON"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            fullWidth
          />
          <FormControlLabel
            control={<Switch checked={masked} onChange={(event) => setMasked(event.target.checked)} />}
            label="Mask PAN / Aadhaar / accounts"
          />
        </Stack>
        {query ? (
          <Box component="pre" sx={{ m: 0, whiteSpace: 'pre-wrap', fontSize: 12 }}>
            {filtered || 'No matching lines.'}
          </Box>
        ) : (
          <TreeNode name="root" value={data} />
        )}
      </Stack>
    </Paper>
  )
}

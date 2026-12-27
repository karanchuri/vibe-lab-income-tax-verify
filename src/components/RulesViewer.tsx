import { useState } from 'react'
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField, Typography } from '@mui/material'
import type { TaxRules } from '../types/taxRules'

interface RulesViewerProps {
  open: boolean
  rules: TaxRules
  onClose: () => void
  onOverride: (rules: TaxRules) => void
}

export function RulesViewer({ open, rules, onClose, onOverride }: RulesViewerProps) {
  const [draft, setDraft] = useState(JSON.stringify(rules, null, 2))
  const [error, setError] = useState('')

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>Tax rules JSON ({rules.metadata.label})</DialogTitle>
      <DialogContent>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          These rates drive every calculation. Overrides stay in memory for this session only.
        </Typography>
        <TextField
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          multiline
          minRows={18}
          fullWidth
          slotProps={{ input: { sx: { fontFamily: 'ui-monospace, monospace', fontSize: 12 } } }}
        />
        {error ? (
          <Typography color="error" sx={{ mt: 1 }}>
            {error}
          </Typography>
        ) : null}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
        <Button
          variant="contained"
          onClick={() => {
            try {
              onOverride(JSON.parse(draft) as TaxRules)
              setError('')
              onClose()
            } catch {
              setError('Override JSON is invalid.')
            }
          }}
        >
          Apply in-memory override
        </Button>
      </DialogActions>
    </Dialog>
  )
}

import { useRef, useState } from 'react'
import { Box, Button, Paper, Stack, Typography } from '@mui/material'
import UploadFileIcon from '@mui/icons-material/UploadFile'
import { SAMPLE_RETURNS } from '../samples'

interface UploadZoneProps {
  onPayload: (payload: unknown, sourceLabel: string) => void
  error?: string
}

export function UploadZone({ onPayload, error }: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)

  async function readFile(file: File) {
    const text = await file.text()
    onPayload(JSON.parse(text), file.name)
  }

  return (
    <Paper
      variant="outlined"
      onDragOver={(event) => {
        event.preventDefault()
        setDragOver(true)
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(event) => {
        event.preventDefault()
        setDragOver(false)
        const file = event.dataTransfer.files[0]
        if (file) void readFile(file).catch(() => onPayload(null, file.name))
      }}
      sx={{
        p: { xs: 3, md: 5 },
        borderStyle: 'dashed',
        borderWidth: 2,
        borderColor: dragOver ? 'primary.main' : 'divider',
        bgcolor: dragOver ? 'action.hover' : 'background.paper',
      }}
    >
      <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center' }}>
        <UploadFileIcon color="primary" sx={{ fontSize: 48 }} />
        <Typography variant="h5">Drop your filed ITR JSON here</Typography>
        <Typography color="text.secondary" sx={{ maxWidth: 560 }}>
          Parsing, tax recalculation, and red-flag checks run entirely in this browser. PAN, Aadhaar, bank details, and income figures never leave your machine.
        </Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <Button variant="contained" onClick={() => inputRef.current?.click()}>
            Choose JSON file
          </Button>
          {Object.values(SAMPLE_RETURNS).map((sample) => (
            <Button key={sample.id} variant="outlined" onClick={() => onPayload(sample.payload, sample.label)}>
              {sample.label}
            </Button>
          ))}
        </Stack>
        {error ? (
          <Typography color="error" role="alert">
            {error}
          </Typography>
        ) : null}
        <Box
          component="input"
          ref={inputRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) void readFile(file).catch(() => onPayload(null, file.name))
          }}
        />
      </Stack>
    </Paper>
  )
}

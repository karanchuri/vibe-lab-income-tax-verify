import { useMemo, useState } from 'react'
import {
  Alert,
  AppBar,
  Box,
  Button,
  Container,
  CssBaseline,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Tab,
  Tabs,
  ThemeProvider,
  Toolbar,
  Typography,
} from '@mui/material'
import DarkModeIcon from '@mui/icons-material/DarkMode'
import LightModeIcon from '@mui/icons-material/LightMode'
import { cloneTaxRules, DEFAULT_TAX_RULES_ID, getTaxRules, listTaxRules, resolveTaxRulesId } from './config/taxRules'
import glossary from './config/glossary.json'
import { runFullAnalysis } from './engine/runFullAnalysis'
import { parseItrJson } from './parsers/parseItrJson'
import type { AuditReport } from './types/auditReport'
import type { TaxRules, TaxRulesId } from './types/taxRules'
import { JsonExplorer } from './components/JsonExplorer'
import { MathAccordions } from './components/MathAccordions'
import { RedFlagCenter } from './components/RedFlagCenter'
import { RegimeComparisonCard } from './components/RegimeComparisonCard'
import { RulesViewer } from './components/RulesViewer'
import { SanityCheckDrawer } from './components/SanityCheckDrawer'
import { UploadZone } from './components/UploadZone'
import { VerdictBanner } from './components/VerdictBanner'
import { buildTheme } from './theme'

export default function App() {
  const [mode, setMode] = useState<'light' | 'dark'>('light')
  const [rulesId, setRulesId] = useState<TaxRulesId>(DEFAULT_TAX_RULES_ID)
  const [rulesOverride, setRulesOverride] = useState<TaxRules | null>(null)
  const [payload, setPayload] = useState<unknown>(null)
  const [sourceLabel, setSourceLabel] = useState('')
  const [error, setError] = useState('')
  const [tab, setTab] = useState(0)
  const [sanityOpen, setSanityOpen] = useState(false)
  const [rulesOpen, setRulesOpen] = useState(false)
  const theme = useMemo(() => buildTheme(mode), [mode])
  const rules = rulesOverride ?? getTaxRules(rulesId)

  const report: AuditReport | null = useMemo(() => {
    if (!payload) return null
    try {
      return runFullAnalysis(payload, rules, rulesId)
    } catch {
      return null
    }
  }, [payload, rules, rulesId])

  function loadPayload(next: unknown, label: string) {
    try {
      if (!next) throw new Error('Could not read that JSON file.')
      const parsed = parseItrJson(next)
      setPayload(next)
      setSourceLabel(label)
      setError('')
      setTab(0)
      if (!rulesOverride) setRulesId(resolveTaxRulesId(parsed.assessmentYear))
    } catch (caught) {
      setPayload(null)
      setError(caught instanceof Error ? caught.message : 'Unable to parse this ITR JSON.')
    }
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppBar
        position="sticky"
        color="transparent"
        elevation={0}
        sx={{ borderBottom: 1, borderColor: 'divider', backdropFilter: 'blur(10px)', color: 'text.primary' }}
      >
        <Toolbar sx={{ gap: 2, flexWrap: 'wrap' }}>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            TaxVerify
          </Typography>
          <FormControl size="small" sx={{ minWidth: 220 }}>
            <InputLabel>Tax rules</InputLabel>
            <Select
              label="Tax rules"
              value={rulesId}
              onChange={(event) => {
                setRulesOverride(null)
                setRulesId(event.target.value as TaxRulesId)
              }}
            >
              {listTaxRules().map((item) => (
                <MenuItem key={item.metadata.id} value={item.metadata.id}>
                  {item.metadata.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Button color="inherit" onClick={() => setRulesOpen(true)}>View rules</Button>
          <Button color="inherit" onClick={() => setSanityOpen(true)}>Sanity check</Button>
          <Button
            color="inherit"
            onClick={() => setMode((current) => (current === 'light' ? 'dark' : 'light'))}
            startIcon={mode === 'light' ? <DarkModeIcon /> : <LightModeIcon />}
          >
            {mode === 'light' ? 'Dark' : 'Light'}
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Box>
            <Typography variant="h4">Indian ITR JSON verifier</Typography>
            <Typography color="text.secondary" sx={{ mt: 1, maxWidth: 760 }}>
              Recalculate tax from a filed or draft ITR-1, ITR-2, or ITR-3 JSON and review red flags before you treat the return as final. This is an assistive check, not a substitute for a chartered accountant.
            </Typography>
          </Box>

          {!payload ? <UploadZone onPayload={loadPayload} error={error} /> : null}

          {payload && report ? (
            <>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ justifyContent: 'space-between' }}>
                <Typography color="text.secondary">Loaded: {sourceLabel}</Typography>
                <Button
                  onClick={() => {
                    setPayload(null)
                    setSourceLabel('')
                  }}
                >
                  Verify another JSON
                </Button>
              </Stack>
              <VerdictBanner report={report} />
              <Tabs value={tab} onChange={(_event, value: number) => setTab(value)} variant="scrollable">
                <Tab label="Calculations" />
                <Tab label="Red flags" />
                <Tab label="Regimes" />
                <Tab label="JSON explorer" />
                <Tab label="Glossary" />
              </Tabs>
              {tab === 0 ? <MathAccordions steps={report.steps} /> : null}
              {tab === 1 ? <RedFlagCenter flags={report.flags} /> : null}
              {tab === 2 ? <RegimeComparisonCard comparison={report.comparison} /> : null}
              {tab === 3 ? <JsonExplorer payload={payload} /> : null}
              {tab === 4 ? (
                <Stack spacing={1.5}>
                  {Object.entries(glossary).map(([term, meaning]) => (
                    <Alert key={term} severity="info" icon={false}>
                      <Typography sx={{ fontWeight: 700 }}>{term}</Typography>
                      <Typography variant="body2">{meaning}</Typography>
                    </Alert>
                  ))}
                </Stack>
              ) : null}
            </>
          ) : null}

          {payload && !report ? (
            <Alert severity="error">The JSON was loaded but analysis failed. Check that it is a supported ITR file.</Alert>
          ) : null}
        </Stack>
      </Container>

      <SanityCheckDrawer open={sanityOpen} onClose={() => setSanityOpen(false)} report={report ?? undefined} rules={rules} />
      <RulesViewer
        key={rules.metadata.id}
        open={rulesOpen}
        rules={cloneTaxRules(rules)}
        onClose={() => setRulesOpen(false)}
        onOverride={setRulesOverride}
      />
    </ThemeProvider>
  )
}

import { sampleItr1 } from './sampleItr1'
import { sampleItr2UsStocks } from './sampleItr2UsStocks'
import { sampleItr3FnO } from './sampleItr3FnO'

export const SAMPLE_RETURNS = {
  itr1: { id: 'itr1', label: 'Load Sample ITR-1', payload: sampleItr1 },
  itr2: { id: 'itr2', label: 'Load Sample ITR-2 (US Stocks + Errors)', payload: sampleItr2UsStocks },
  itr3: { id: 'itr3', label: 'Load Sample ITR-3', payload: sampleItr3FnO },
} as const

export { sampleItr1, sampleItr2UsStocks, sampleItr3FnO }

import { defineStore } from 'pinia'
import { useSdrDecodeFeed } from './sdrSlices/useSdrDecodeFeed'
import { useSdrFrequencyLibrary } from './sdrSlices/useSdrFrequencyLibrary'
import { useSdrPreferences } from './sdrSlices/useSdrPreferences'
import { useSdrSpectrumOverlay } from './sdrSlices/useSdrSpectrumOverlay'
import { useSdrTuningSession } from './sdrSlices/useSdrTuningSession'

export type {
  DecodeEvent,
  SdrFrequencyGroup,
  SdrMode,
  SdrRadio,
  SdrSpectrumFrame,
  SdrStoredFrequency,
  SdrTab,
} from './sdrSlices/sdrTypes'

/**
 * The SDR section's one store. It is composed from focused slices under
 * `sdrSlices/` — tuning session, preferences, frequency library, decode feed
 * and spectrum overlay — each a setup function returning its own refs and
 * actions; the store spreads them into one flat API, so callers read
 * `useSdrStore().<member>` whichever slice owns it.
 *
 * Which radio decodes APRS or AIS is not here: the radio hub's web package
 * keeps it, behind the `receivers` capability.
 */
export const useSdrStore = defineStore('sdr', () => {
  const tuningSession = useSdrTuningSession()
  const preferences = useSdrPreferences(tuningSession)
  const frequencyLibrary = useSdrFrequencyLibrary()
  const decodeFeed = useSdrDecodeFeed()
  const spectrumOverlay = useSdrSpectrumOverlay()

  return {
    ...tuningSession,
    ...preferences,
    ...frequencyLibrary,
    ...decodeFeed,
    ...spectrumOverlay,
  }
})

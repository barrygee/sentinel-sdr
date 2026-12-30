import { describe, it, expect } from 'vitest'
import type { SettingControl } from '@sentinel/shell-api/types/settings'
import JsonDataControl from '@sentinel/shell-api/settings/JsonDataControl.vue'
import { getSettingItems, getSettingsSections } from '@sentinel/shell-api/shell/settingsRegistry'
import { registerSdrSettings } from './settings'
import SdrOptionsControl from './settings/SdrOptionsControl.vue'

registerSdrSettings()

/** The control that edits one of the section's JSON data files. */
function dataFileControl(url: string, filename: string): SettingControl {
  return {
    component: JsonDataControl,
    props: { getUrl: url, postUrl: url, filename },
    emits: ['stage'],
    layout: 'half-stacked',
  }
}

/**
 * This section's part of Settings › SDR: which control edits each setting, with
 * which props and events, and its card layout. Pinned, so moving a setting
 * can't silently change how it is edited.
 */
const EXPECTED: Array<[id: string, control: SettingControl]> = [
  ['sdr-options', { component: SdrOptionsControl, emits: ['stage', 'commit'], layout: 'half' }],
  ['sdr-frequencies-file', dataFileControl('/api/sdr/data/frequencies', 'sdr_frequencies.json')],
  ['sdr-bandplan-file', dataFileControl('/api/sdr/data/bandplan', 'sdr_bandplan.json')],
]

describe('SDR settings catalogue', () => {
  it('adds the SDR page to the Settings nav', () => {
    expect(getSettingsSections()).toContainEqual({
      key: 'sdr',
      label: 'SDR',
      order: 50,
      domain: false,
    })
  })

  it('lists every setting in order, with the control that edits it', () => {
    const sdrItems = getSettingItems().filter((item) => item.section === 'sdr')
    expect(sdrItems.map((item) => [item.id, item.control])).toEqual(EXPECTED)
  })

  // The page also holds the radio hub's cards, which must stay when SDR is off.
  it('ties each of its cards to the SDR section being on', () => {
    const sdrItems = getSettingItems().filter((item) => item.section === 'sdr')
    expect(sdrItems.map((item) => item.domain)).toEqual(['sdr', 'sdr', 'sdr'])
  })
})

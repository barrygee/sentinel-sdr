import {
  registerSettingItems,
  registerSettingsSection,
} from '@sentinel/shell-api/shell/settingsRegistry'
import JsonDataControl from '@sentinel/shell-api/settings/JsonDataControl.vue'
import {
  SDR_SETTINGS_POSITIONS,
  SDR_SETTINGS_SECTION,
} from '@sentinel/shell-api/shell/sdrSettingsSection'
import SdrOptionsControl from './settings/SdrOptionsControl.vue'

/**
 * The SDR section's cards of Settings › SDR: the receiver options and the
 * frequency / band-plan files. The page also holds the radio hub's Radios card
 * and this machine's cards, which stay when this section is switched off, so
 * each card here names SDR as its `domain` and hides with it.
 */
export function registerSdrSettings(): void {
  registerSettingsSection({ ...SDR_SETTINGS_SECTION })

  registerSettingItems([
    {
      section: 'sdr',
      sectionLabel: 'SDR',
      domain: 'sdr',
      id: 'sdr-options',
      label: 'SDR Options',
      desc: '',
      // The options box shows names and checkboxes only, so its per-option prose
      // lives here instead — searchable without putting text back on the page.
      searchTerms:
        'auto-center waterfall on tune snap to known frequencies show band plan display known frequencies mute audio while decoding record raw iq capture u8 recordings large files waterfall spectrum scan search resume delay seconds hold resume',
      control: { component: SdrOptionsControl, emits: ['stage', 'commit'], layout: 'half' },
      // The group heading already reads SDR OPTIONS directly above the card, so
      // the card's own title only said it twice. Kept in the registry (screen
      // readers and search still need a name for the box) but hidden on screen.
      hideLabel: true,
      groupLabel: 'SDR OPTIONS',
      position: SDR_SETTINGS_POSITIONS.options,
    },
    {
      section: 'sdr',
      sectionLabel: 'SDR',
      domain: 'sdr',
      id: 'sdr-frequencies-file',
      label: 'Frequencies & Groups (JSON)',
      desc: '',
      searchTerms:
        'bulk-edit frequency groups stored frequencies search ranges raw json backend/data/sdr_frequencies.json database',
      control: {
        component: JsonDataControl,
        props: {
          getUrl: '/api/sdr/data/frequencies',
          postUrl: '/api/sdr/data/frequencies',
          filename: 'sdr_frequencies.json',
        },
        emits: ['stage'],
        layout: 'half-stacked',
      },
      groupLabel: 'FREQUENCY DATA',
      position: SDR_SETTINGS_POSITIONS.frequencyData,
    },
    {
      section: 'sdr',
      sectionLabel: 'SDR',
      domain: 'sdr',
      id: 'sdr-bandplan-file',
      label: 'Band Plan (JSON)',
      desc: '',
      searchTerms:
        'bulk-edit coloured rf band-plan strip raw json backend/data/sdr_bandplan.json database',
      control: {
        component: JsonDataControl,
        props: {
          getUrl: '/api/sdr/data/bandplan',
          postUrl: '/api/sdr/data/bandplan',
          filename: 'sdr_bandplan.json',
        },
        emits: ['stage'],
        layout: 'half-stacked',
      },
      position: SDR_SETTINGS_POSITIONS.frequencyData,
    },
  ])
}

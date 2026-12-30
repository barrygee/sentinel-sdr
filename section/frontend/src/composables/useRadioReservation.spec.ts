import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useSettingsStore } from '@sentinel/shell-api/stores/settings'
import { useSdrStore } from '../stores/sdr'
import { useRadioReservation } from './useRadioReservation'

// A reserved radio is locked out of the SDR panel, so getting this wrong
// either strands a dongle the operator can still use, or hands the panel a
// receiver another section depends on. How the saved settings are read is
// tested with the platform's `radioReservations`.
describe('useRadioReservation', () => {
  const mirroredRadio = {
    id: 3,
    name: 'Attic',
    host: '10.0.0.5',
    port: 1234,
    enabled: true,
    sdr_manager_host_id: 7,
    sdr_manager_device_id: 'serial:97710286',
  }

  function saveAdsbSource(deviceId: string): void {
    useSettingsStore().setSetting('air', 'offgridSdrSource', {
      sdr_manager_host_id: 7,
      sdr_manager_device_id: deviceId,
    })
  }

  beforeEach(() => {
    setActivePinia(createPinia())
    useSdrStore().radios = [mirroredRadio]
  })

  it('reports no reservation on a free radio', () => {
    expect(useRadioReservation().radioReservation(3)).toBeNull()
  })

  it.each([
    ['APRS', 'aprs_radio_id'],
    ['AIS', 'ais_radio_id'],
  ])('reserves the radio decoding %s, and no other', (kind, settingKey) => {
    useSettingsStore().setSetting('sdr', settingKey, 3)
    const { radioReservation } = useRadioReservation()

    expect(radioReservation(3)).toBe(kind)
    expect(radioReservation(4)).toBeNull()
  })

  it('reserves the radio mirroring the ADS-B source device', () => {
    saveAdsbSource('serial:97710286')
    expect(useRadioReservation().radioReservation(3)).toBe('ADS-B')
  })

  it('does not reserve a radio mirroring a different device on the same host', () => {
    // The device id is what identifies the dongle; two on one Pi must not be
    // confused for each other.
    saveAdsbSource('usb:1-1.2')
    expect(useRadioReservation().radioReservation(3)).toBeNull()
  })

  it('never reserves a hand-entered radio for ADS-B, as it mirrors no device', () => {
    useSdrStore().radios = [
      { ...mirroredRadio, sdr_manager_host_id: null, sdr_manager_device_id: null },
    ]
    saveAdsbSource('serial:97710286')
    expect(useRadioReservation().radioReservation(3)).toBeNull()
  })

  it('holds no ADS-B reservation for a radio id the list has never heard of', () => {
    useSdrStore().radios = []
    saveAdsbSource('serial:97710286')
    expect(useRadioReservation().radioReservation(3)).toBeNull()
  })
})

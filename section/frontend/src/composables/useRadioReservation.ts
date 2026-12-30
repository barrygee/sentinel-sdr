import {
  radioReservation as sharedRadioReservation,
  useRadioReservations,
  type RadioReservationKind,
} from '@sentinel/shell-api/shell/radioReservations'
import { useSdrStore } from '../stores/sdr'

/**
 * Which other section has reserved a radio, for the SDR panel's padlocks.
 *
 * A radio that is a section's receiver works for that section full-time: Air's
 * ADS-B receiver stays on 1090 MHz, and Comms's APRS and Sea's AIS decoders
 * each hold theirs. Retuning one from this panel would silently break that
 * section, so it is locked here until it is deselected in Settings.
 *
 * Reads the saved settings the pickers in Settings use, so both lock the same
 * radios, and follows them as they are applied.
 */
export function useRadioReservation() {
  const reservations = useRadioReservations()

  /**
   * The section's job for a radio, or null when it is free to use. Returned by
   * name so callers can say why a radio is locked. Reactive.
   */
  function radioReservation(radioId: number): RadioReservationKind | null {
    const radio = useSdrStore().radios.find((candidate) => candidate.id === radioId)
    return sharedRadioReservation(
      {
        id: radioId,
        sdrManagerHostId: radio?.sdr_manager_host_id ?? null,
        sdrManagerDeviceId: radio?.sdr_manager_device_id ?? null,
      },
      reservations.value,
    )
  }

  return { radioReservation }
}

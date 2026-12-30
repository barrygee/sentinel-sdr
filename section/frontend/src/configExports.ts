import type { ConfigExport } from '@sentinel/shell-api/shell/configExports'

/** One of the section's data files, read from the endpoint its Settings card edits. */
function dataFileExport(filename: string, url: string): ConfigExport {
  return {
    filename,
    async read() {
      const response = await fetch(url)
      if (!response.ok) throw new Error(`${url} → ${response.status}`)
      return response.json()
    },
  }
}

/**
 * What App Settings › Export All Configuration writes for this section: the
 * saved frequencies (with their groups and search ranges) and the band plan,
 * which are kept outside the settings.
 */
export const SDR_CONFIG_EXPORTS: readonly ConfigExport[] = [
  dataFileExport('sdr_frequencies.json', '/api/sdr/data/frequencies'),
  dataFileExport('sdr_bandplan.json', '/api/sdr/data/bandplan'),
]

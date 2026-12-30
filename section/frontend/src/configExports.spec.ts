import { afterEach, describe, expect, it, vi } from 'vitest'
import { SDR_CONFIG_EXPORTS } from './configExports'

const DATA_FILES: Array<[filename: string, url: string]> = [
  ['sdr_frequencies.json', '/api/sdr/data/frequencies'],
  ['sdr_bandplan.json', '/api/sdr/data/bandplan'],
]

/** The export that writes `filename`. */
function exportNamed(filename: string) {
  const configExport = SDR_CONFIG_EXPORTS.find((entry) => entry.filename === filename)
  if (!configExport) throw new Error(`no export writes ${filename}`)
  return configExport
}

describe('SDR_CONFIG_EXPORTS', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('lists the frequencies, then the band plan', () => {
    expect(SDR_CONFIG_EXPORTS.map((entry) => entry.filename)).toEqual(
      DATA_FILES.map(([filename]) => filename),
    )
  })

  it.each(DATA_FILES)('reads %s from %s', async (filename, url) => {
    const contents = { from: url }
    const fetchStub = vi.fn().mockResolvedValue(Response.json(contents))
    vi.stubGlobal('fetch', fetchStub)

    await expect(exportNamed(filename).read()).resolves.toEqual(contents)
    expect(fetchStub).toHaveBeenCalledExactlyOnceWith(url)
  })

  // Export All shows this message as the reason the file was skipped, so an
  // error page must never be written out as if it were the user's data.
  it.each(DATA_FILES)(
    'rejects %s, naming the failure, on an error reply',
    async (filename, url) => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue(Response.json({ detail: 'broken' }, { status: 500 })),
      )

      await expect(exportNamed(filename).read()).rejects.toThrow(`${url} → 500`)
    },
  )

  it('rejects when the backend can’t be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    await expect(exportNamed('sdr_frequencies.json').read()).rejects.toThrow('Failed to fetch')
  })
})

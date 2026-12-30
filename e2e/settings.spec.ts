import { test, expect, type Page } from '@playwright/test'
import {
  clearPersistedState,
  installSdrAppMocks,
  openSettingsGroups,
  waitForShellHydration,
} from './support/sdrApp'

/** SDR's own part of Settings. The panel itself is tested in the platform's repo. */

/** Opens Settings at the page its nav calls `label`, with every group open. */
async function openSettingsPage(page: Page, label: string): Promise<void> {
  await page.goto('/sdr/')
  await waitForShellHydration(page)
  // By case: the SDR panel has a SETTINGS button of its own.
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page
    .locator('#settings-sidebar .settings-nav-item')
    .filter({
      has: page.locator('.settings-nav-item-label', { hasText: new RegExp(`^${label}$`) }),
    })
    .click()
  await openSettingsGroups(page)
}

test.describe('SDR settings', () => {
  test.beforeEach(async ({ page }) => {
    await clearPersistedState(page)
    await installSdrAppMocks(page)
  })

  test('SDR has the devices, the receiver options and both data files', async ({ page }) => {
    await openSettingsPage(page, 'SDR')

    const settings = page.locator('#settings-body')
    await expect(settings.getByRole('button', { name: /add a remote sdr device/i })).toBeVisible()
    await expect(
      settings.getByText('Record Raw IQ with Recordings', { exact: false }),
    ).toBeVisible()
    await expect(settings.getByText('Frequencies & Groups (JSON)', { exact: true })).toBeVisible()
    await expect(settings.getByText('Band Plan (JSON)', { exact: true })).toBeVisible()
  })

  test('EXPORT ALL also saves the frequencies and the band plan', async ({ page }) => {
    // Without a folder picker, the app downloads the files one by one.
    await page.addInitScript(() => Reflect.deleteProperty(window, 'showDirectoryPicker'))
    for (const file of ['frequencies', 'bandplan'])
      await page.route(`/api/sdr/data/${file}`, (route) => route.fulfill({ json: { file } }))
    const savedFiles: string[] = []
    page.on('download', (download) => savedFiles.push(download.suggestedFilename()))

    await openSettingsPage(page, 'App')
    await page.getByRole('button', { name: 'EXPORT ALL', exact: true }).click()

    await expect
      .poll(() => savedFiles)
      .toEqual(expect.arrayContaining(['sdr_frequencies.json', 'sdr_bandplan.json']))
  })
})

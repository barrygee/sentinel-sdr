import { test, expect } from '@playwright/test'
import { clearPersistedState, installSdrAppMocks, waitForShellHydration } from './support/sdrApp'

/** What differs because SDR is the app's only section. */
test.describe('SDR as an app of its own', () => {
  test.beforeEach(async ({ page }) => {
    await clearPersistedState(page)
    await installSdrAppMocks(page)
  })

  test('opens on SDR under its own name, with no section links', async ({ page }) => {
    await page.goto('/')
    await waitForShellHydration(page)

    await expect(page).toHaveURL(/\/sdr\/$/)
    await expect(page).toHaveTitle('SENTINEL SDR')
    await expect(page.getByRole('heading', { name: 'SDR — radio spectrum' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: /domains/i })).toHaveCount(0)
  })
})

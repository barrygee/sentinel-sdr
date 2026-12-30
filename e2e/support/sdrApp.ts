import type { Page } from '@playwright/test'
import {
  DEPLOYED_SECTIONS,
  installDefaultMocks,
} from '../../sentinel/frontend/vue/e2e/support/mockApi'

export { openSettingsGroups } from '../../sentinel/frontend/vue/e2e/support/settingsGroups'
export { waitForShellHydration } from '../../sentinel/frontend/vue/e2e/support/hydrationGate'
export { clearPersistedState } from '../../sentinel/frontend/vue/e2e/support/seedStore'

/** Answers `path` with `body` as JSON. */
async function fulfillJson(page: Page, path: string, body: unknown): Promise<void> {
  await page.route(path, (route) => {
    void route.fulfill({ contentType: 'application/json', body: JSON.stringify(body) })
  })
}

/** Answers the settings the app reads when it starts: SDR on, plus the given `app` settings. */
async function serveBootSettings(page: Page, appSettings: Record<string, unknown>): Promise<void> {
  await fulfillJson(page, '/api/settings', { sdr: { enabled: true }, app: appSettings })
}

/**
 * The backend of the SDR app, as its browser specs see it: the platform's
 * stubs, with SDR as the only section beside the radio hub and the two SDR
 * Managers. No radio is configured and nothing is saved; a spec changes that
 * with `page.route()`, `installFakeSdr()` or `playDemoRadio()` after this.
 */
export async function installSdrAppMocks(page: Page): Promise<void> {
  await installDefaultMocks(page)

  // As the real backend lists this app: its section, then the radio services.
  await fulfillJson(page, '/api/app/sections', {
    sections: [
      { id: 'sdr', kind: 'section', remoteEntry: '/remotes/sdr/remoteEntry.js' },
      ...DEPLOYED_SECTIONS,
    ],
  })
  await serveBootSettings(page, {})
  await fulfillJson(page, '/api/settings/sdr', {})

  for (const list of ['frequencies', 'groups', 'search-ranges', 'recordings'])
    await fulfillJson(page, `/api/sdr/${list}`, [])
  for (const command of ['connect', 'disconnect'])
    await fulfillJson(page, `/api/sdr/${command}`, { ok: true })
}

/**
 * Turns the alert sound off (it is on by default). Call after
 * `installSdrAppMocks` in a spec that counts AudioContexts: the alert blip has
 * its own, so a notification during the test would add a second.
 */
export async function muteAlertSound(page: Page): Promise<void> {
  await serveBootSettings(page, { notificationSound: false })
}

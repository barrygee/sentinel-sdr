import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { clearPersistedState, installSdrAppMocks, waitForShellHydration } from './support/sdrApp'
import { openRadioSection, playDemoRadio } from './support/demoSdr'

/**
 * Live accessibility audit: the real axe-core engine in a real browser, over
 * the pages this app shows. Only a browser computes layout, so colour contrast
 * and target size (WCAG 2.5.8) are checked here and not in the unit tests.
 */

const AUDITED_PAGES = [
  { name: 'SDR view', path: '/sdr/', ready: 'main#main #sdr-page' },
  { name: 'Settings › App', path: '/settings/app', ready: '#settings-section-heading' },
  { name: 'Settings › SDR', path: '/settings/sdr', ready: '#settings-section-heading' },
] as const

/** WCAG 2.0 / 2.1 / 2.2 Level A + AA — the bar the project targets. */
const WCAG_AA_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

/**
 * Run axe over the current page, scoped to the project's WCAG AA bar.
 *
 * Any MapLibre map (Offline Maps in Settings) is excluded: a WebGL canvas is
 * opaque to assistive tech, so axe can say nothing useful about its content.
 */
async function auditPage(page: Page) {
  return new AxeBuilder({ page }).withTags(WCAG_AA_TAGS).exclude('.maplibregl-map').analyze()
}

test.describe('Live accessibility audit (axe-core, WCAG 2.2 AA)', () => {
  for (const { name, path, ready } of AUDITED_PAGES) {
    test(`${name} has no WCAG 2.2 AA violations`, async ({ page }) => {
      // A full-page axe run is slow, and several can share the same cores.
      test.slow()
      await clearPersistedState(page)
      await installSdrAppMocks(page)
      await page.goto(path)
      await waitForShellHydration(page)
      await expect(page.locator(ready)).toBeAttached()

      const results = await auditPage(page)

      // The rule ids in the message make a failure readable without the HTML report.
      expect(
        results.violations,
        `axe violations on ${path}: ${results.violations.map((violation) => violation.id).join(', ')}`,
      ).toEqual([])
    })
  }

  // The SDR view above is audited empty. These open its panels with
  // the demo radio playing and saved data in them, where the small greys live:
  // frequency rows, slider readouts, recording labels, the footer readout.
  for (const { name, open } of [
    { name: 'radio panel, playing', open: async () => {} },
    { name: 'Favourites', open: (page: Page) => openRadioSection(page, 'FAVOURITES') },
    {
      name: 'Frequency Manager tab',
      open: (page: Page) =>
        page.locator('#sdr-sidebar-rail [data-tab="frequency-manager"]').click(),
    },
    {
      name: 'Recordings tab',
      open: (page: Page) => page.locator('#sdr-sidebar-rail [data-tab="recordings"]').click(),
    },
  ]) {
    test(`SDR ${name} has no WCAG 2.2 AA violations`, async ({ page }) => {
      test.slow()
      await clearPersistedState(page)
      await installSdrAppMocks(page)
      await playDemoRadio(page)
      await open(page)
      // Let the spectrum draw and the saved-frequency markers settle.
      await page.waitForTimeout(1500)

      const results = await auditPage(page)

      expect(
        results.violations,
        `axe violations on SDR ${name}: ${results.violations.map((violation) => violation.id).join(', ')}`,
      ).toEqual([])
    })
  }
})

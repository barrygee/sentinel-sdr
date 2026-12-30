import { test, expect } from '@playwright/test'
import { clearPersistedState, installSdrAppMocks, muteAlertSound } from './support/sdrApp'
import { installFakeSdr, type FakeSdrRecorder } from './support/fakeSdr'
import { snapshotAudioContexts, startSdrPlayback, trackAudioContexts } from './support/sdrPlayback'

/**
 * SDR audio playback and tuning must survive leaving the SDR page. Settings is
 * a page of its own, so opening it unmounts the SDR view; the radio engine
 * lives in the always-mounted radio pane instead, with module-level singletons
 * (one AudioContext, one IQ WebSocket, one control WebSocket) that no route
 * change may tear down. The suite tests the same across its other sections.
 *
 * Chromium needs `--autoplay-policy=no-user-gesture-required` because the
 * click that fires `tune()` is a bona fide user gesture but the resulting
 * `AudioContext.resume()` runs inside an async chain a step removed from the
 * click handler, which some CI Chromium builds still gate.
 */
test.use({ launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] } })

test.describe('SDR playback survives leaving the SDR page', () => {
  let recorder: FakeSdrRecorder

  test.beforeEach(async ({ page }) => {
    await clearPersistedState(page)
    await trackAudioContexts(page)
    await installSdrAppMocks(page)
    await muteAlertSound(page)
    recorder = await installFakeSdr(page, { centerHz: 145_800_000 })
  })

  test('one AudioContext, one IQ socket, and the tuned frequency survive visiting Settings and back', async ({
    page,
  }) => {
    await startSdrPlayback(page, '145.800')

    // Give the fake backend a few ticks to stream IQ frames before asserting
    // steady state.
    await expect.poll(() => recorder.iqFramesSent, { timeout: 5_000 }).toBeGreaterThanOrEqual(3)

    expect(recorder.controlOpens).toBe(1)
    expect(recorder.iqOpens).toBe(1)

    const initialSnapshot = await snapshotAudioContexts(page)
    expect(initialSnapshot.count).toBe(1)
    expect(initialSnapshot.state).toBe('running')

    // The invariant that actually matters here is "no re-tune and no
    // stop/release" — not "zero commands of any kind". Returning to /sdr/
    // remounts SdrWaterfall (route-gated, unlike the persistent radio
    // engine), which legitimately re-publishes its desired FFT bin count on
    // mount (see `publishDesiredBins`/`requestFftSize`) and so re-sends one
    // `fft_size` command; that's display preference, not a hardware retune,
    // and must stay allowed.
    const countByCmd = (cmd: string) => recorder.controlCommands.filter((c) => c.cmd === cmd).length
    expect(countByCmd('tune')).toBe(1)

    const visits = [
      {
        name: 'Settings › App',
        path: /\/settings\/app$/,
        go: () => page.locator('#settings-btn').click(),
      },
      {
        name: 'Settings › SDR',
        path: /\/settings\/sdr$/,
        go: () =>
          page
            .locator(
              '#settings-sidebar .settings-nav-item:has(.settings-nav-item-label:text-is("SDR"))',
            )
            .click(),
      },
      { name: 'the SDR page', path: /\/sdr\/$/, go: () => page.keyboard.press('Escape') },
    ]
    for (const { name, path, go } of visits) {
      await go()
      await expect(page).toHaveURL(path)

      // No new sockets, no new AudioContext, no new commands.
      expect(recorder.controlOpens, `controlOpens after visiting ${name}`).toBe(1)
      expect(recorder.controlCloses, `controlCloses after visiting ${name}`).toBe(0)
      expect(recorder.iqOpens, `iqOpens after visiting ${name}`).toBe(1)
      expect(recorder.iqCloses, `iqCloses after visiting ${name}`).toBe(0)
      // No re-tune and no release/stop — the radio itself was never touched
      // by the navigation, regardless of any display-preference command the
      // route-gated waterfall may have re-sent on remount.
      expect(countByCmd('tune'), `no re-tune after visiting ${name}`).toBe(1)
      expect(countByCmd('release'), `no release after visiting ${name}`).toBe(0)

      const snapshot = await snapshotAudioContexts(page)
      expect(snapshot.count, `AudioContext count after visiting ${name}`).toBe(1)
      expect(snapshot.state, `AudioContext state after visiting ${name}`).toBe('running')

      // IQ frames keep flowing (the socket wasn't silently starved).
      const framesBefore = recorder.iqFramesSent
      await expect
        .poll(() => recorder.iqFramesSent, { timeout: 5_000 })
        .toBeGreaterThan(framesBefore)

      // The footer's tuned-frequency readout shows on the pages the panel is
      // not on. On the SDR page's own RADIO tab it would repeat the panel's.
      if (name !== 'the SDR page')
        await expect(page.locator('#footer-sdr')).toContainText('145.800 MHz')
    }

    // currentTime must have advanced across the whole loop — a stalled/closed
    // context would read back the same value (or throw on .currentTime, which
    // this evaluate would surface as undefined).
    const finalSnapshot = await snapshotAudioContexts(page)
    expect(finalSnapshot.count).toBe(1)
    expect(finalSnapshot.state).toBe('running')
    expect(finalSnapshot.currentTime ?? 0).toBeGreaterThan(initialSnapshot.currentTime ?? 0)

    // Back on the SDR radio tab, the panel's own tuned-frequency input still
    // reflects the value we tuned at the very start.
    await page.locator('#sdr-sidebar-rail [data-tab="radio"]').click()
    await expect(page.locator('#msb-pane-radio')).toBeVisible()
    await expect(page.getByRole('textbox', { name: /tuned frequency in MHz/i })).toHaveValue(
      /145\.800/,
    )
    await expect(page.getByRole('button', { name: /stop audio/i })).toBeEnabled()
  })
})

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, flushPromises, enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import { axe } from 'jest-axe'
import SdrGroupsTab from './SdrGroupsTab.vue'
import { useSdrStore } from './stores/sdr'
import type { SdrFrequencyGroup } from './stores/sdr'

enableAutoUnmount(afterEach)

// ── Fetch double ──────────────────────────────────────────────────────────────
const fetchCalls: Array<{ url: string; opts?: RequestInit }> = []
let fetchOverride: ((url: string, opts?: RequestInit) => Promise<Response> | null) | null = null

function okResponse(): Promise<Response> {
  return Promise.resolve({ ok: true, json: () => Promise.resolve({}) } as unknown as Response)
}

beforeEach(() => {
  setActivePinia(createPinia())
  fetchCalls.length = 0
  fetchOverride = null
  vi.stubGlobal('fetch', ((url: string, opts?: RequestInit) => {
    fetchCalls.push({ url, opts })
    return fetchOverride?.(url, opts) ?? okResponse()
  }) as unknown as typeof fetch)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

// ── Helpers ───────────────────────────────────────────────────────────────────
function makeGroup(overrides: Partial<SdrFrequencyGroup> = {}): SdrFrequencyGroup {
  return {
    id: 1,
    name: 'Airband',
    slug: 'airband',
    color: '#c8ff00',
    sort_order: 0,
    ...overrides,
  }
}

function mountTab(groups: SdrFrequencyGroup[] = [makeGroup()]): VueWrapper {
  const store = useSdrStore()
  store.groups = groups
  return mount(SdrGroupsTab, { attachTo: document.body })
}

/** The name field of whichever form is open. */
function nameInput(wrapper: VueWrapper) {
  return wrapper.get('input[aria-label="Group name"]')
}

function typedName(wrapper: VueWrapper): string {
  return (nameInput(wrapper).element as HTMLInputElement).value
}

function hasOpenForm(wrapper: VueWrapper): boolean {
  return wrapper.find('input[aria-label="Group name"]').exists()
}

function addButton(wrapper: VueWrapper) {
  return wrapper.findAll('button').find((button) => button.text() === 'Add Group')!
}

async function press(wrapper: VueWrapper, label: string) {
  await wrapper
    .findAll('button')
    .find((button) => button.text() === label)!
    .trigger('click')
  await flushPromises()
}

/** Presses the row button of the group at `rowIndex` with this accessible name. */
async function pressRowAction(wrapper: VueWrapper, accessibleName: string, rowIndex = 0) {
  await wrapper.findAll(`button[aria-label="${accessibleName}"]`)[rowIndex]!.trigger('click')
  await flushPromises()
}

async function removeGroup(wrapper: VueWrapper, rowIndex = 0) {
  await pressRowAction(wrapper, 'Remove group', rowIndex)
  await pressRowAction(wrapper, 'Confirm remove group')
}

function sentRequests(method: string) {
  return fetchCalls
    .filter((call) => call.opts?.method === method)
    .map(({ url, opts }) => ({ url, body: opts?.body && JSON.parse(String(opts.body)) }))
}

const rejectRequest = () => Promise.resolve({ ok: false } as Response)
const loseConnection = () => Promise.reject(new Error('offline'))

// =============================================================================
describe('SdrGroupsTab — rendering', () => {
  it('renders one row per group, sorted case-insensitively by name', () => {
    const wrapper = mountTab([
      makeGroup({ id: 1, name: 'marine', slug: 'marine' }),
      makeGroup({ id: 2, name: 'Airband', slug: 'airband' }),
      makeGroup({ id: 3, name: 'PMR', slug: 'pmr' }),
    ])
    const names = wrapper.findAll('.sdr-freq-row-label').map((label) => label.text())
    expect(names).toEqual(['Airband', 'marine', 'PMR'])
    expect(wrapper.text()).not.toContain('No groups defined.')
  })

  it('has the Add Group button above the rows, and no form open', () => {
    const wrapper = mountTab()
    const list = wrapper.get('#sdr-group-list').element
    expect(
      addButton(wrapper).element.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(hasOpenForm(wrapper)).toBe(false)
  })

  it('says so when there are no groups', () => {
    expect(mountTab([]).text()).toContain('No groups defined.')
  })
})

// =============================================================================
describe('SdrGroupsTab — add', () => {
  async function openAddForm(groups?: SdrFrequencyGroup[]) {
    const wrapper = mountTab(groups)
    await press(wrapper, 'Add Group')
    return wrapper
  }

  it('opens an empty form in place of the button', async () => {
    const wrapper = await openAddForm()
    expect(wrapper.text()).toContain('ADD GROUP')
    expect(typedName(wrapper)).toBe('')
    expect(addButton(wrapper).isVisible()).toBe(false)
  })

  it('POSTs the trimmed name, next sort_order and default colour, then closes', async () => {
    const wrapper = await openAddForm([
      makeGroup(),
      makeGroup({ id: 2, name: 'Marine', slug: 'marine' }),
    ])
    await nameInput(wrapper).setValue('  PMR  ')
    await press(wrapper, 'SAVE')
    expect(sentRequests('POST')).toEqual([
      { url: '/api/sdr/groups', body: { name: 'PMR', color: '#c8ff00', sort_order: 2 } },
    ])
    expect(wrapper.emitted('changed')).toHaveLength(1)
    expect(hasOpenForm(wrapper)).toBe(false)
    expect(document.activeElement).toBe(addButton(wrapper).element)
  })

  it('asks for a name when it is blank, sending nothing', async () => {
    const wrapper = await openAddForm()
    await nameInput(wrapper).setValue('   ')
    await press(wrapper, 'SAVE')
    expect(wrapper.text()).toContain('Name is required')
    expect(fetchCalls).toHaveLength(0)
    expect(wrapper.emitted('changed')).toBeUndefined()
  })

  it.each([
    ['refused', rejectRequest],
    ['lost', loseConnection],
  ])('keeps the form and the typed name when the request is %s', async (_outcome, answer) => {
    fetchOverride = answer
    const wrapper = await openAddForm()
    await nameInput(wrapper).setValue('PMR')
    await press(wrapper, 'SAVE')
    expect(typedName(wrapper)).toBe('PMR')
    expect(wrapper.text()).toContain('Save failed')
    expect(wrapper.emitted('changed')).toBeUndefined()
  })

  it('forgets the name and the error when cancelled', async () => {
    const wrapper = await openAddForm()
    await press(wrapper, 'SAVE')
    await nameInput(wrapper).setValue('PMR')
    await press(wrapper, 'CANCEL')
    expect(hasOpenForm(wrapper)).toBe(false)
    expect(document.activeElement).toBe(addButton(wrapper).element)
    await press(wrapper, 'Add Group')
    expect(typedName(wrapper)).toBe('')
    expect(wrapper.text()).not.toContain('Name is required')
  })
})

// =============================================================================
describe('SdrGroupsTab — rename', () => {
  it('opens under its row with the name in it and the cursor there', async () => {
    const wrapper = mountTab([makeGroup({ name: 'Airband' })])
    await pressRowAction(wrapper, 'Edit group')
    expect(typedName(wrapper)).toBe('Airband')
    expect(document.activeElement).toBe(nameInput(wrapper).element)
    expect(wrapper.get('#sdr-group-list').element.contains(nameInput(wrapper).element)).toBe(true)
  })

  it('PUTs the trimmed name, keeping the colour and sort_order, then closes', async () => {
    const wrapper = mountTab([
      makeGroup({ id: 7, name: 'Airband', color: '#123456', sort_order: 3 }),
    ])
    await pressRowAction(wrapper, 'Edit group')
    await nameInput(wrapper).setValue('  Air Traffic  ')
    await press(wrapper, 'SAVE')
    expect(sentRequests('PUT')).toEqual([
      {
        url: '/api/sdr/groups/7',
        body: { name: 'Air Traffic', color: '#123456', sort_order: 3 },
      },
    ])
    expect(hasOpenForm(wrapper)).toBe(false)
    expect(wrapper.emitted('changed')).toHaveLength(1)
  })

  it.each([
    ['refused', rejectRequest],
    ['lost', loseConnection],
  ])('stays open when the request is %s', async (_outcome, answer) => {
    fetchOverride = answer
    const wrapper = mountTab()
    await pressRowAction(wrapper, 'Edit group')
    await nameInput(wrapper).setValue('Renamed')
    await press(wrapper, 'SAVE')
    expect(typedName(wrapper)).toBe('Renamed')
    expect(wrapper.text()).toContain('Save failed')
    expect(wrapper.emitted('changed')).toBeUndefined()
  })

  it('closes when its pencil is pressed again', async () => {
    const wrapper = mountTab()
    await pressRowAction(wrapper, 'Edit group')
    await pressRowAction(wrapper, 'Edit group')
    expect(hasOpenForm(wrapper)).toBe(false)
  })

  it('takes the place of any other open form, and gives way to Add Group', async () => {
    const wrapper = mountTab([makeGroup(), makeGroup({ id: 2, name: 'Marine', slug: 'marine' })])
    await press(wrapper, 'Add Group')
    await pressRowAction(wrapper, 'Edit group')
    expect(typedName(wrapper)).toBe('Airband')
    await pressRowAction(wrapper, 'Edit group', 1)
    expect(wrapper.findAll('input')).toHaveLength(1)
    expect(typedName(wrapper)).toBe('Marine')
    expect(document.activeElement).toBe(nameInput(wrapper).element)
    await press(wrapper, 'Add Group')
    expect(wrapper.findAll('input')).toHaveLength(1)
    expect(typedName(wrapper)).toBe('')
  })
})

// =============================================================================
describe('SdrGroupsTab — delete', () => {
  it('DELETEs the group once confirmed, then moves focus to Add Group', async () => {
    const wrapper = mountTab([makeGroup({ id: 9 })])
    await pressRowAction(wrapper, 'Remove group')
    expect(fetchCalls).toHaveLength(0)
    await pressRowAction(wrapper, 'Confirm remove group')
    expect(sentRequests('DELETE').map(({ url }) => url)).toEqual(['/api/sdr/groups/9'])
    expect(wrapper.emitted('changed')).toHaveLength(1)
    expect(document.activeElement).toBe(addButton(wrapper).element)
  })

  it.each([
    ['refused', rejectRequest],
    ['lost', loseConnection],
  ])('changes nothing when the request is %s', async (_outcome, answer) => {
    fetchOverride = answer
    const wrapper = mountTab()
    await removeGroup(wrapper)
    expect(sentRequests('DELETE')).toHaveLength(1)
    expect(wrapper.emitted('changed')).toBeUndefined()
  })

  it('closes the form of the group deleted, but not of another', async () => {
    const wrapper = mountTab([makeGroup(), makeGroup({ id: 2, name: 'Marine', slug: 'marine' })])
    await pressRowAction(wrapper, 'Edit group')
    await removeGroup(wrapper, 1)
    expect(typedName(wrapper)).toBe('Airband')
    await removeGroup(wrapper, 0)
    expect(hasOpenForm(wrapper)).toBe(false)
  })
})

// =============================================================================
describe('SdrGroupsTab — accessibility', () => {
  it.each([
    ['adding', (wrapper: VueWrapper) => press(wrapper, 'Add Group')],
    ['renaming', (wrapper: VueWrapper) => pressRowAction(wrapper, 'Edit group')],
  ])('has no axe violations while %s a group', async (_activity, openForm) => {
    const wrapper = mountTab([makeGroup(), makeGroup({ id: 2, name: 'Marine', slug: 'marine' })])
    await openForm(wrapper)
    expect(
      await axe(wrapper.html(), {
        rules: { region: { enabled: false } },
      }),
    ).toHaveNoViolations()
  })
})

import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount, type VueWrapper } from '@vue/test-utils'
import { axe } from 'jest-axe'
import SdrRowActions from './SdrRowActions.vue'

enableAutoUnmount(afterEach)

function mountActions(): VueWrapper {
  return mount(SdrRowActions, { props: { itemKind: 'group' }, attachTo: document.body })
}

function button(wrapper: VueWrapper, accessibleName: string) {
  return wrapper.get(`button[aria-label="${accessibleName}"]`)
}

function buttonNames(wrapper: VueWrapper) {
  return wrapper.findAll('button').map((action) => action.attributes('aria-label'))
}

describe('SdrRowActions', () => {
  it('offers edit and remove, named after what the row is', () => {
    expect(buttonNames(mountActions())).toEqual(['Edit group', 'Remove group'])
  })

  it('reports the pencil', async () => {
    const wrapper = mountActions()
    await button(wrapper, 'Edit group').trigger('click')
    expect(wrapper.emitted('edit')).toHaveLength(1)
    expect(wrapper.emitted('remove')).toBeUndefined()
  })

  it('removes only once confirmed, moving focus to the confirm button', async () => {
    const wrapper = mountActions()
    await button(wrapper, 'Remove group').trigger('click')
    expect(wrapper.emitted('remove')).toBeUndefined()
    expect(buttonNames(wrapper)).toEqual([
      'Edit group',
      'Confirm remove group',
      'Cancel remove group',
    ])
    const confirm = button(wrapper, 'Confirm remove group')
    expect(document.activeElement).toBe(confirm.element)

    await confirm.trigger('click')
    expect(wrapper.emitted('remove')).toHaveLength(1)
    // Still there if the removal fails, it must not be left armed.
    expect(buttonNames(wrapper)).toEqual(['Edit group', 'Remove group'])
  })

  it('cancels without removing, and gives focus back', async () => {
    const wrapper = mountActions()
    await button(wrapper, 'Remove group').trigger('click')
    await button(wrapper, 'Cancel remove group').trigger('click')
    expect(wrapper.emitted('remove')).toBeUndefined()
    expect(document.activeElement).toBe(button(wrapper, 'Remove group').element)
  })

  it('has no accessibility violations, armed or not', async () => {
    const wrapper = mountActions()
    const options = { rules: { region: { enabled: false } } }
    expect(await axe(wrapper.html(), options)).toHaveNoViolations()
    await button(wrapper, 'Remove group').trigger('click')
    expect(await axe(wrapper.html(), options)).toHaveNoViolations()
  })
})

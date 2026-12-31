import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { axe } from 'jest-axe'
import SdrGroupForm from './SdrGroupForm.vue'

enableAutoUnmount(afterEach)

function mountForm(error = '') {
  const wrapper = mount(SdrGroupForm, {
    props: { modelValue: 'Airband', error },
    attachTo: document.body,
  })
  const nameInput = wrapper.get('input[aria-label="Group name"]')
  const press = (label: string) =>
    wrapper
      .findAll('button')
      .find((button) => button.text() === label)!
      .trigger('click')
  return { wrapper, nameInput, press }
}

describe('SdrGroupForm', () => {
  it('opens on the name, with the cursor in it', () => {
    const { nameInput } = mountForm()
    expect((nameInput.element as HTMLInputElement).value).toBe('Airband')
    expect(nameInput.attributes('maxlength')).toBe('40')
    expect(document.activeElement).toBe(nameInput.element)
  })

  it('hands back what is typed', async () => {
    const { wrapper, nameInput } = mountForm()
    await nameInput.setValue('Marine')
    expect(wrapper.emitted('update:modelValue')).toEqual([['Marine']])
  })

  it('saves with SAVE or Enter', async () => {
    const { wrapper, nameInput, press } = mountForm()
    await press('SAVE')
    expect(wrapper.emitted('save')).toHaveLength(1)
    await nameInput.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('save')).toHaveLength(2)
    expect(wrapper.emitted('cancel')).toBeUndefined()
  })

  it('cancels with CANCEL or Escape', async () => {
    const { wrapper, nameInput, press } = mountForm()
    await press('CANCEL')
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    await nameInput.trigger('keydown', { key: 'Escape' })
    expect(wrapper.emitted('cancel')).toHaveLength(2)
    expect(wrapper.emitted('save')).toBeUndefined()
  })

  it('shows an error and ties it to the name', () => {
    const { wrapper, nameInput } = mountForm('Name is required')
    expect(nameInput.attributes('aria-invalid')).toBe('true')
    const describedBy = nameInput.attributes('aria-describedby')!
    expect(wrapper.get(`[id="${describedBy}"]`).text()).toBe('Name is required')
  })

  it('has no accessibility violations', async () => {
    const { wrapper } = mountForm('Name is required')
    expect(
      await axe(wrapper.html(), { rules: { region: { enabled: false } } }),
    ).toHaveNoViolations()
  })
})

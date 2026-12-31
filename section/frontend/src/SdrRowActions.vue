<template>
  <div ref="actionsRef" class="sdr-freq-row-actions">
    <BaseIconAction
      class="sdr-freq-row-edit"
      :accessible-name="`Edit ${itemKind}`"
      tooltip="Edit"
      tooltip-side="bottom"
      @click.stop="emit('edit')"
    >
      <svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M12.146.146a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1 0 .708l-10 10a.5.5 0 0 1-.168.11l-5 2a.5.5 0 0 1-.65-.65l2-5a.5.5 0 0 1 .11-.168l10-10zM11.207 2.5 13.5 4.793 14.793 3.5 12.5 1.207 11.207 2.5zm1.586 3L10.5 3.207 4 9.707V10h.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.5h.293l6.5-6.5z"
          fill="currentColor"
        />
      </svg>
    </BaseIconAction>
    <template v-if="isRemoveArmed">
      <BaseIconAction
        class="sdr-freq-row-del sdr-freq-row-del--confirm"
        :accessible-name="`Confirm remove ${itemKind}`"
        tooltip="Confirm remove"
        tooltip-side="bottom"
        @click.stop="confirmRemove"
      >
        <svg
          width="13"
          height="13"
          viewBox="0 0 14 14"
          fill="none"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M2.5 7.5l3 3 6-7" />
        </svg>
      </BaseIconAction>
      <BaseIconAction
        class="sdr-freq-row-del sdr-freq-row-del--cancel"
        :accessible-name="`Cancel remove ${itemKind}`"
        tooltip="Cancel"
        tooltip-side="bottom"
        @click.stop="setRemoveArmed(false)"
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 14 14"
          fill="none"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M3.5 3.5l7 7M10.5 3.5l-7 7" />
        </svg>
      </BaseIconAction>
    </template>
    <BaseIconAction
      v-else
      class="sdr-freq-row-del"
      :accessible-name="`Remove ${itemKind}`"
      tooltip="Remove"
      tooltip-side="bottom"
      @click.stop="setRemoveArmed(true)"
    >
      &#x2715;
    </BaseIconAction>
  </div>
</template>

<script setup lang="ts">
/**
 * SdrRowActions — the edit and remove buttons at the end of a GROUPS or SEARCH
 * RANGES row, looking and working as the FREQUENCY MANAGER's do: ✕ arms the
 * row, then ✓ removes it and ✕ cancels, so a removal is never one stray click.
 */
import { nextTick, ref } from 'vue'
import BaseIconAction from '@sentinel/ui/base/BaseIconAction.vue'

defineProps<{
  /** What the row is, for the buttons' accessible names, e.g. `group`. */
  itemKind: string
}>()

const emit = defineEmits<{
  /** The pencil: the host opens the row's editor, or closes it if it is open. */
  (event: 'edit'): void
  /** ✓ pressed on an armed row: the host deletes the item. */
  (event: 'remove'): void
}>()

const isRemoveArmed = ref(false)
const actionsRef = ref<HTMLElement | null>(null)

/** Swaps ✕ for ✓ / ✕ or back, keeping keyboard focus on the button that takes its place. */
async function setRemoveArmed(isArmed: boolean): Promise<void> {
  isRemoveArmed.value = isArmed
  await nextTick()
  const replacement = isArmed ? '.sdr-freq-row-del--confirm' : '.sdr-freq-row-del'
  actionsRef.value?.querySelector<HTMLElement>(replacement)?.focus()
}

function confirmRemove(): void {
  isRemoveArmed.value = false
  emit('remove')
}
</script>

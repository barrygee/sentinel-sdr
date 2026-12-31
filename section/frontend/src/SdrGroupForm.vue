<template>
  <BaseTextField
    ref="nameFieldRef"
    v-model="groupName"
    label="NAME"
    :error="error"
    aria-label="Group name"
    placeholder="Group name…"
    maxlength="40"
    @keydown.enter="emit('save')"
    @keydown.escape="emit('cancel')"
  />
  <div class="sdr-editfreq-actions">
    <div class="sdr-editfreq-actions-right">
      <BaseButton variant="ghost" class="sdr-panel-btn" @click="emit('cancel')">CANCEL</BaseButton>
      <BaseButton variant="ghost" class="sdr-panel-btn sdr-editfreq-save-btn" @click="emit('save')">
        SAVE
      </BaseButton>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * SdrGroupForm — the name field and CANCEL / SAVE buttons of a frequency group,
 * shared by the GROUPS tab's Add panel and its inline row editor. It opens with
 * the cursor in the name, the only field. Validation and saving stay in the tab.
 *
 * It has several root elements on purpose, so they stay direct children of the
 * host's `.sdr-editfreq-body`, whose column gap spaces them.
 */
import { onMounted, ref } from 'vue'
import BaseButton from '@sentinel/ui/base/BaseButton.vue'
import BaseTextField from '@sentinel/ui/base/BaseTextField.vue'

defineProps<{
  /** The validation or save error to show under the name; empty for none. */
  error: string
}>()

const emit = defineEmits<{
  /** SAVE or Enter pressed: the host validates and saves the bound name. */
  (event: 'save'): void
  /** CANCEL or Escape pressed: the host closes the form. */
  (event: 'cancel'): void
}>()

const groupName = defineModel<string>({ required: true })

const nameFieldRef = ref<{ focus: () => void } | null>(null)
onMounted(() => nameFieldRef.value?.focus())
</script>

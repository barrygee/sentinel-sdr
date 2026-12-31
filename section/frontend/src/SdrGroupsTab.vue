<template>
  <div class="sdr-managed-list-body">
    <div v-show="!isAdding" class="sdr-frequency-manager-add-freq-row">
      <button ref="addButtonRef" class="sdr-add-freq-btn" @click="openAddGroup">Add Group</button>
    </div>

    <div v-if="isAdding" class="sdr-editfreq-body sdr-addfreq-body expanded">
      <div class="sdr-addfreq-title-row">
        <span class="sdr-scanner-section-label">ADD GROUP</span>
      </div>
      <SdrGroupForm
        v-model="groupName"
        :error="groupError"
        @save="saveGroup"
        @cancel="closeEditor"
      />
    </div>

    <div id="sdr-group-list" class="sdr-managed-list">
      <div
        v-for="group in sortedGroups"
        :key="group.id"
        class="sdr-freq-row-item"
        :class="{ 'sdr-freq-editing': editingGroupId === group.id }"
      >
        <div class="sdr-freq-row-top">
          <div class="sdr-freq-row-body">
            <div class="sdr-freq-row-main">
              <span class="sdr-freq-row-label">{{ group.name }}</span>
            </div>
          </div>
          <SdrRowActions
            item-kind="group"
            @edit="toggleEditGroup(group)"
            @remove="deleteGroup(group.id)"
          />
        </div>

        <!-- Inline edit form (accordion body) -->
        <div v-if="editingGroupId === group.id" class="sdr-editfreq-body expanded" @click.stop>
          <SdrGroupForm
            v-model="groupName"
            :error="groupError"
            @save="saveGroup"
            @cancel="closeEditor"
          />
        </div>
      </div>
    </div>

    <div v-if="sortedGroups.length === 0" class="sdr-panel-empty sdr-managed-list-empty">
      No groups defined.
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * SdrGroupsTab — the GROUPS tab of the SDR side panel: lists the frequency
 * groups and provides add / inline-rename / delete (CRUD against
 * /api/sdr/groups). Reads the group list from the SDR store (the single
 * owner) and emits `changed` after every successful mutation so the parent
 * panel can run its full data reload (frequencies, scan queue, recordings).
 *
 * It is laid out as the FREQUENCY MANAGER tab is: the Add button or form on
 * top, then the rows, each with its editor under it. The list's layout is in
 * SdrManagedList.css; the row and form chrome is shared, in SdrPanel.css.
 */
import './SdrManagedList.css'
import { ref, computed, nextTick } from 'vue'
import SdrGroupForm from './SdrGroupForm.vue'
import SdrRowActions from './SdrRowActions.vue'
import { useSdrStore } from './stores/sdr'
import type { SdrFrequencyGroup } from './stores/sdr'

const DEFAULT_GROUP_COLOUR = '#c8ff00'

const emit = defineEmits<{
  /** Fired after a successful add/rename/delete so the parent reloads data. */
  (event: 'changed'): void
}>()

const sdrStore = useSdrStore()

const groups = computed<SdrFrequencyGroup[]>(() => sdrStore.groups)

const sortedGroups = computed<SdrFrequencyGroup[]>(() =>
  groups.value
    .slice()
    .sort((first, second) =>
      first.name.localeCompare(second.name, undefined, { sensitivity: 'base' }),
    ),
)

const isAdding = ref(false)
const editingGroupId = ref<number | null>(null)
const groupName = ref('')
const groupError = ref('')
const addButtonRef = ref<HTMLButtonElement | null>(null)

function openAddGroup() {
  resetEditor()
  isAdding.value = true
}

function toggleEditGroup(group: SdrFrequencyGroup) {
  const isOpen = editingGroupId.value === group.id
  resetEditor()
  if (isOpen) return
  editingGroupId.value = group.id
  groupName.value = group.name
}

function resetEditor() {
  isAdding.value = false
  editingGroupId.value = null
  groupName.value = ''
  groupError.value = ''
}

/** Closes the open form and, as the button just used goes with it, puts the keyboard on Add Group. */
async function closeEditor() {
  resetEditor()
  await nextTick()
  addButtonRef.value?.focus()
}

async function saveGroup() {
  const name = groupName.value.trim()
  if (!name) {
    groupError.value = 'Name is required'
    return
  }
  const groupId = editingGroupId.value
  const existing = groups.value.find((group) => group.id === groupId)
  const isSaved = await sendGroupRequest(
    groupId === null ? '/api/sdr/groups' : `/api/sdr/groups/${groupId}`,
    {
      method: groupId === null ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        color: existing?.color ?? DEFAULT_GROUP_COLOUR,
        sort_order: existing?.sort_order ?? groups.value.length,
      }),
    },
  )
  if (!isSaved) {
    groupError.value = 'Save failed'
    return
  }
  await closeEditor()
  emit('changed')
}

async function deleteGroup(groupId: number) {
  if (!(await sendGroupRequest(`/api/sdr/groups/${groupId}`, { method: 'DELETE' }))) return
  if (editingGroupId.value === groupId) resetEditor()
  // The row's buttons go with it.
  addButtonRef.value?.focus()
  emit('changed')
}

/** Whether the backend accepted the change. */
async function sendGroupRequest(url: string, request: RequestInit): Promise<boolean> {
  try {
    return (await fetch(url, request)).ok
  } catch {
    return false
  }
}
</script>

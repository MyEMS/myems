<template>
  <!-- Three-column drag-and-drop binding panel, a port of the
       x-hjc-draggable / x-hjc-drop-target directive semantics
       (app/directives/jc-drag-drop/jc-drag-drop.js) used by the legacy cost
       center binding tabs:
       - left: cost center radio list (shared currentCostCenter via v-model)
       - middle top: bound rows, a drop target => pair (only source rows)
       - middle bottom: trashcan image, a drop target => unbind (bound rows)
       - right: slim-scroll source list (rows carry the legacy "source" class)
       Both drop targets get the hjc-target highlight while a drag is active
       and hjc-over while the pointer hovers them, matching the directive. -->
  <div class="row">
    <div class="col-lg-3">
      <div class="panel panel-info">
        <div class="panel-heading">
          {{ t('SETTING.SELECT_COSTCENTER') }}
        </div>
        <div class="panel-body">
          <div
            v-for="costCenter in costCenters"
            :key="costCenter.id"
            class="radio radio-info"
          >
            <input
              :id="inputPrefix + costCenter.id"
              type="radio"
              :name="radioName"
              :checked="currentCostCenter && currentCostCenter.id === costCenter.id"
              @change="$emit('update:currentCostCenter', costCenter)"
            >
            <label :for="inputPrefix + costCenter.id">
              {{ costCenter.name }}
            </label>
          </div>
        </div>
      </div>
    </div>
    <div class="col-lg-4">
      <div class="panel panel-primary">
        <div class="panel-heading">
          {{ boundTitle }}
        </div>
        <div
          class="panel-body maxheight"
          :class="{ 'hjc-target': dragging, 'hjc-over': overZone === 'bound' }"
          :title="t('SETTING.DRAG_TO_UNBIND')"
          @dragover.prevent="onDragOver($event)"
          @dragenter.prevent="overZone = 'bound'"
          @dragleave="onDragLeave('bound')"
          @drop.prevent="onDropBound"
        >
          <div
            v-for="item in bound"
            :key="item.id"
            class="btn btn-primary btn-rounded btn-block"
            :draggable="canWrite"
            @dragstart="onDragStart(item.id, false, $event)"
            @dragend="onDragEnd"
          >
            {{ item.name }}
          </div>
        </div>
      </div>
      <div class="panel panel-danger">
        <div class="panel-heading">
          {{ t('SETTING.TRASH') }}
        </div>
        <div class="panel-body trash">
          <img
            class="trashcan"
            :src="trashcanSrc"
            alt="trashcan"
            draggable="false"
            :class="{ 'hjc-target': dragging, 'hjc-over': overZone === 'trash' }"
            @dragover.prevent="onDragOver($event)"
            @dragenter.prevent="overZone = 'trash'"
            @dragleave="onDragLeave('trash')"
            @drop.prevent="onDropTrash"
          >
        </div>
      </div>
    </div>
    <div class="col-lg-4">
      <div class="panel panel-info">
        <div class="panel-heading">
          {{ sourceTitle }}
        </div>
        <div
          class="panel-body"
          :title="t('SETTING.DRAG_TO_BIND')"
          style="max-height: 765px; overflow-y: auto;"
        >
          <div
            v-for="item in source"
            :key="item.id"
            class="source btn btn-info btn-rounded btn-block"
            :draggable="canWrite"
            @dragstart="onDragStart(item.id, true, $event)"
            @dragend="onDragEnd"
          >
            {{ item.name }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import trashcanSrc from '@/assets/img/trashcan.png';
import { useUserStore } from '@/stores/user';

defineProps({
  // radio list + shared selection
  costCenters: { type: Array, default: () => [] },
  currentCostCenter: { type: Object, default: null },
  radioName: { type: String, required: true },
  inputPrefix: { type: String, required: true },
  // panel headings (already translated by the parent)
  boundTitle: { type: String, default: '' },
  sourceTitle: { type: String, default: '' },
  // id/name rows
  bound: { type: Array, default: () => [] },
  source: { type: Array, default: () => [] }
});

const emit = defineEmits(['update:currentCostCenter', 'pair', 'unbind']);

const { t } = useI18n();
const userStore = useUserStore();
const canWrite = computed(() => !userStore.isReadOnly);

const dragId = ref(null);
const dragFromSource = ref(false);
const dragging = ref(false);
const overZone = ref('');

function onDragStart(id, fromSource, event) {
  if (!canWrite.value) {
    event.preventDefault();
    return;
  }
  dragId.value = id;
  dragFromSource.value = fromSource;
  dragging.value = true;
  if (event.dataTransfer) {
    event.dataTransfer.setData('text', String(id));
    event.dataTransfer.effectAllowed = 'move';
  }
}

function onDragEnd() {
  dragId.value = null;
  dragFromSource.value = false;
  dragging.value = false;
  overZone.value = '';
}

function onDragOver(event) {
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'move';
  }
}

function onDragLeave(zone) {
  if (overZone.value === zone) {
    overZone.value = '';
  }
}

function onDropBound() {
  overZone.value = '';
  const id = dragId.value;
  const fromSource = dragFromSource.value;
  onDragEnd();
  if (!canWrite.value) {
    return;
  }
  if (id != null && fromSource) {
    emit('pair', id);
  }
}

function onDropTrash() {
  overZone.value = '';
  const id = dragId.value;
  const fromSource = dragFromSource.value;
  onDragEnd();
  // legacy deletePair: rows carrying the "source" class are ignored
  if (!canWrite.value) {
    return;
  }
  if (id != null && !fromSource) {
    emit('unbind', id);
  }
}
</script>

<template>
  <!-- Three-column drag-and-drop binding panel for the Space page tabs.
       Structurally identical to MeterBindPanel except the left col-lg-3
       hosts a SpaceTree (replacing the legacy jstree) instead of a plain
       <select> dropdown.
       - left: SpaceTree (space selection)
       - middle top: bound rows (drop target for bind, source for unbind)
       - middle bottom: trashcan image (drop target for unbind)
       - right: source list with an optional "source-extra" slot above
         (meter type select, data source select, etc.)
       Drag/drop is handled by the shared useDragDrop composable. -->
  <div class="row">
    <div class="col-lg-3">
      <div class="panel panel-info">
        <div class="panel-heading">
          {{ t('SETTING.SELECT_SPACE') }}
        </div>
        <div
          class="panel-body"
          style="overflow: auto; max-height: 700px;"
        >
          <SpaceTree
            :spaces="spaces"
            :selected-id="selectedSpaceId"
            @select="$emit('space-select', $event)"
          />
        </div>
      </div>
    </div>
    <div class="col-lg-4">
      <div class="panel panel-primary">
        <div class="panel-heading">
          {{ boundTitle }}
        </div>
        <div
          class="panel-body"
          :class="[boundBodyClass, { 'hjc-target': dragging, 'hjc-over': overZone === 'bound' }]"
          :title="t('SETTING.DRAG_TO_UNBIND')"
          @dragover.prevent="onDragOver($event)"
          @dragenter.prevent="onDragEnter('bound')"
          @dragleave="onDragLeave('bound')"
          @drop.prevent="onDropBound"
        >
          <div
            v-for="item in bound"
            :key="item.id"
            class="btn btn-rounded btn-block"
            :class="item.buttonClass || 'btn-primary'"
            :title="item.title || ''"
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
            @dragenter.prevent="onDragEnter('trash')"
            @dragleave="onDragLeave('trash')"
            @drop.prevent="onDropTrash"
          >
        </div>
      </div>
    </div>
    <div class="col-lg-4">
      <div
        class="panel"
        :class="'panel-' + sourcePanelClass"
      >
        <div class="panel-heading">
          {{ sourceTitle }}
        </div>
        <div
          class="panel-body"
          :title="t('SETTING.DRAG_TO_BIND')"
          :style="{ maxHeight: sourceHeight, overflowY: 'auto' }"
        >
          <slot name="source-extra" />
          <div
            v-for="item in source"
            :key="item.id"
            class="source btn btn-rounded btn-block"
            :class="item.buttonClass || ('btn-' + sourceButtonClass)"
            :title="item.title || ''"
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
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import trashcanSrc from '@/assets/img/trashcan.png';
import SpaceTree from '@/components/SpaceTree.vue';
import { useDragDrop } from '@/composables/useDragDrop';
import { useUserStore } from '@/stores/user';

const props = defineProps({
  // flat spaces array (GET /spaces)
  spaces: { type: Array, default: () => [] },
  selectedSpaceId: { type: Number, default: null },
  // false when no space is selected: drag/drop is blocked
  enabled: { type: Boolean, default: false },
  // panel headings (already translated by the parent)
  boundTitle: { type: String, default: '' },
  sourceTitle: { type: String, default: '' },
  // styling overrides (same semantics as MeterBindPanel)
  boundBodyClass: { type: String, default: 'maxheight' },
  sourcePanelClass: { type: String, default: 'primary' },
  sourceButtonClass: { type: String, default: 'info' },
  sourceHeight: { type: String, default: '765px' },
  // rows: [{id, name, title?, buttonClass?}]
  bound: { type: Array, default: () => [] },
  source: { type: Array, default: () => [] }
});

const emit = defineEmits(['space-select', 'pair', 'unbind', 'blocked']);

const { t } = useI18n();
const userStore = useUserStore();
const canWrite = computed(() => !userStore.isReadOnly);

const enabledRef = computed(() => props.enabled && canWrite.value);

const {
  dragging,
  overZone,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDragEnter,
  onDragLeave,
  onDropBound,
  onDropTrash
} = useDragDrop({ enabled: enabledRef, emit });
</script>

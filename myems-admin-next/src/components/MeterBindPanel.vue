<template>
  <!-- Three-column drag-and-drop binding panel for the resource family tabs,
       a port of the x-hjc-draggable / x-hjc-drop-target directive semantics
       (app/directives/jc-drag-drop/jc-drag-drop.js):
       - left: entity select (legacy ui-select over the meters / sensors /
         equipments list)
       - middle top: bound rows, a drop target => bind (only source rows)
       - middle bottom: trashcan image, a drop target => unbind (bound rows)
       - right: source list (rows carry the legacy "source" class) with an
         optional "source-extra" slot above the list (data source filter and
         the POINT_LIST heading in the bind point tab, the meter type select
         in the equipment bind meter tab)
       Rows stay draggable even when no entity is selected (the legacy
       directive always sets draggable="true"); a blocked drag/drop emits
       "blocked" so the parent can show the warning toast. Both drop targets
       get the hjc-target highlight while a drag is active and hjc-over while
       the pointer hovers them.
       The panel was introduced by the meter module (M9) and is reused by the
       sensor and equipment pages (M10): entityTitle / selectLabel override
       the two left-panel labels and bound/source rows may carry a
       buttonClass that wins over the default btn-primary / btn-<source>.
       Drag/drop logic extracted to useDragDrop (M12 refactor). -->
  <div class="row">
    <div class="col-lg-3">
      <div class="panel panel-info">
        <div class="panel-heading">
          {{ entityTitle || t('SETTING.METER') }}
        </div>
        <div
          class="panel-body"
          :style="leftHeight ? { maxHeight: leftHeight, overflowY: 'auto' } : null"
        >
          <form
            role="form"
            @submit.prevent
          >
            <div class="form-group no-margin">
              <label>{{ selectLabel || t('SETTING.SELECT_METER') }}</label>
              <!-- Legacy ui-select semantics: the placeholder is only the
                   toggle-box hint shown while nothing is selected and never
                   appears as a choice row in the dropdown list, so the option
                   is marked hidden. Ids are compared as strings so the select
                   reliably reflects the current selection in the closed box. -->
              <select
                class="form-control"
                :value="selectedMeter ? String(selectedMeter.id) : ''"
                @change="onMeterChange"
              >
                <option
                  value=""
                  disabled
                  hidden
                >
                  {{ t('COMMON.PLACEHOLDER') }}
                </option>
                <option
                  v-for="meter in meterOptions"
                  :key="meter.id"
                  :value="String(meter.id)"
                >
                  {{ meter.name }}
                </option>
              </select>
            </div>
          </form>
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
import { useDragDrop } from '@/composables/useDragDrop';
import { useUserStore } from '@/stores/user';

const props = defineProps({
  // entity select (legacy ui-select bound to currentMeter / currentSensor /
  // currentEquipment .selected)
  meterOptions: { type: Array, default: () => [] },
  selectedMeter: { type: Object, default: null },
  // left panel heading and select label (legacy per-page literals); empty
  // falls back to the meter wording kept from M9
  entityTitle: { type: String, default: '' },
  selectLabel: { type: String, default: '' },
  // legacy slim-scroll box-height on the left panel body (sensor / equipment
  // bind command tabs use 600px, the other tabs keep no limit)
  leftHeight: { type: String, default: '' },
  // false when no entity is selected: drag/drop is blocked with a warning
  enabled: { type: Boolean, default: false },
  // panel headings (already translated by the parent)
  boundTitle: { type: String, default: '' },
  sourceTitle: { type: String, default: '' },
  // legacy styling switches between the bind point and bind command tabs
  boundBodyClass: { type: String, default: '' },
  sourcePanelClass: { type: String, default: 'info' },
  sourceButtonClass: { type: String, default: 'info' },
  sourceHeight: { type: String, default: '765px' },
  // id/name rows; bound rows may carry a title tooltip and a buttonClass
  // (equipment bind meter colors rows by metertype); source rows too
  bound: { type: Array, default: () => [] },
  source: { type: Array, default: () => [] }
});

const emit = defineEmits(['meter-change', 'pair', 'unbind', 'blocked']);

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

function onMeterChange(event) {
  const value = event.target.value;
  const meter = value === '' ? null : props.meterOptions.find((item) => String(item.id) === value) || null;
  emit('meter-change', meter);
}

// No auto-select: matching the legacy ui-select, the entity stays unselected
// on load and only the placeholder hint shows in the toggle box. Drag/drop is
// blocked (enabled=false) until the user explicitly picks an entity, at which
// point the parent shows the "please select first" warning toast.
</script>

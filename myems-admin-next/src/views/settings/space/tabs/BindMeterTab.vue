<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.BIND_METER_DESCRIPTION')"
      :more-text="t('SETTING.BIND_METER_DESCRIPTION_MORE')"
    />
    <SpaceBindPanel
      :spaces="spaces"
      :selected-space-id="selectedSpaceId"
      :enabled="isSpaceSelected"
      :bound-title="boundTitle"
      :source-title="t('SETTING.METER')"
      bound-body-class="maxheight"
      source-panel-class="primary"
      source-button-class="primary"
      source-height="765px"
      :bound="bound"
      :source="sourceItems"
      @space-select="onSpaceSelect"
      @pair="onPair"
      @unbind="onUnbind"
      @blocked="onBlocked"
    >
      <template #source-extra>
        <form
          role="form"
          @submit.prevent
        >
          <div class="form-group no-margin">
            <label>{{ t('SETTING.METER_TYPE') }}</label>
            <select
              v-model="currentMeterType"
              class="form-control m-b"
              name="metertype"
            >
              <option value="meters">
                {{ t('SETTING.METER') }}
              </option>
              <option value="virtualmeters">
                {{ t('SETTING.VIRTUAL_METER') }}
              </option>
              <option value="offlinemeters">
                {{ t('SETTING.OFFLINE_METER') }}
              </option>
            </select>
          </div>
        </form>
      </template>
    </SpaceBindPanel>

    <AppConfirm
      v-if="pendingConfirm"
      :title="t('SETTING.CONFIRM_BIND_METER')"
      :text="pendingConfirm.message"
      :confirm-text="t('SETTING.YES')"
      :cancel-text="t('SETTING.NO')"
      @confirm="onConfirmBind"
      @cancel="pendingConfirm = null"
    />
  </div>
</template>

<script setup>
import { notifyLoadError } from '@/utils/listLoad';
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';
import SpaceBindPanel from '@/components/SpaceBindPanel.vue';
import AppConfirm from '@/components/AppConfirm.vue';
import { useToaster } from '@/composables/useToaster';
import { listSpaces, listSpaceMeters, bindSpaceMeter, unbindSpaceMeter, listMeterSpaces } from '@/api/space';
import { listMeters, listVirtualMeters, listOfflineMeters } from '@/api/meter';

// Bind meter tab for the Space page, a port of spacemeter.controller.js.
// Three metertypes (meters / virtualmeters / offlinemeters) are loaded
// concurrently; the source list shows only the current type minus already
// bound items. Pairing checks whether the meter is bound to other spaces
// (GET /meters/{id}/spaces?type=...) and shows a confirm dialog when it is.
// Unbind uses composite row ids "metertype_meterId" because the three tables
// have independent id sequences.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const spaces = ref([]);
const selectedSpaceId = ref(null);
const meters = ref([]);
const virtualmeters = ref([]);
const offlinemeters = ref([]);
const spacemeters = ref([]);
const currentMeterType = ref('meters');
const pendingConfirm = ref(null); // { meterId, metertype, message }

const isSpaceSelected = computed(() => selectedSpaceId.value != null);

const boundTitle = computed(() => {
  const space = spaces.value.find((s) => s.id === selectedSpaceId.value);
  return (space ? space.name : '') + t('SETTING.N_S_METER');
});

function colorMeterType(type) {
  if (type === 'meters') return 'btn-primary';
  if (type === 'virtualmeters') return 'btn-info';
  return 'btn-success';
}

function meterLabel(meter) {
  const category = meter.energy_category ? meter.energy_category.name : '';
  return '(' + category + ')' + meter.name;
}

const bound = computed(() =>
  spacemeters.value.map((item) => ({
    id: (item.metertype || 'meters') + '_' + item.id,
    name: meterLabel(item),
    title: (item.metertype || 'meters') + '|' + item.name,
    buttonClass: colorMeterType(item.metertype)
  }))
);

const sourceItems = computed(() => {
  let allMeters = [];
  if (currentMeterType.value === 'meters') {
    allMeters = meters.value;
  } else if (currentMeterType.value === 'virtualmeters') {
    allMeters = virtualmeters.value;
  } else {
    allMeters = offlinemeters.value;
  }
  const boundSet = new Set(
    spacemeters.value.map(
      (item) => (item.metertype || 'meters') + '_' + String(item.id)
    )
  );
  return allMeters
    .filter((meter) => !boundSet.has(currentMeterType.value + '_' + String(meter.id)))
    .map((meter) => ({
      id: meter.id,
      name: meterLabel(meter),
      buttonClass: colorMeterType(currentMeterType.value)
    }));
});

function loadSpaces() {
  listSpaces()
    .then((res) => {
      spaces.value = res.status === 200 ? res.data : [];
      if (
        selectedSpaceId.value != null &&
        !spaces.value.some((space) => String(space.id) === String(selectedSpaceId.value))
      ) {
        selectedSpaceId.value = null;
        spacemeters.value = [];
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadMeters() {
  listMeters()
    .then((res) => { meters.value = res.status === 200 ? res.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadVirtualMeters() {
  listVirtualMeters()
    .then((res) => { virtualmeters.value = res.status === 200 ? res.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadOfflineMeters() {
  listOfflineMeters()
    .then((res) => { offlinemeters.value = res.status === 200 ? res.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

// Load bound meters from all 3 types concurrently (legacy getMetersBySpaceID)
let spaceMeterRequestSeq = 0;

function loadSpaceMeters(spaceId) {
  const requestSeq = ++spaceMeterRequestSeq;
  const metertypes = ['meters', 'virtualmeters', 'offlinemeters'];
  Promise.all(
    metertypes.map((metertype) =>
      listSpaceMeters(spaceId, metertype)
        .then((res) =>
          (res.status === 200 ? res.data : []).map((row) => ({ ...row, metertype }))
        )
        .catch((err) => {
          notifyLoadError(err);
          throw err;
        })
    )
  ).then((groups) => {
    if (requestSeq !== spaceMeterRequestSeq || String(selectedSpaceId.value) !== String(spaceId)) {
      return;
    }
    spacemeters.value = groups.reduce((all, group) => all.concat(group), []);
  }).catch(() => {
    // Keep the previous bound rows when any meter type fails to load.
  });
}

function onSpaceSelect(spaceId) {
  selectedSpaceId.value = spaceId;
  if (spaceId != null) {
    loadSpaceMeters(spaceId);
  } else {
    spacemeters.value = [];
  }
}

function onPair(meterId) {
  if (!isSpaceSelected.value) return;
  // Check if meter is bound to other spaces
  listMeterSpaces(meterId, currentMeterType.value)
    .then((res) => {
      const otherSpaces = res.status === 200
        ? res.data.filter((s) => s.id !== selectedSpaceId.value)
        : [];
      if (otherSpaces.length > 0) {
        pendingConfirm.value = {
          meterId,
          metertype: currentMeterType.value,
          message: buildConfirmMessage(otherSpaces.map((s) => s.name))
        };
      } else {
        performBinding(meterId, currentMeterType.value);
      }
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t((err && err.title) || 'API.ERROR'),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}

function buildConfirmMessage(otherSpaceNames) {
  const spaceText = t('COMMON.SPACE');
  return t('SETTING.CONFIRM_BIND_METER_MESSAGE', ['{0}', '{1}', '{2}', '{3}'])
    .replace(/\\"/g, '"')
    .replace('{0}', spaceText)
    .replace('{1}', otherSpaceNames.join(', '))
    .replace('{2}', spaceText)
    .replace('{3}', spaceText);
}

function onConfirmBind() {
  const pending = pendingConfirm.value;
  pendingConfirm.value = null;
  if (pending && isSpaceSelected.value) {
    performBinding(pending.meterId, pending.metertype);
  }
}

function performBinding(meterId, metertype) {
  bindSpaceMeter(selectedSpaceId.value, metertype, meterId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_METER_SUCCESS'),
        showCloseButton: true
      });
      loadSpaceMeters(selectedSpaceId.value);
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t((err && err.title) || 'API.ERROR'),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}

function onUnbind(boundId) {
  if (!isSpaceSelected.value) return;
  const text = String(boundId);
  const separator = text.indexOf('_');
  const metertype = text.slice(0, separator);
  const meterId = Number(text.slice(separator + 1));
  unbindSpaceMeter(selectedSpaceId.value, metertype, meterId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_METER_SUCCESS'),
        showCloseButton: true
      });
      loadSpaceMeters(selectedSpaceId.value);
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t((err && err.title) || 'API.ERROR'),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}

function onBlocked() {
  toaster.pop({
    type: 'warning',
    body: t('SETTING.PLEASE_SELECT_SPACE_FIRST'),
    showCloseButton: true
  });
}

// active false -> true: reload bound list
watch(
  () => props.active,
  (active, prev) => {
    if (active && !prev && selectedSpaceId.value != null) {
      loadSpaceMeters(selectedSpaceId.value);
    }
  }
);

// version change: reload spaces
watch(
  () => props.version,
  () => {
    loadSpaces();
  }
);

onMounted(() => {
  loadSpaces();
  loadMeters();
  loadVirtualMeters();
  loadOfflineMeters();
});
</script>

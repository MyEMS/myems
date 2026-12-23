<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('STORE.BIND_METER_DESCRIPTION')"
      :more-text="t('STORE.BIND_METER_DESCRIPTION_MORE')"
    />
    <MeterBindPanel
      :meter-options="stores"
      :selected-meter="currentStore"
      :enabled="!!currentStore"
      :entity-title="t('COMMON.STORE')"
      :select-label="t('SETTING.SELECT_STORE')"
      :bound-title="(currentStore ? currentStore.name : '') + t('SETTING.N_S_METER')"
      :source-title="t('SETTING.METER')"
      bound-body-class="maxheight"
      source-panel-class="primary"
      source-button-class="primary"
      source-height="765px"
      :bound="bound"
      :source="source"
      @meter-change="onStoreChange"
      @pair="onPair"
      @unbind="onUnbind"
      @blocked="onBlocked"
    >
      <template #source-extra>
        <div class="form-group">
          <label>{{ t('SETTING.METER_TYPE') }}</label>
          <select
            v-model="currentMeterType"
            class="form-control m-b"
            @change="filterSource"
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
      </template>
    </MeterBindPanel>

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
import MeterBindPanel from '@/components/MeterBindPanel.vue';
import AppConfirm from '@/components/AppConfirm.vue';
import { useToaster } from '@/composables/useToaster';
import { listMeters, listVirtualMeters, listOfflineMeters } from '@/api/meter';
import { listStores } from '@/api/store';
import {
  listStoreMeters,
  bindStoreMeter,
  unbindStoreMeter,
  checkMeterStoreBinding
} from '@/api/store';

// Bind Meter tab for store, a port of StoreMeterController.
// Three meter types with filter; check binding (GET /meters/{id}/stores);
// AppConfirm when meter already bound to other stores.
// Unlike equipment, there is NO is_output dialog for store meters.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const stores = ref([]);
const currentStore = ref(null);
const currentMeterType = ref('meters');
const meters = ref([]);
const virtualmeters = ref([]);
const offlinemeters = ref([]);
const storemeters = ref([]);
const pendingConfirm = ref(null);

function colorMeterType(type) {
  if (type === 'meters') return 'btn-primary';
  if (type === 'virtualmeters') return 'btn-info';
  return 'btn-success';
}

const bound = computed(() =>
  storemeters.value.map((sm) => ({
    id: (sm.metertype || 'meters') + '_' + sm.id,
    name: (sm.energy_category ? '(' + sm.energy_category.name + ')' : '') + sm.name,
    title: sm.metertype || 'meters',
    buttonClass: colorMeterType(sm.metertype)
  }))
);

const boundIds = computed(() => new Set(bound.value.map((b) => b.id)));

const source = computed(() => {
  let items;
  if (currentMeterType.value === 'meters') items = meters.value;
  else if (currentMeterType.value === 'virtualmeters') items = virtualmeters.value;
  else items = offlinemeters.value;
  return items
    .filter((m) => !boundIds.value.has(currentMeterType.value + '_' + m.id))
    .map((m) => ({
      id: m.id,
      name: (m.energy_category ? '(' + m.energy_category.name + ')' : '') + m.name,
      buttonClass: colorMeterType(currentMeterType.value)
    }));
});

function filterSource() {
  // reactive via computed, no manual needed
}

function loadStores() {
  listStores()
    .then((r) => { stores.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadAllMeters() {
  listMeters().then((r) => { meters.value = r.status === 200 ? r.data : []; }).catch((err) => { notifyLoadError(err); });
  listVirtualMeters().then((r) => { virtualmeters.value = r.status === 200 ? r.data : []; }).catch((err) => { notifyLoadError(err); });
  listOfflineMeters().then((r) => { offlinemeters.value = r.status === 200 ? r.data : []; }).catch((err) => { notifyLoadError(err); });
}

let storeMeterRequestSeq = 0;

function loadStoreMeters(sid) {
  const requestSeq = ++storeMeterRequestSeq;
  const types = ['meters', 'virtualmeters', 'offlinemeters'];
  Promise.all(
    types.map((mt) =>
      listStoreMeters(sid, mt).then((r) => {
        if (r.status === 200) {
          return (r.data || []).map((item) => ({ ...item, metertype: mt }));
        }
        return [];
      }).catch((err) => {
        notifyLoadError(err);
        throw err;
      })
    )
  ).then((results) => {
    if (requestSeq !== storeMeterRequestSeq || !currentStore.value || currentStore.value.id !== sid) {
      return;
    }
    storemeters.value = [].concat(...results);
  }).catch(() => {
    // Keep the previous bound rows when any meter type fails to load.
  });
}

function onStoreChange(store) {
  currentStore.value = store;
  if (store && store.id) {
    loadStoreMeters(store.id);
  } else {
    storemeters.value = [];
  }
}

function onPair(meterId) {
  if (!currentStore.value) {
    onBlocked();
    return;
  }
  const metertype = currentMeterType.value;
  const storeId = currentStore.value.id;
  // Check if this meter is already bound to other stores
  checkMeterStoreBinding(meterId, metertype)
    .then((response) => {
      const otherStores = [];
      if (response.status === 200) {
        (response.data || []).forEach((st) => {
          if (st.id !== storeId) otherStores.push(st.name);
        });
      }
      if (otherStores.length > 0) {
        const storeText = t('COMMON.STORE');
        const message = t('SETTING.CONFIRM_BIND_METER_MESSAGE', ['{0}', '{1}', '{2}', '{3}'])
          .replace(/\\"/g, '"')
          .replace('{0}', storeText)
          .replace('{1}', otherStores.join(', '))
          .replace('{2}', storeText)
          .replace('{3}', storeText);
        pendingConfirm.value = { meterId, metertype, storeId, message };
      } else {
        performBinding(storeId, meterId, metertype);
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

function onConfirmBind() {
  const { meterId, metertype, storeId } = pendingConfirm.value;
  pendingConfirm.value = null;
  performBinding(storeId, meterId, metertype);
}

function performBinding(storeId, meterId, metertype) {
  bindStoreMeter(storeId, metertype, meterId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_METER_SUCCESS'),
        showCloseButton: true
      });
      loadStoreMeters(storeId);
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

function onUnbind(compositeId) {
  if (!currentStore.value) {
    onBlocked();
    return;
  }
  const sep = compositeId.indexOf('_');
  const metertype = compositeId.substring(0, sep);
  const meterId = Number(compositeId.substring(sep + 1));
  unbindStoreMeter(currentStore.value.id, metertype, meterId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_METER_SUCCESS'),
        showCloseButton: true
      });
      loadStoreMeters(currentStore.value.id);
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
    body: t('SETTING.PLEASE_SELECT_STORE_FIRST'),
    showCloseButton: true
  });
}

// Reload when tab becomes active
watch(() => props.active, (val) => {
  if (val && currentStore.value) {
    loadStoreMeters(currentStore.value.id);
  }
});

// Reload store list when version changes
watch(() => props.version, () => {
  loadStores();
});

onMounted(() => {
  loadStores();
  loadAllMeters();
});
</script>

<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.BIND_METER_DESCRIPTION')"
      :more-text="t('SETTING.BIND_METER_DESCRIPTION_MORE')"
    />
    <MeterBindPanel
      :meter-options="shopfloors"
      :selected-meter="currentShopfloor"
      :enabled="!!currentShopfloor"
      :entity-title="t('COMMON.SHOPFLOOR')"
      :select-label="t('SHOPFLOOR.SELECT_SHOPFLOOR')"
      :bound-title="(currentShopfloor ? currentShopfloor.name : '') + t('SETTING.N_S_METER')"
      :source-title="t('SETTING.METER')"
      bound-body-class="maxheight"
      source-panel-class="primary"
      source-button-class="primary"
      source-height="765px"
      :bound="bound"
      :source="source"
      @meter-change="onShopfloorChange"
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
import { listShopfloors } from '@/api/shopfloor';
import {
  listShopfloorMeters,
  bindShopfloorMeter,
  unbindShopfloorMeter,
  checkMeterShopfloorBinding
} from '@/api/shopfloor';

// Bind Meter tab for shopfloor, a port of ShopfloorMeterController.
// Three meter types with filter; check binding (GET /meters/{id}/shopfloors);
// AppConfirm when meter already bound to other shopfloors.
// Like store, there is NO is_output dialog for shopfloor meters.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const shopfloors = ref([]);
const currentShopfloor = ref(null);
const currentMeterType = ref('meters');
const meters = ref([]);
const virtualmeters = ref([]);
const offlinemeters = ref([]);
const shopfloormeters = ref([]);
const pendingConfirm = ref(null);

function colorMeterType(type) {
  if (type === 'meters') return 'btn-primary';
  if (type === 'virtualmeters') return 'btn-info';
  return 'btn-success';
}

const bound = computed(() =>
  shopfloormeters.value.map((sm) => ({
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

function loadShopfloors() {
  listShopfloors()
    .then((r) => { shopfloors.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadAllMeters() {
  listMeters().then((r) => { meters.value = r.status === 200 ? r.data : []; }).catch((err) => { notifyLoadError(err); });
  listVirtualMeters().then((r) => { virtualmeters.value = r.status === 200 ? r.data : []; }).catch((err) => { notifyLoadError(err); });
  listOfflineMeters().then((r) => { offlinemeters.value = r.status === 200 ? r.data : []; }).catch((err) => { notifyLoadError(err); });
}

let shopfloorMeterRequestSeq = 0;

function loadShopfloorMeters(sid) {
  const requestSeq = ++shopfloorMeterRequestSeq;
  const types = ['meters', 'virtualmeters', 'offlinemeters'];
  Promise.all(
    types.map((mt) =>
      listShopfloorMeters(sid, mt).then((r) => {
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
    if (requestSeq !== shopfloorMeterRequestSeq || !currentShopfloor.value || currentShopfloor.value.id !== sid) {
      return;
    }
    shopfloormeters.value = [].concat(...results);
  }).catch(() => {
    // Keep the previous bound rows when any meter type fails to load.
  });
}

function onShopfloorChange(shopfloor) {
  currentShopfloor.value = shopfloor;
  if (shopfloor && shopfloor.id) {
    loadShopfloorMeters(shopfloor.id);
  } else {
    shopfloormeters.value = [];
  }
}

function onPair(meterId) {
  if (!currentShopfloor.value) {
    onBlocked();
    return;
  }
  const metertype = currentMeterType.value;
  const shopfloorId = currentShopfloor.value.id;
  // Check if this meter is already bound to other shopfloors
  checkMeterShopfloorBinding(meterId, metertype)
    .then((response) => {
      const otherShopfloors = [];
      if (response.status === 200) {
        (response.data || []).forEach((sf) => {
          if (sf.id !== shopfloorId) otherShopfloors.push(sf.name);
        });
      }
      if (otherShopfloors.length > 0) {
        const shopfloorText = t('COMMON.SHOPFLOOR');
        const message = t('SETTING.CONFIRM_BIND_METER_MESSAGE', ['{0}', '{1}', '{2}', '{3}'])
          .replace(/\\"/g, '"')
          .replace('{0}', shopfloorText)
          .replace('{1}', otherShopfloors.join(', '))
          .replace('{2}', shopfloorText)
          .replace('{3}', shopfloorText);
        pendingConfirm.value = { meterId, metertype, shopfloorId, message };
      } else {
        performBinding(shopfloorId, meterId, metertype);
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
  const { meterId, metertype, shopfloorId } = pendingConfirm.value;
  pendingConfirm.value = null;
  performBinding(shopfloorId, meterId, metertype);
}

function performBinding(shopfloorId, meterId, metertype) {
  bindShopfloorMeter(shopfloorId, metertype, meterId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_METER_SUCCESS'),
        showCloseButton: true
      });
      loadShopfloorMeters(shopfloorId);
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
  if (!currentShopfloor.value) {
    onBlocked();
    return;
  }
  const sep = compositeId.indexOf('_');
  const metertype = compositeId.substring(0, sep);
  const meterId = Number(compositeId.substring(sep + 1));
  unbindShopfloorMeter(currentShopfloor.value.id, metertype, meterId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_METER_SUCCESS'),
        showCloseButton: true
      });
      loadShopfloorMeters(currentShopfloor.value.id);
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
    body: t('SETTING.PLEASE_SELECT_SHOPFLOOR_FIRST'),
    showCloseButton: true
  });
}

// Reload when tab becomes active
watch(() => props.active, (val) => {
  if (val && currentShopfloor.value) {
    loadShopfloorMeters(currentShopfloor.value.id);
  }
});

// Reload shopfloor list when version changes
watch(() => props.version, () => {
  loadShopfloors();
});

onMounted(() => {
  loadShopfloors();
  loadAllMeters();
});
</script>

<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('TENANT.BIND_METER_DESCRIPTION')"
      :more-text="t('TENANT.BIND_METER_DESCRIPTION_MORE')"
    />
    <MeterBindPanel
      :meter-options="tenants"
      :selected-meter="currentTenant"
      :enabled="!!currentTenant"
      :entity-title="t('COMMON.TENANT')"
      :select-label="t('SETTING.SELECT_TENANT')"
      :bound-title="(currentTenant ? currentTenant.name : '') + t('SETTING.N_S_METER')"
      :source-title="t('SETTING.METER')"
      bound-body-class="maxheight"
      source-panel-class="primary"
      source-button-class="primary"
      source-height="765px"
      :bound="bound"
      :source="source"
      @meter-change="onTenantChange"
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
import { listTenants } from '@/api/tenant';
import {
  listTenantMeters,
  bindTenantMeter,
  unbindTenantMeter,
  checkMeterTenantBinding
} from '@/api/tenant';

// Bind Meter tab for tenant, a port of TenantMeterController.
// Three meter types with filter; check binding (GET /meters/{id}/tenants);
// AppConfirm when meter already bound to other tenants.
// Unlike equipment, there is NO is_output dialog for tenant meters.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const tenants = ref([]);
const currentTenant = ref(null);
const currentMeterType = ref('meters');
const meters = ref([]);
const virtualmeters = ref([]);
const offlinemeters = ref([]);
const tenantmeters = ref([]);
const pendingConfirm = ref(null);

function colorMeterType(type) {
  if (type === 'meters') return 'btn-primary';
  if (type === 'virtualmeters') return 'btn-info';
  return 'btn-success';
}

const bound = computed(() =>
  tenantmeters.value.map((tm) => ({
    id: (tm.metertype || 'meters') + '_' + tm.id,
    name: (tm.energy_category ? '(' + tm.energy_category.name + ')' : '') + tm.name,
    title: tm.metertype || 'meters',
    buttonClass: colorMeterType(tm.metertype)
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

function loadTenants() {
  listTenants()
    .then((r) => { tenants.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadAllMeters() {
  listMeters().then((r) => { meters.value = r.status === 200 ? r.data : []; }).catch((err) => { notifyLoadError(err); });
  listVirtualMeters().then((r) => { virtualmeters.value = r.status === 200 ? r.data : []; }).catch((err) => { notifyLoadError(err); });
  listOfflineMeters().then((r) => { offlinemeters.value = r.status === 200 ? r.data : []; }).catch((err) => { notifyLoadError(err); });
}

let tenantMeterRequestSeq = 0;

function loadTenantMeters(tid) {
  const requestSeq = ++tenantMeterRequestSeq;
  const types = ['meters', 'virtualmeters', 'offlinemeters'];
  Promise.all(
    types.map((mt) =>
      listTenantMeters(tid, mt).then((r) => {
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
    if (requestSeq !== tenantMeterRequestSeq || !currentTenant.value || currentTenant.value.id !== tid) {
      return;
    }
    tenantmeters.value = [].concat(...results);
  }).catch(() => {
    // Keep the previous bound rows when any meter type fails to load.
  });
}

function onTenantChange(tenant) {
  currentTenant.value = tenant;
  if (tenant && tenant.id) {
    loadTenantMeters(tenant.id);
  } else {
    tenantmeters.value = [];
  }
}

function onPair(meterId) {
  if (!currentTenant.value) {
    onBlocked();
    return;
  }
  const metertype = currentMeterType.value;
  const tenantId = currentTenant.value.id;
  // Check if this meter is already bound to other tenants
  checkMeterTenantBinding(meterId, metertype)
    .then((response) => {
      const otherTenants = [];
      if (response.status === 200) {
        (response.data || []).forEach((tn) => {
          if (tn.id !== tenantId) otherTenants.push(tn.name);
        });
      }
      if (otherTenants.length > 0) {
        const tenantText = t('COMMON.TENANT');
        const message = t('SETTING.CONFIRM_BIND_METER_MESSAGE', ['{0}', '{1}', '{2}', '{3}'])
          .replace(/\\"/g, '"')
          .replace('{0}', tenantText)
          .replace('{1}', otherTenants.join(', '))
          .replace('{2}', tenantText)
          .replace('{3}', tenantText);
        pendingConfirm.value = { meterId, metertype, tenantId, message };
      } else {
        performBinding(tenantId, meterId, metertype);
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
  const { meterId, metertype, tenantId } = pendingConfirm.value;
  pendingConfirm.value = null;
  performBinding(tenantId, meterId, metertype);
}

function performBinding(tenantId, meterId, metertype) {
  bindTenantMeter(tenantId, metertype, meterId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_METER_SUCCESS'),
        showCloseButton: true
      });
      loadTenantMeters(tenantId);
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
  if (!currentTenant.value) {
    onBlocked();
    return;
  }
  const sep = compositeId.indexOf('_');
  const metertype = compositeId.substring(0, sep);
  const meterId = Number(compositeId.substring(sep + 1));
  unbindTenantMeter(currentTenant.value.id, metertype, meterId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_METER_SUCCESS'),
        showCloseButton: true
      });
      loadTenantMeters(currentTenant.value.id);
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
    body: t('SETTING.PLEASE_SELECT_TENANT_FIRST'),
    showCloseButton: true
  });
}

// Reload when tab becomes active
watch(() => props.active, (val) => {
  if (val && currentTenant.value) {
    loadTenantMeters(currentTenant.value.id);
  }
});

// Reload tenant list when version changes
watch(() => props.version, () => {
  loadTenants();
});

onMounted(() => {
  loadTenants();
  loadAllMeters();
});
</script>

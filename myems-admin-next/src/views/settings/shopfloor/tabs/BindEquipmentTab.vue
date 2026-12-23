<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SHOPFLOOR.BIND_EQUIPMENT_DESCRIPTION')"
      :more-text="t('SHOPFLOOR.BIND_EQUIPMENT_DESCRIPTION_MORE')"
    />
    <MeterBindPanel
      :meter-options="shopfloors"
      :selected-meter="currentShopfloor"
      :enabled="!!currentShopfloor"
      :entity-title="t('COMMON.SHOPFLOOR')"
      :select-label="t('SHOPFLOOR.SELECT_SHOPFLOOR')"
      :bound-title="(currentShopfloor ? currentShopfloor.name : '') + t('SHOPFLOOR.N_S_EQUIPMENT')"
      :source-title="t('SHOPFLOOR.EQUIPMENT_LIST')"
      bound-body-class="maxheight"
      source-panel-class="primary"
      source-button-class="info"
      source-height="765px"
      :bound="bound"
      :source="source"
      @meter-change="onShopfloorChange"
      @pair="onPair"
      @unbind="onUnbind"
      @blocked="onBlocked"
    />
  </div>
</template>

<script setup>
import { notifyLoadError } from '@/utils/listLoad';
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';
import MeterBindPanel from '@/components/MeterBindPanel.vue';
import { useToaster } from '@/composables/useToaster';
import { listEquipments } from '@/api/equipment';
import {
  listShopfloors,
  listShopfloorEquipments,
  bindShopfloorEquipment,
  unbindShopfloorEquipment
} from '@/api/shopfloor';

// Bind Equipment tab for shopfloor, a port of ShopfloorEquipmentController.
// Shopfloor-specific: an equipment list source (no meter-type filter, no
// reverse-check confirm) bound straight via POST /shopfloors/{id}/equipments.
// Rows show the plain equipment name (no energy_category prefix). Bound rows
// keep the default btn-primary; source rows are btn-info (legacy).

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const shopfloors = ref([]);
const currentShopfloor = ref(null);
const equipments = ref([]);
const shopfloorequipments = ref([]);

const bound = computed(() =>
  shopfloorequipments.value.map((se) => ({
    id: se.id,
    name: se.name,
    title: se.name
  }))
);

const boundIds = computed(() => new Set(bound.value.map((b) => b.id)));

const source = computed(() =>
  equipments.value
    .filter((eq) => !boundIds.value.has(eq.id))
    .map((eq) => ({ id: eq.id, name: eq.name }))
);

function loadShopfloors() {
  listShopfloors()
    .then((r) => { shopfloors.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadEquipments() {
  listEquipments()
    .then((r) => { equipments.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadShopfloorEquipments(sid) {
  listShopfloorEquipments(sid)
    .then((r) => { shopfloorequipments.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function onShopfloorChange(shopfloor) {
  currentShopfloor.value = shopfloor;
  if (shopfloor && shopfloor.id) {
    loadShopfloorEquipments(shopfloor.id);
  } else {
    shopfloorequipments.value = [];
  }
}

function onPair(equipmentId) {
  if (!currentShopfloor.value) { onBlocked(); return; }
  bindShopfloorEquipment(currentShopfloor.value.id, equipmentId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_EQUIPMENT_SUCCESS'),
        showCloseButton: true
      });
      loadShopfloorEquipments(currentShopfloor.value.id);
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

function onUnbind(equipmentId) {
  if (!currentShopfloor.value) { onBlocked(); return; }
  unbindShopfloorEquipment(currentShopfloor.value.id, equipmentId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_EQUIPMENT_SUCCESS'),
        showCloseButton: true
      });
      loadShopfloorEquipments(currentShopfloor.value.id);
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
  toaster.pop({ type: 'warning', body: t('SETTING.PLEASE_SELECT_SHOPFLOOR_FIRST'), showCloseButton: true });
}

watch(() => props.active, (val) => {
  if (val && currentShopfloor.value) loadShopfloorEquipments(currentShopfloor.value.id);
});

watch(() => props.version, () => { loadShopfloors(); });

onMounted(() => {
  loadShopfloors();
  loadEquipments();
});
</script>

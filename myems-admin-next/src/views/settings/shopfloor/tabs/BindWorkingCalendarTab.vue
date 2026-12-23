<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('WORKING_CALENDAR.BIND_WORKING_CALENDAR_DESCRIPTION')"
      :more-text="t('WORKING_CALENDAR.BIND_WORKING_CALENDAR_DESCRIPTION_MORE')"
    />
    <MeterBindPanel
      :meter-options="shopfloors"
      :selected-meter="currentShopfloor"
      :enabled="!!currentShopfloor"
      :entity-title="t('COMMON.SHOPFLOOR')"
      :select-label="t('SHOPFLOOR.SELECT_SHOPFLOOR')"
      :bound-title="t('WORKING_CALENDAR.N_S_WORKING_CALENDAR')"
      :source-title="t('SETTING.WORKING_CALENDAR')"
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
import { listAllWorkingCalendars } from '@/api/space';
import {
  listShopfloors,
  listShopfloorWorkingCalendars,
  bindShopfloorWorkingCalendar,
  unbindShopfloorWorkingCalendar
} from '@/api/shopfloor';

// Bind Working Calendar tab for shopfloor, a port of ShopfloorWorkingCalendarController.
// All working calendars listed; bound ones excluded from source.
// The bound heading has no shopfloor-name prefix (legacy, matches store).

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const shopfloors = ref([]);
const currentShopfloor = ref(null);
const workingCalendars = ref([]);
const shopfloorwcs = ref([]);

const bound = computed(() =>
  shopfloorwcs.value.map((wc) => ({
    id: wc.id,
    name: wc.name,
    title: wc.name
  }))
);

const boundIds = computed(() => new Set(bound.value.map((b) => b.id)));

const source = computed(() =>
  workingCalendars.value
    .filter((wc) => !boundIds.value.has(wc.id))
    .map((wc) => ({ id: wc.id, name: wc.name }))
);

function loadShopfloors() {
  listShopfloors()
    .then((r) => { shopfloors.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadWorkingCalendars() {
  listAllWorkingCalendars()
    .then((r) => { workingCalendars.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadShopfloorWC(sid) {
  listShopfloorWorkingCalendars(sid)
    .then((r) => { shopfloorwcs.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function onShopfloorChange(shopfloor) {
  currentShopfloor.value = shopfloor;
  if (shopfloor && shopfloor.id) {
    loadShopfloorWC(shopfloor.id);
  } else {
    shopfloorwcs.value = [];
  }
}

function onPair(wcId) {
  if (!currentShopfloor.value) { onBlocked(); return; }
  bindShopfloorWorkingCalendar(currentShopfloor.value.id, wcId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_WORKING_CALENDAR_SUCCESS'),
        showCloseButton: true
      });
      loadShopfloorWC(currentShopfloor.value.id);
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

function onUnbind(wcId) {
  if (!currentShopfloor.value) { onBlocked(); return; }
  unbindShopfloorWorkingCalendar(currentShopfloor.value.id, wcId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_WORKING_CALENDAR_SUCCESS'),
        showCloseButton: true
      });
      loadShopfloorWC(currentShopfloor.value.id);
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
  if (val && currentShopfloor.value) loadShopfloorWC(currentShopfloor.value.id);
});

watch(() => props.version, () => { loadShopfloors(); });

onMounted(() => {
  loadShopfloors();
  loadWorkingCalendars();
});
</script>

<template>
  <div class="panel-body">
    <MeterBindPanel
      :meter-options="energystoragepowerstations"
      :selected-meter="currentStation"
      :entity-title="t('COMMON.ENERGY_STORAGE_POWER_STATION')"
      :select-label="t('SETTING.SELECT_ENERGY_STORAGE_POWER_STATION')"
      :enabled="true"
      :bound-title="boundTitle"
      :source-title="t('USER.SELECT_USER')"
      source-panel-class="info"
      source-button-class="info"
      source-height="765px"
      :bound="bound"
      :source="users"
      @meter-change="onStationChange"
      @pair="onPair"
      @unbind="onUnbind"
    >
      <template #source-extra>
        <h5>{{ t('USER.USER_LIST') }}</h5>
      </template>
    </MeterBindPanel>
  </div>
</template>

<script setup>
import { notifyLoadError } from '@/utils/listLoad';
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import MeterBindPanel from '@/components/MeterBindPanel.vue';
import { useToaster } from '@/composables/useToaster';
import { listUsers } from '@/api/user';
import {
  listEnergyStoragePowerStations,
  listEnergyStoragePowerStationUsers,
  bindEnergyStoragePowerStationUser,
  unbindEnergyStoragePowerStationUser
} from '@/api/energystoragepowerstation';

// Bind user tab, a port of energystoragepowerstation.html (third uib-tab) +
// EnergyStoragePowerStationUserController: same layout as the container bind tab,
// source column titled USER.SELECT_USER with an h5 USER.USER_LIST. The legacy
// bound-row title reads energystoragepowerstationuser.data_source.name, which is
// undefined for user rows (the users GET returns {id, name, uuid}), so the port
// keeps the (empty) suffix. The user list is not filtered, matching the legacy
// template. Like the container controller there is no "select first" guard: pair
// / delete read currentEnergyStoragePowerStation.id directly, so a drag before a
// selection sends undefined and the API surfaces the error. The panel is always
// enabled and there is no warning toast.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const energystoragepowerstations = ref([]);
const users = ref([]);
const stationusers = ref([]);
const currentStation = ref(null);

const boundTitle = computed(
  () => (currentStation.value ? currentStation.value.name : '') + t('SETTING.N_S_USER')
);

const bound = computed(() =>
  stationusers.value.map((user) => ({
    id: user.id,
    name: user.name,
    title: t('COMMON.ENERGY_STORAGE_POWER_STATION') + ':' + (user.data_source ? user.data_source.name : '')
  }))
);

function loadStations() {
  const selectedId = currentStation.value ? currentStation.value.id : null;
  listEnergyStoragePowerStations()
    .then((response) => {
      energystoragepowerstations.value = response.status === 200 ? response.data : [];
      if (selectedId != null) {
        const updated = energystoragepowerstations.value.find((station) => station.id === selectedId);
        if (updated) {
          currentStation.value = updated;
        }
        loadBoundUsers(selectedId);
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadUsers() {
  listUsers()
    .then((response) => {
      users.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadBoundUsers(stationId) {
  listEnergyStoragePowerStationUsers(stationId)
    .then((response) => {
      stationusers.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onStationChange(station) {
  currentStation.value = station;
  if (station && station.id) {
    loadBoundUsers(station.id);
  } else {
    stationusers.value = [];
  }
}

function onPair(userId) {
  const stationId = currentStation.value ? currentStation.value.id : undefined;
  bindEnergyStoragePowerStationUser(stationId, userId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_USER_SUCCESS'),
        showCloseButton: true
      });
      loadBoundUsers(stationId);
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

function onUnbind(userId) {
  const stationId = currentStation.value ? currentStation.value.id : undefined;
  unbindEnergyStoragePowerStationUser(stationId, userId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_USER_SUCCESS'),
        showCloseButton: true
      });
      loadBoundUsers(stationId);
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

watch(
  () => props.active,
  (active, previous) => {
    if (active && !previous && currentStation.value && currentStation.value.id) {
      loadBoundUsers(currentStation.value.id);
    }
  }
);

watch(
  () => props.version,
  () => {
    loadStations();
  }
);

onMounted(() => {
  loadUsers();
  loadStations();
});
</script>

<template>
  <div class="panel-body">
    <MeterBindPanel
      :meter-options="microgrids"
      :selected-meter="currentMicrogrid"
      :entity-title="t('COMMON.MICROGRID')"
      :select-label="t('SETTING.SELECT_MICROGRID')"
      :enabled="enabled"
      :bound-title="boundTitle"
      :source-title="t('USER.SELECT_USER')"
      source-panel-class="info"
      source-button-class="info"
      source-height="765px"
      :bound="bound"
      :source="users"
      @meter-change="onMicrogridChange"
      @pair="onPair"
      @unbind="onUnbind"
      @blocked="onBlocked"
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
  listMicrogrids,
  listMicrogridUsers,
  bindMicrogridUser,
  unbindMicrogridUser
} from '@/api/microgrid';

// Bind user tab, a port of microgrid.html (twelfth uib-tab, heading
// MICROGRID.BIND_USER) + MicrogridUserController: same layout as the other
// bind tabs, source column titled USER.SELECT_USER with an h5 USER.USER_LIST.
// The legacy bound-row title reads microgriduser.data_source.name, which is
// undefined for user rows, so the port keeps the (empty) suffix. The user
// list is not filtered, matching the legacy template.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const microgrids = ref([]);
const users = ref([]);
const microgridusers = ref([]);
const currentMicrogrid = ref(null);

const enabled = computed(() => Boolean(currentMicrogrid.value && currentMicrogrid.value.id));

const boundTitle = computed(
  () => (currentMicrogrid.value ? currentMicrogrid.value.name : '') + t('SETTING.N_S_USER')
);

const bound = computed(() =>
  microgridusers.value.map((microgriduser) => ({
    id: microgriduser.id,
    name: microgriduser.name,
    title: t('COMMON.MICROGRID') + ':' + (microgriduser.data_source ? microgriduser.data_source.name : '')
  }))
);

function loadMicrogrids() {
  const selectedId = currentMicrogrid.value ? currentMicrogrid.value.id : null;
  listMicrogrids()
    .then((response) => {
      microgrids.value = response.status === 200 ? response.data : [];
      if (selectedId != null) {
        const updated = microgrids.value.find((microgrid) => microgrid.id === selectedId);
        if (updated) {
          currentMicrogrid.value = updated;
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

function loadBoundUsers(microgridId) {
  listMicrogridUsers(microgridId)
    .then((response) => {
      microgridusers.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onMicrogridChange(microgrid) {
  currentMicrogrid.value = microgrid;
  if (microgrid && microgrid.id) {
    loadBoundUsers(microgrid.id);
  } else {
    microgridusers.value = [];
  }
}

function onPair(userId) {
  const microgrid = currentMicrogrid.value;
  if (!enabled.value || !microgrid) {
    return;
  }
  bindMicrogridUser(microgrid.id, userId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_USER_SUCCESS'),
        showCloseButton: true
      });
      loadBoundUsers(microgrid.id);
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
  const microgrid = currentMicrogrid.value;
  if (!enabled.value || !microgrid) {
    return;
  }
  unbindMicrogridUser(microgrid.id, userId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_USER_SUCCESS'),
        showCloseButton: true
      });
      loadBoundUsers(microgrid.id);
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

// legacy DragDropWarningService.showWarning: warning toast without a title
function onBlocked() {
  toaster.pop({
    type: 'warning',
    body: t('SETTING.PLEASE_SELECT_MICROGRID_FIRST'),
    showCloseButton: true
  });
}

watch(
  () => props.active,
  (active, previous) => {
    if (active && !previous && currentMicrogrid.value && currentMicrogrid.value.id) {
      loadBoundUsers(currentMicrogrid.value.id);
    }
  }
);

watch(
  () => props.version,
  () => {
    loadMicrogrids();
  }
);

onMounted(() => {
  loadUsers();
  loadMicrogrids();
});
</script>

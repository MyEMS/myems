<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('STORE.BIND_COMMAND_DESCRIPTION')"
      :more-text="t('STORE.BIND_COMMAND_DESCRIPTION_MORE')"
    />
    <MeterBindPanel
      :meter-options="stores"
      :selected-meter="currentStore"
      :enabled="!!currentStore"
      :entity-title="t('COMMON.STORE')"
      :select-label="t('SETTING.SELECT_STORE')"
      left-height="600px"
      :bound-title="t('SETTING.N_S_COMMAND')"
      :source-title="t('SETTING.COMMAND_LIST')"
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
import { listCommands } from '@/api/command';
import { listStores, listStoreCommands, bindStoreCommand, unbindStoreCommand } from '@/api/store';

// Bind Command tab for store, a port of StoreCommandController.
// The bound heading has no store-name prefix (legacy).
// Left select panel uses 600px slim-scroll height (legacy box-height).

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const stores = ref([]);
const currentStore = ref(null);
const commands = ref([]);
const storecommands = ref([]);

const bound = computed(() =>
  storecommands.value.map((sc) => ({
    id: sc.id,
    name: sc.name,
    title: sc.name
  }))
);

const boundIds = computed(() => new Set(bound.value.map((b) => b.id)));

const source = computed(() =>
  commands.value
    .filter((cmd) => !boundIds.value.has(cmd.id))
    .map((cmd) => ({ id: cmd.id, name: cmd.name }))
);

function loadStores() {
  listStores()
    .then((r) => { stores.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadCommands() {
  listCommands()
    .then((r) => { commands.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadStoreCommands(sid) {
  listStoreCommands(sid)
    .then((r) => { storecommands.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function onStoreChange(store) {
  currentStore.value = store;
  if (store && store.id) {
    loadStoreCommands(store.id);
  } else {
    storecommands.value = [];
  }
}

function onPair(commandId) {
  if (!currentStore.value) { onBlocked(); return; }
  bindStoreCommand(currentStore.value.id, commandId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_COMMAND_SUCCESS'),
        showCloseButton: true
      });
      loadStoreCommands(currentStore.value.id);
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

function onUnbind(commandId) {
  if (!currentStore.value) { onBlocked(); return; }
  unbindStoreCommand(currentStore.value.id, commandId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_COMMAND_SUCCESS'),
        showCloseButton: true
      });
      loadStoreCommands(currentStore.value.id);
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
  toaster.pop({ type: 'warning', body: t('SETTING.PLEASE_SELECT_STORE_FIRST'), showCloseButton: true });
}

watch(() => props.active, (val) => {
  if (val && currentStore.value) loadStoreCommands(currentStore.value.id);
});

watch(() => props.version, () => { loadStores(); });

onMounted(() => {
  loadStores();
  loadCommands();
});
</script>

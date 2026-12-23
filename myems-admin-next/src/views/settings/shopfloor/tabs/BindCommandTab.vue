<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.BIND_COMMAND_DESCRIPTION')"
      :more-text="t('SETTING.BIND_COMMAND_DESCRIPTION_MORE')"
    />
    <MeterBindPanel
      :meter-options="shopfloors"
      :selected-meter="currentShopfloor"
      :enabled="!!currentShopfloor"
      :entity-title="t('COMMON.SHOPFLOOR')"
      :select-label="t('SHOPFLOOR.SELECT_SHOPFLOOR')"
      left-height="600px"
      :bound-title="t('SETTING.N_S_COMMAND')"
      :source-title="t('SETTING.COMMAND_LIST')"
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
import { listCommands } from '@/api/command';
import {
  listShopfloors,
  listShopfloorCommands,
  bindShopfloorCommand,
  unbindShopfloorCommand
} from '@/api/shopfloor';

// Bind Command tab for shopfloor, a port of ShopfloorCommandController.
// The bound heading has no shopfloor-name prefix (legacy).
// Left select panel uses 600px slim-scroll height (legacy box-height).

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const shopfloors = ref([]);
const currentShopfloor = ref(null);
const commands = ref([]);
const shopfloorcommands = ref([]);

const bound = computed(() =>
  shopfloorcommands.value.map((sc) => ({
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

function loadShopfloors() {
  listShopfloors()
    .then((r) => { shopfloors.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadCommands() {
  listCommands()
    .then((r) => { commands.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadShopfloorCommands(sid) {
  listShopfloorCommands(sid)
    .then((r) => { shopfloorcommands.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function onShopfloorChange(shopfloor) {
  currentShopfloor.value = shopfloor;
  if (shopfloor && shopfloor.id) {
    loadShopfloorCommands(shopfloor.id);
  } else {
    shopfloorcommands.value = [];
  }
}

function onPair(commandId) {
  if (!currentShopfloor.value) { onBlocked(); return; }
  bindShopfloorCommand(currentShopfloor.value.id, commandId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_COMMAND_SUCCESS'),
        showCloseButton: true
      });
      loadShopfloorCommands(currentShopfloor.value.id);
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
  if (!currentShopfloor.value) { onBlocked(); return; }
  unbindShopfloorCommand(currentShopfloor.value.id, commandId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_COMMAND_SUCCESS'),
        showCloseButton: true
      });
      loadShopfloorCommands(currentShopfloor.value.id);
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
  if (val && currentShopfloor.value) loadShopfloorCommands(currentShopfloor.value.id);
});

watch(() => props.version, () => { loadShopfloors(); });

onMounted(() => {
  loadShopfloors();
  loadCommands();
});
</script>

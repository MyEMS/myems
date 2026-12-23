<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('TENANT.BIND_COMMAND_DESCRIPTION')"
      :more-text="t('TENANT.BIND_COMMAND_DESCRIPTION_MORE')"
    />
    <MeterBindPanel
      :meter-options="tenants"
      :selected-meter="currentTenant"
      :enabled="!!currentTenant"
      :entity-title="t('COMMON.TENANT')"
      :select-label="t('SETTING.SELECT_TENANT')"
      left-height="600px"
      :bound-title="t('SETTING.N_S_COMMAND')"
      :source-title="t('SETTING.COMMAND_LIST')"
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
import { listTenants, listTenantCommands, bindTenantCommand, unbindTenantCommand } from '@/api/tenant';

// Bind Command tab for tenant, a port of TenantCommandController.
// The bound heading has no tenant-name prefix (legacy).
// Left select panel uses 600px slim-scroll height (legacy box-height).

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const tenants = ref([]);
const currentTenant = ref(null);
const commands = ref([]);
const tenantcommands = ref([]);

const bound = computed(() =>
  tenantcommands.value.map((tc) => ({
    id: tc.id,
    name: tc.name,
    title: tc.name
  }))
);

const boundIds = computed(() => new Set(bound.value.map((b) => b.id)));

const source = computed(() =>
  commands.value
    .filter((cmd) => !boundIds.value.has(cmd.id))
    .map((cmd) => ({ id: cmd.id, name: cmd.name }))
);

function loadTenants() {
  listTenants()
    .then((r) => { tenants.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadCommands() {
  listCommands()
    .then((r) => { commands.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadTenantCommands(tid) {
  listTenantCommands(tid)
    .then((r) => { tenantcommands.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function onTenantChange(tenant) {
  currentTenant.value = tenant;
  if (tenant && tenant.id) {
    loadTenantCommands(tenant.id);
  } else {
    tenantcommands.value = [];
  }
}

function onPair(commandId) {
  if (!currentTenant.value) { onBlocked(); return; }
  bindTenantCommand(currentTenant.value.id, commandId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_COMMAND_SUCCESS'),
        showCloseButton: true
      });
      loadTenantCommands(currentTenant.value.id);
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
  if (!currentTenant.value) { onBlocked(); return; }
  unbindTenantCommand(currentTenant.value.id, commandId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_COMMAND_SUCCESS'),
        showCloseButton: true
      });
      loadTenantCommands(currentTenant.value.id);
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
  toaster.pop({ type: 'warning', body: t('SETTING.PLEASE_SELECT_TENANT_FIRST'), showCloseButton: true });
}

watch(() => props.active, (val) => {
  if (val && currentTenant.value) loadTenantCommands(currentTenant.value.id);
});

watch(() => props.version, () => { loadTenants(); });

onMounted(() => {
  loadTenants();
  loadCommands();
});
</script>

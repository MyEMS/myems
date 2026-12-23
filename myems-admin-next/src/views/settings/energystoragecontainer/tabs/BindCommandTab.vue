<template>
  <div class="panel-body">
    <MeterBindPanel
      :meter-options="energystoragecontainers"
      :selected-meter="currentEnergyStorageContainer"
      :entity-title="t('COMMON.ENERGY_STORAGE_CONTAINER')"
      :select-label="t('SETTING.SELECT_ENERGY_STORAGE_CONTAINER')"
      left-height="600px"
      :enabled="enabled"
      :bound-title="t('SETTING.N_S_COMMAND')"
      :source-title="t('SETTING.COMMAND_LIST')"
      bound-body-class="maxheight"
      source-panel-class="primary"
      source-button-class="primary"
      source-height="765px"
      :bound="bound"
      :source="commands"
      @meter-change="onContainerChange"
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
import MeterBindPanel from '@/components/MeterBindPanel.vue';
import { useToaster } from '@/composables/useToaster';
import { listCommands } from '@/api/command';
import {
  listEnergyStorageContainers,
  listEnergyStorageContainerCommands,
  bindEnergyStorageContainerCommand,
  unbindEnergyStorageContainerCommand
} from '@/api/energystoragecontainer';

// Bind command tab, a port of energystoragecontainer.html (last uib-tab) +
// EnergyStorageContainerCommandController: the middle panel lists the commands
// bound to the selected container (GET /energystoragecontainers/{id}/commands)
// and doubles as the bind drop target. Like the bind data source tab the legacy
// headings carry no container name, the source panel is panel-primary with
// btn-primary rows, there is no h5 above the list, the source list is not
// filtered by the bound ids and there is no collapse description block. The
// left select sits in a slim-scroll box (600px). Drag is blocked before a
// container is selected (warning toast, body only).
// version bumps re-read the container options (legacy
// handleBroadcastEnergyStorageContainerChanged).

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const energystoragecontainers = ref([]);
const commands = ref([]);
const energystoragecontainercommands = ref([]);
const currentEnergyStorageContainer = ref(null);

const enabled = computed(
  () => Boolean(currentEnergyStorageContainer.value && currentEnergyStorageContainer.value.id)
);

const bound = computed(() =>
  energystoragecontainercommands.value.map((energystoragecontainercommand) => ({
    id: energystoragecontainercommand.id,
    name: energystoragecontainercommand.name,
    title: energystoragecontainercommand.name
  }))
);

function loadCommands() {
  listCommands()
    .then((response) => {
      commands.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadContainers() {
  const selectedId = currentEnergyStorageContainer.value ? currentEnergyStorageContainer.value.id : null;
  listEnergyStorageContainers()
    .then((response) => {
      energystoragecontainers.value = response.status === 200 ? response.data : [];
      if (selectedId != null) {
        const updated = energystoragecontainers.value.find((container) => container.id === selectedId);
        if (updated) {
          currentEnergyStorageContainer.value = updated;
        }
        loadBoundCommands(selectedId);
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadBoundCommands(containerId) {
  listEnergyStorageContainerCommands(containerId)
    .then((response) => {
      energystoragecontainercommands.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onContainerChange(container) {
  currentEnergyStorageContainer.value = container;
  if (container && container.id) {
    loadBoundCommands(container.id);
  } else {
    energystoragecontainercommands.value = [];
  }
}

function onPair(commandId) {
  const container = currentEnergyStorageContainer.value;
  if (!enabled.value || !container) {
    return;
  }
  bindEnergyStorageContainerCommand(container.id, commandId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_COMMAND_SUCCESS'),
        showCloseButton: true
      });
      loadBoundCommands(container.id);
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
  const container = currentEnergyStorageContainer.value;
  if (!enabled.value || !container) {
    return;
  }
  unbindEnergyStorageContainerCommand(container.id, commandId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_COMMAND_SUCCESS'),
        showCloseButton: true
      });
      loadBoundCommands(container.id);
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
    body: t('SETTING.PLEASE_SELECT_ENERGY_STORAGE_CONTAINER_FIRST'),
    showCloseButton: true
  });
}

watch(
  () => props.version,
  () => {
    loadContainers();
  }
);

onMounted(() => {
  loadCommands();
  loadContainers();
});
</script>

<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.BIND_COMMAND_DESCRIPTION')"
      :more-text="t('SETTING.BIND_COMMAND_DESCRIPTION_MORE')"
    />
    <MeterBindPanel
      :meter-options="combinedequipments"
      :selected-meter="currentCombinedEquipment"
      :entity-title="t('COMMON.COMBINED_EQUIPMENT')"
      :select-label="t('COMBINED_EQUIPMENT.SELECT_COMBINED_EQUIPMENT')"
      left-height="600px"
      :enabled="enabled"
      :bound-title="t('SETTING.N_S_COMMAND')"
      :source-title="t('SETTING.COMMAND_LIST')"
      bound-body-class="maxheight"
      source-panel-class="primary"
      source-button-class="primary"
      source-height="765px"
      :bound="bound"
      :source="filteredCommands"
      @meter-change="onCombinedEquipmentChange"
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
import {
  listCombinedEquipments,
  listCombinedEquipmentCommands,
  bindCombinedEquipmentCommand,
  unbindCombinedEquipmentCommand
} from '@/api/combinedequipment';
import { listCommands } from '@/api/command';

// Bind command tab, a port of combinedequipment.html (sixth uib-tab) +
// CombinedEquipmentCommandController. The middle panel lists the commands
// bound to the selected combined equipment (GET
// /combinedequipments/{id}/commands) and doubles as the bind drop target;
// the right column lists every command minus the bound ids. The legacy
// headings carry no combined equipment name here (unlike the bind meter /
// bind data source tabs). The left select sits in a slim-scroll box (600px),
// like the legacy markup.
// Drag/drop is blocked until a combined equipment is selected, with the
// legacy DragDropWarningService toast (warning, body only).
// active=false -> true re-reads the bound list, matching the legacy
// combinedequipment.tabSelected handler.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const combinedequipments = ref([]);
const commands = ref([]);
const currentCombinedEquipment = ref(null);
const combinedequipmentcommands = ref([]);

const enabled = computed(
  () => Boolean(currentCombinedEquipment.value && currentCombinedEquipment.value.id)
);

const bound = computed(() =>
  combinedequipmentcommands.value.map((combinedequipmentcommand) => ({
    id: combinedequipmentcommand.id,
    name: combinedequipmentcommand.name,
    title: combinedequipmentcommand.name
  }))
);

// legacy filterAvailableCommands: exclude the bound ids from the source list
const filteredCommands = computed(() => {
  const boundIds = combinedequipmentcommands.value.map((combinedequipmentcommand) =>
    String(combinedequipmentcommand.id)
  );
  return commands.value.filter((command) => !boundIds.includes(String(command.id)));
});

function loadCombinedEquipments() {
  const selectedId = currentCombinedEquipment.value ? currentCombinedEquipment.value.id : null;
  listCombinedEquipments()
    .then((response) => {
      combinedequipments.value = response.status === 200 ? response.data : [];
      if (selectedId != null) {
        // keep the current selection; refresh its bound command list
        const updated = combinedequipments.value.find(
          (combinedequipment) => combinedequipment.id === selectedId
        );
        if (updated) {
          currentCombinedEquipment.value = updated;
        }
        loadCombinedEquipmentCommands(selectedId);
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadCommands() {
  listCommands()
    .then((response) => {
      commands.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadCombinedEquipmentCommands(combinedEquipmentId) {
  listCombinedEquipmentCommands(combinedEquipmentId)
    .then((response) => {
      combinedequipmentcommands.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onCombinedEquipmentChange(combinedEquipment) {
  currentCombinedEquipment.value = combinedEquipment;
  if (combinedEquipment && combinedEquipment.id) {
    loadCombinedEquipmentCommands(combinedEquipment.id);
  } else {
    combinedequipmentcommands.value = [];
  }
}

function onPair(commandId) {
  const combinedEquipment = currentCombinedEquipment.value;
  if (!enabled.value || !combinedEquipment) {
    return;
  }
  bindCombinedEquipmentCommand(combinedEquipment.id, commandId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_COMMAND_SUCCESS'),
        showCloseButton: true
      });
      loadCombinedEquipmentCommands(combinedEquipment.id);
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
  const combinedEquipment = currentCombinedEquipment.value;
  if (!enabled.value || !combinedEquipment) {
    return;
  }
  unbindCombinedEquipmentCommand(combinedEquipment.id, commandId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_COMMAND_SUCCESS'),
        showCloseButton: true
      });
      loadCombinedEquipmentCommands(combinedEquipment.id);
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
    body: t('SETTING.PLEASE_SELECT_COMBINED_EQUIPMENT_FIRST'),
    showCloseButton: true
  });
}

// legacy combinedequipment.tabSelected: re-read the bound list
watch(
  () => props.active,
  (active, previous) => {
    if (active && !previous && currentCombinedEquipment.value && currentCombinedEquipment.value.id) {
      loadCombinedEquipmentCommands(currentCombinedEquipment.value.id);
    }
  }
);

// legacy handleBroadcastCombinedEquipmentChanged
watch(
  () => props.version,
  () => {
    loadCombinedEquipments();
  }
);

onMounted(() => {
  loadCommands();
  loadCombinedEquipments();
});
</script>

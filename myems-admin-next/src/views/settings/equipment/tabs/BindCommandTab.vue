<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.BIND_COMMAND_DESCRIPTION')"
      :more-text="t('SETTING.BIND_COMMAND_DESCRIPTION_MORE')"
    />
    <MeterBindPanel
      :meter-options="equipments"
      :selected-meter="currentEquipment"
      :entity-title="t('COMMON.EQUIPMENT')"
      :select-label="t('EQUIPMENT.SELECT_EQUIPMENT')"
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
      @meter-change="onEquipmentChange"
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
  listEquipments,
  listEquipmentCommands,
  bindEquipmentCommand,
  unbindEquipmentCommand
} from '@/api/equipment';
import { listCommands } from '@/api/command';

// Bind command tab, a port of equipment.html (fifth uib-tab) +
// EquipmentCommandController. The middle panel lists the commands bound to
// the selected equipment (GET /equipments/{id}/commands) and doubles as the
// bind drop target; the right column lists every command minus the bound
// ids. The legacy headings carry no equipment name here (unlike the bind
// point tab). The left select sits in a slim-scroll box (600px), like the
// legacy markup.
// Drag/drop is blocked until an equipment is selected, with the legacy
// DragDropWarningService toast (warning, body only).
// active=false -> true re-reads the bound list, matching the legacy
// equipment.tabSelected handler.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const equipments = ref([]);
const commands = ref([]);
const currentEquipment = ref(null);
const equipmentcommands = ref([]);

const enabled = computed(() => Boolean(currentEquipment.value && currentEquipment.value.id));

const bound = computed(() =>
  equipmentcommands.value.map((equipmentcommand) => ({
    id: equipmentcommand.id,
    name: equipmentcommand.name,
    title: equipmentcommand.name
  }))
);

// legacy filterAvailableCommands: exclude the bound ids from the source list
const filteredCommands = computed(() => {
  const boundIds = equipmentcommands.value.map((equipmentcommand) => String(equipmentcommand.id));
  return commands.value.filter((command) => !boundIds.includes(String(command.id)));
});

function loadEquipments() {
  const selectedId = currentEquipment.value ? currentEquipment.value.id : null;
  listEquipments()
    .then((response) => {
      equipments.value = response.status === 200 ? response.data : [];
      if (selectedId != null) {
        // keep the current selection; refresh its bound command list
        const updated = equipments.value.find((equipment) => equipment.id === selectedId);
        if (updated) {
          currentEquipment.value = updated;
        }
        loadEquipmentCommands(selectedId);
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

function loadEquipmentCommands(equipmentId) {
  listEquipmentCommands(equipmentId)
    .then((response) => {
      equipmentcommands.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onEquipmentChange(equipment) {
  currentEquipment.value = equipment;
  if (equipment && equipment.id) {
    loadEquipmentCommands(equipment.id);
  } else {
    equipmentcommands.value = [];
  }
}

function onPair(commandId) {
  const equipment = currentEquipment.value;
  if (!enabled.value || !equipment) {
    return;
  }
  bindEquipmentCommand(equipment.id, commandId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_COMMAND_SUCCESS'),
        showCloseButton: true
      });
      loadEquipmentCommands(equipment.id);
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

function onUnbind(equipmentcommandId) {
  const equipment = currentEquipment.value;
  if (!enabled.value || !equipment) {
    return;
  }
  unbindEquipmentCommand(equipment.id, equipmentcommandId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_COMMAND_SUCCESS'),
        showCloseButton: true
      });
      loadEquipmentCommands(equipment.id);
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
    body: t('SETTING.PLEASE_SELECT_EQUIPMENT_FIRST'),
    showCloseButton: true
  });
}

// legacy equipment.tabSelected: re-read the bound list
watch(
  () => props.active,
  (active, previous) => {
    if (active && !previous && currentEquipment.value && currentEquipment.value.id) {
      loadEquipmentCommands(currentEquipment.value.id);
    }
  }
);

// legacy handleBroadcastEquipmentChanged
watch(
  () => props.version,
  () => {
    loadEquipments();
  }
);

onMounted(() => {
  loadCommands();
  loadEquipments();
});
</script>

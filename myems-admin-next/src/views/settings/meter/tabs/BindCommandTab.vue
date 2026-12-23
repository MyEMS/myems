<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.BIND_COMMAND_DESCRIPTION')"
      :more-text="t('SETTING.BIND_COMMAND_DESCRIPTION_MORE')"
    />
    <MeterBindPanel
      :meter-options="meters"
      :selected-meter="currentMeter"
      :enabled="enabled"
      :bound-title="t('SETTING.N_S_COMMAND')"
      :source-title="t('SETTING.COMMAND_LIST')"
      bound-body-class="maxheight"
      source-panel-class="primary"
      source-button-class="primary"
      source-height="765px"
      :bound="bound"
      :source="filteredCommands"
      @meter-change="onMeterChange"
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
  listMeters,
  listMeterCommands,
  bindMeterCommand,
  unbindMeterCommand
} from '@/api/meter';
import { listCommands } from '@/api/command';

// Bind command tab, a port of meter.html (seventh uib-tab) +
// MeterCommandController. The middle panel lists the commands bound to the
// selected meter (GET /meters/{id}/commands) and doubles as the bind drop
// target; the right column lists every command minus the bound ids. The
// legacy headings carry no meter name here (unlike the bind point tab).
// Drag/drop is blocked until a meter is selected, with the legacy
// DragDropWarningService toast (warning, body only).
// active=false -> true re-reads the bound list, matching the legacy
// meter.tabSelected handler.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const meters = ref([]);
const commands = ref([]);
const currentMeter = ref(null);
const metercommands = ref([]);

const enabled = computed(() => Boolean(currentMeter.value && currentMeter.value.id));

const bound = computed(() =>
  metercommands.value.map((metercommand) => ({
    id: metercommand.id,
    name: metercommand.name,
    title: metercommand.name
  }))
);

// legacy filterAvailableCommands: exclude the bound ids from the source list
const filteredCommands = computed(() => {
  const boundIds = metercommands.value.map((metercommand) => String(metercommand.id));
  return commands.value.filter((command) => !boundIds.includes(String(command.id)));
});

function loadMeters() {
  const selectedId = currentMeter.value ? currentMeter.value.id : null;
  listMeters()
    .then((response) => {
      meters.value = response.status === 200 ? response.data : [];
      if (selectedId != null) {
        // keep the current selection; refresh its bound command list
        const updated = meters.value.find((meter) => meter.id === selectedId);
        if (updated) {
          currentMeter.value = updated;
        }
        loadMeterCommands(selectedId);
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

function loadMeterCommands(meterId) {
  listMeterCommands(meterId)
    .then((response) => {
      metercommands.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onMeterChange(meter) {
  currentMeter.value = meter;
  if (meter && meter.id) {
    loadMeterCommands(meter.id);
  } else {
    metercommands.value = [];
  }
}

function onPair(commandId) {
  const meter = currentMeter.value;
  if (!enabled.value || !meter) {
    return;
  }
  bindMeterCommand(meter.id, commandId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_COMMAND_SUCCESS'),
        showCloseButton: true
      });
      loadMeterCommands(meter.id);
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

function onUnbind(metercommandId) {
  const meter = currentMeter.value;
  if (!enabled.value || !meter) {
    return;
  }
  unbindMeterCommand(meter.id, metercommandId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_COMMAND_SUCCESS'),
        showCloseButton: true
      });
      loadMeterCommands(meter.id);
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
    body: t('SETTING.PLEASE_SELECT_METER_FIRST'),
    showCloseButton: true
  });
}

// legacy meter.tabSelected: re-read the bound list
watch(
  () => props.active,
  (active, previous) => {
    if (active && !previous && currentMeter.value && currentMeter.value.id) {
      loadMeterCommands(currentMeter.value.id);
    }
  }
);

// legacy handleBroadcastMeterChanged
watch(
  () => props.version,
  () => {
    loadMeters();
  }
);

onMounted(() => {
  loadCommands();
  loadMeters();
});
</script>

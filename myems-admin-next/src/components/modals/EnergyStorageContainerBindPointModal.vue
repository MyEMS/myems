<template>
  <!-- Generic bind-point dialog for one energy storage container sub-device,
       a port of the eight identical energystoragecontainer{type}point.model
       .html files + their ModalBind...Ctrl controllers (same shape as the
       photovoltaic power station one): left column lists the points already
       bound to the device (drop target -> unbind via the trashcan), right
       column picks a data source of the container and lists its points (drop on
       the left -> bind). The footer only carries the OK (close) button, as in
       the legacy markup. The legacy ModalBind...Ctrl sets $scope.operation to
       the EDIT_... wording, so the header reads "Edit <device>(ID:<id>)".
       Drag/drop reuses the shared useDragDrop machine. -->
  <div
    class="modal myems-modal"
    tabindex="-1"
    role="dialog"
    style="display: block"
    @click.self="cancel"
  >
    <div class="modal-dialog modal-lg">
      <div class="modal-content">
        <div class="inmodal">
          <div class="modal-header">
            <h4 class="modal-title">
              {{ t(titleKey) }}(ID:{{ device.id }})
            </h4>
          </div>
          <div class="modal-body">
            <div class="row">
              <div class="col-lg-6">
                <div class="panel panel-primary">
                  <div class="panel-heading">
                    {{ device.name }}{{ t('SETTING.N_S_POINT') }}
                  </div>
                  <div
                    class="panel-body"
                    :class="{ 'hjc-target': dragging, 'hjc-over': overZone === 'bound' }"
                    :title="t('SETTING.DRAG_TO_UNBIND')"
                    @dragover.prevent="onDragOver($event)"
                    @dragenter.prevent="onDragEnter('bound')"
                    @dragleave="onDragLeave('bound')"
                    @drop.prevent="onDropBound"
                  >
                    <div
                      v-for="boundpoint in boundpoints"
                      :key="boundpoint.id"
                      class="btn btn-primary btn-rounded btn-block"
                      :title="'DataSource:' + (boundpoint.data_source ? boundpoint.data_source.name : '')"
                      draggable="true"
                      @dragstart="onDragStart(boundpoint.id, false, $event)"
                      @dragend="onDragEnd"
                    >
                      {{ boundpoint.name }}
                    </div>
                  </div>
                </div>
                <div class="panel panel-danger">
                  <div class="panel-heading">
                    {{ t('SETTING.TRASH') }}
                  </div>
                  <div class="panel-body trash">
                    <img
                      class="trashcan"
                      :src="trashcanSrc"
                      alt="trashcan"
                      draggable="false"
                      :class="{ 'hjc-target': dragging, 'hjc-over': overZone === 'trash' }"
                      @dragover.prevent="onDragOver($event)"
                      @dragenter.prevent="onDragEnter('trash')"
                      @dragleave="onDragLeave('trash')"
                      @drop.prevent="onDropTrash"
                    >
                  </div>
                </div>
              </div>
              <div class="col-lg-6">
                <div class="panel panel-info">
                  <div class="panel-heading">
                    {{ t('SETTING.POINT_LIST') }}
                  </div>
                  <div
                    class="panel-body"
                    :title="t('SETTING.DRAG_TO_BIND')"
                    style="max-height: 600px; overflow-y: auto;"
                  >
                    <form @submit.prevent>
                      <div class="form-group no-margin">
                        <label>{{ t('DATA_SOURCE.SELECT_DATA_SOURCE') }}</label>
                        <select
                          class="form-control"
                          :value="currentDataSource"
                          @change="onDataSourceChange"
                        >
                          <option
                            value=""
                            disabled
                            hidden
                          >
                            {{ t('COMMON.PLACEHOLDER') }}
                          </option>
                          <option
                            v-for="datasource in datasources"
                            :key="datasource.id"
                            :value="datasource.id"
                          >
                            {{ datasource.name }}
                          </option>
                        </select>
                      </div>
                    </form>
                    <h5>{{ t('SETTING.POINT_LIST') }}</h5>
                    <div
                      v-for="point in points"
                      :key="point.id"
                      class="source btn btn-info btn-rounded btn-block"
                      draggable="true"
                      @dragstart="onDragStart(point.id, true, $event)"
                      @dragend="onDragEnd"
                    >
                      {{ point.name }}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button
              type="button"
              class="btn btn-white"
              @click="cancel"
            >
              {{ t('SETTING.OK') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { notifyLoadError } from '@/utils/listLoad';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import trashcanSrc from '@/assets/img/trashcan.png';
import { useDragDrop } from '@/composables/useDragDrop';
import { useToaster } from '@/composables/useToaster';
import { listPointsByDataSource } from '@/api/point';
import {
  listSubDevicePoints,
  bindSubDevicePoint,
  unbindSubDevicePoint
} from '@/api/energystoragecontainer';

const props = defineProps({
  titleKey: { type: String, required: true }, // ENERGY_STORAGE_CONTAINER.EDIT_... heading key
  containerId: { type: Number, required: true },
  segment: { type: String, required: true }, // e.g. 'batteries'
  device: { type: Object, required: true }, // {id, name} of the sub-device row
  datasources: { type: Array, default: () => [] } // the container's data sources
});

const emit = defineEmits(['close']);

const { t } = useI18n();
const toaster = useToaster();

const boundpoints = ref([]);
const points = ref([]);
const currentDataSource = ref('');

const enabled = computed(() => true);

// useDragDrop emits through a component-like emit; map pair/unbind onto the
// bind/unbind requests for this device.
const dropHandlers = {
  emit: (event, payload) => {
    if (event === 'pair') onPair(payload);
    else if (event === 'unbind') onUnbind(payload);
  }
};

const {
  dragging,
  overZone,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDragEnter,
  onDragLeave,
  onDropBound,
  onDropTrash
} = useDragDrop({ enabled, emit: dropHandlers.emit });

function loadBoundPoints() {
  listSubDevicePoints(props.containerId, props.segment, props.device.id)
    .then((response) => {
      boundpoints.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onDataSourceChange(event) {
  const datasourceId = event.target.value;
  currentDataSource.value = datasourceId;
  listPointsByDataSource(datasourceId)
    .then((response) => {
      points.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onPair(pointId) {
  bindSubDevicePoint(props.containerId, props.segment, props.device.id, pointId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_POINT_SUCCESS'),
        showCloseButton: true
      });
      loadBoundPoints();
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

function onUnbind(pointId) {
  unbindSubDevicePoint(props.containerId, props.segment, props.device.id, pointId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_POINT_SUCCESS'),
        showCloseButton: true
      });
      loadBoundPoints();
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

function cancel() {
  emit('close');
}

function onKeydown(event) {
  if (event.key === 'Escape') {
    cancel();
  }
}

onMounted(() => {
  document.addEventListener('keydown', onKeydown);
  document.body.classList.add('modal-open');
  loadBoundPoints();
});

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown);
  document.body.classList.remove('modal-open');
});
</script>

<style scoped>
.myems-modal {
  background: rgba(0, 0, 0, 0.5);
  overflow-x: hidden;
  overflow-y: auto;
}
</style>

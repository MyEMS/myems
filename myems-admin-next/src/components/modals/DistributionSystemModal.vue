<template>
  <!-- Add/edit dialog for one distribution system, a port of
       views/settings/distributionsystem/distributionsystem.model.html
       + ModalAdd/EditDistributionSystemCtrl.
       Required: name, svg (the drawing bound to the system). Optional: description.
       The legacy template binds the ui-select to distributionsystem.svg.id; the
       API expects svg_id on save, so the parent tab maps it (as the legacy
       controller does before calling the service). -->
  <div
    class="modal myems-modal"
    tabindex="-1"
    role="dialog"
    style="display: block"
    @click.self="cancel"
  >
    <div class="modal-dialog">
      <div class="modal-content">
        <div class="inmodal">
          <div class="modal-header">
            <h4 class="modal-title">
              {{ t(operation === 'add' ? 'DISTRIBUTION_SYSTEM.ADD_DISTRIBUTION_SYSTEM' : 'DISTRIBUTION_SYSTEM.EDIT_DISTRIBUTION_SYSTEM') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <CollapseAlert
              :text="t('SETTING.DISTRIBUTION_SYSTEM_DIALOG_DESCRIPTION')"
              :more-text="t('SETTING.DISTRIBUTION_SYSTEM_DIALOG_DESCRIPTION_MORE')"
            />
            <form
              class="form-horizontal"
              novalidate
              @submit.prevent
            >
              <!-- name -->
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.NAME') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.name"
                    type="text"
                    class="form-control"
                    required
                    :placeholder="t('SETTING.INPUT_DISTRIBUTION_SYSTEM_NAME_PLACEHOLDER')"
                    @blur="dirty.name = true"
                  >
                  <div
                    v-if="dirty.name && !model.name"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.INPUT_NAME') }}</small>
                  </div>
                </div>
              </div>
              <div class="hr-line-dashed" />
              <!-- svg -->
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('DISTRIBUTION_SYSTEM.SVG') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <select
                    class="form-control"
                    :value="model.svgId ? String(model.svgId) : ''"
                    @change="onSvgChange"
                  >
                    <option
                      value=""
                      disabled
                      hidden
                    >
                      {{ t('DISTRIBUTION_SYSTEM.SELECT_SVG_CONFIGURATION_PLACEHOLDER') }}
                    </option>
                    <option
                      v-for="svg in svgs"
                      :key="svg.id"
                      :value="String(svg.id)"
                    >
                      {{ svg.name }}
                    </option>
                  </select>
                </div>
              </div>
              <div class="hr-line-dashed" />
              <!-- description -->
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.DESCRIPTION') }} ({{ t('SETTING.OPTIONAL') }})
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.description"
                    type="text"
                    class="form-control"
                    :placeholder="t('SETTING.INPUT_DISTRIBUTION_SYSTEM_DESCRIPTION_PLACEHOLDER')"
                  >
                </div>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button
              type="button"
              class="btn btn-white"
              @click="cancel"
            >
              {{ t('SETTING.CANCEL') }}
            </button>
            <button
              v-write
              type="button"
              class="btn btn-primary"
              :disabled="!canSave"
              @click="ok"
            >
              {{ t('SETTING.SAVE') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';

const props = defineProps({
  operation: { type: String, required: true },
  system: { type: Object, default: null },
  svgs: { type: Array, default: () => [] }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

const model = reactive({
  id: props.system ? props.system.id : undefined,
  name: props.system ? props.system.name : '',
  svgId: props.system && props.system.svg ? props.system.svg.id : null,
  description: props.system ? props.system.description : ''
});

const dirty = reactive({
  name: false
});

const canSave = computed(() => Boolean(model.name) && Boolean(model.svgId));

function onSvgChange(event) {
  const value = event.target.value;
  model.svgId = value === '' ? null : Number(value);
}

function ok() {
  const payload = {
    name: model.name,
    svg_id: model.svgId,
    description: model.description
  };
  if (model.id !== null && model.id !== undefined) {
    payload.id = model.id;
  }
  emit('save', payload);
}

function cancel() {
  emit('cancel');
}

function onKeydown(event) {
  if (event.key === 'Escape') cancel();
}

onMounted(() => {
  document.addEventListener('keydown', onKeydown);
  document.body.classList.add('modal-open');
});

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown);
  document.body.classList.remove('modal-open');
});
</script>

<style scoped>
.myems-modal {
  background-color: rgba(0, 0, 0, 0.5);
  overflow-x: hidden;
  overflow-y: auto;
}
</style>

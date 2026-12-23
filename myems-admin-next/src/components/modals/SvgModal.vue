<template>
  <!-- Add/edit dialog for one SVG, a port of views/settings/svg/svg.model.html
       + ModalAdd/EditSVGCtrl.
       Required: name, source_code (the SVG markup). Optional: description.
       The legacy template bound the textarea to svg.svg, which never matched
       the API field; here it binds source_code so the drawing is persisted. -->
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
              {{ t(operation === 'add' ? 'SVG.ADD_SVG' : 'SVG.EDIT_SVG') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <CollapseAlert
              :text="t('SETTING.SVG_DIALOG_DESCRIPTION')"
              :more-text="t('SETTING.SVG_DIALOG_DESCRIPTION_MORE')"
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
                    :placeholder="t('SETTING.INPUT_SVG_NAME_PLACEHOLDER')"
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
              <!-- source code -->
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SVG.SOURCE_CODE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <textarea
                    v-model="model.source_code"
                    rows="10"
                    class="form-control"
                    required
                    :placeholder="t('SVG.SOURCE_CODE_PLACEHOLDER_EXAMPLE')"
                    @blur="dirty.source_code = true"
                  />
                  <div
                    v-if="dirty.source_code && !model.source_code"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SVG.INPUT_SOURCE_CODE') }}</small>
                  </div>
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
                    :placeholder="t('SETTING.INPUT_SVG_DESCRIPTION_PLACEHOLDER')"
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
  svg: { type: Object, default: null }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

const model = reactive({
  id: props.svg ? props.svg.id : undefined,
  name: props.svg ? props.svg.name : '',
  source_code: props.svg ? props.svg.source_code : '',
  description: props.svg ? props.svg.description : ''
});

const dirty = reactive({
  name: false,
  source_code: false
});

const canSave = computed(() => Boolean(model.name) && Boolean(model.source_code));

function ok() {
  const payload = {
    name: model.name,
    source_code: model.source_code,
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

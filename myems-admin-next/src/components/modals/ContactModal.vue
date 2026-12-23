<template>
  <!-- Add/edit dialog for one contact, a port of
       views/settings/contact/contact.model.html + ModalAdd/EditContactCtrl.
       name / email / phone are required; email keeps the legacy type=email
       format check (CONTACT.INVALID_EMAIL) and phone keeps type=tel (only the
       required hint can fire, SETTING.INVALID_FORMAT comes along as in the
       AngularJS $error truthiness quirk). description is optional. Save is
       disabled while the form is invalid (legacy form.$invalid). -->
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
              {{ t(operation === 'add' ? 'SETTING.ADD_CONTACT' : 'SETTING.EDIT_CONTACT') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <CollapseAlert
              :text="t('SETTING.CONTACT_DIALOG_DESCRIPTION')"
              :more-text="t('SETTING.CONTACT_DIALOG_DESCRIPTION_MORE')"
            />
            <form
              class="form-horizontal"
              @submit.prevent
            >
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
                    :placeholder="t('SETTING.INPUT_CONTACT_NAME_PLACEHOLDER')"
                    @blur="nameDirty = true"
                  >
                  <div
                    v-if="nameDirty && !model.name"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.INPUT_NAME') }}</small>
                  </div>
                </div>
              </div>
              <div class="hr-line-dashed" />
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('CONTACT.EMAIL') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.email"
                    type="email"
                    class="form-control"
                    required
                    :placeholder="t('SETTING.INPUT_CONTACT_EMAIL_PLACEHOLDER')"
                    @blur="emailDirty = true"
                  >
                  <div
                    v-if="emailDirty && emailInvalid"
                    class="m-t-xs"
                  >
                    <small
                      v-if="!model.email"
                      class="text-danger"
                    >{{ t('CONTACT.INPUT_EMAIL') }}</small>
                    <small class="text-danger">{{ t('CONTACT.INVALID_EMAIL') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('CONTACT.PHONE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.phone"
                    type="tel"
                    class="form-control"
                    required
                    :placeholder="t('SETTING.INPUT_CONTACT_PHONE_PLACEHOLDER')"
                    @blur="phoneDirty = true"
                  >
                  <div
                    v-if="phoneDirty && !model.phone"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('CONTACT.INPUT_PHONE') }}</small>
                    <small class="text-danger">{{ t('SETTING.INVALID_FORMAT') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.DESCRIPTION') }} ({{ t('SETTING.OPTIONAL') }})
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.description"
                    type="text"
                    class="form-control"
                    :placeholder="t('SETTING.ENTER_DESCRIPTION')"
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
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';

const props = defineProps({
  operation: { type: String, required: true }, // 'add' | 'edit'
  contact: { type: Object, default: null }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

const model = reactive(
  props.contact
    ? { ...props.contact }
    : {
        name: '',
        email: '',
        phone: '',
        description: ''
      }
);

const nameDirty = ref(false);
const emailDirty = ref(false);
const phoneDirty = ref(false);

// AngularJS type=email equivalent (the exact validator regex is overkill;
// the HTML5 shape matches the legacy hint "xxx@xxx.xx").
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const emailInvalid = computed(() => !model.email || !EMAIL_PATTERN.test(model.email));

// type=tel never produces a format error in AngularJS, only required.
const canSave = computed(() => Boolean(model.name) && !emailInvalid.value && Boolean(model.phone));

function ok() {
  emit('save', { ...model });
}

function cancel() {
  emit('cancel');
}

function onKeydown(event) {
  if (event.key === 'Escape') {
    cancel();
  }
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

<template>
  <!-- Edit dialog for one menu item, a port of
       views/settings/menu/menu.model.html + ModalEditMenuCtrl.
       Only visibility is editable: the legacy form keeps the name input
       disabled and exposes an "Is Hidden" checkbox.  The API (PUT /menus/{id})
       likewise only reads data.is_hidden, so the payload keeps the raw name for
       completeness but the server ignores it. -->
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
              {{ t('SETTING.EDIT_MENU') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <CollapseAlert
              :text="t('SETTING.MENU_DIALOG_DESCRIPTION')"
              :more-text="t('SETTING.MENU_DIALOG_DESCRIPTION_MORE')"
            />
            <form
              class="form-horizontal"
              novalidate
              @submit.prevent
            >
              <!-- name (read-only) -->
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('SETTING.NAME') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <input
                    v-model="model.name"
                    type="text"
                    class="form-control"
                    disabled
                    required
                    :placeholder="t('SETTING.INPUT_MENU_DISPLAY_NAME_PLACEHOLDER')"
                  >
                </div>
              </div>
              <div class="hr-line-dashed" />
              <!-- is_hidden -->
              <div class="form-group">
                <label class="col-sm-4 control-label">{{ t('SETTING.IS_HIDDEN') }}</label>
                <div class="col-sm-8">
                  <div class="checkbox checkbox-success">
                    <input
                      id="chk_menu_is_hidden"
                      v-model="model.is_hidden"
                      type="checkbox"
                    >
                    <label for="chk_menu_is_hidden">{{ t('SETTING.IS_HIDDEN') }}</label>
                  </div>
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
  // raw menu row {id, name, parent_menu_id, is_hidden}
  menu: { type: Object, required: true }
});

const emit = defineEmits(['save', 'cancel']);

const { t, te } = useI18n();

function displayName(key) {
  return te(key) ? t(key) : key;
}

const model = reactive({
  id: props.menu.id,
  name: displayName(props.menu.name),
  is_hidden: Boolean(props.menu.is_hidden)
});

const canSave = computed(() => Boolean(model.name));

function ok() {
  emit('save', {
    id: model.id,
    name: props.menu.name,
    is_hidden: model.is_hidden
  });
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

<template>
  <!-- Add/edit dialog for one privilege, a port of
       views/users/privilege/privilege.model.html + ModalAddPrivilegeCtrl /
       ModalEditPrivilegeCtrl.  Two parts: a required name input and a single
       selection space tree.  The legacy jQuery jstree (changed.jstree ->
       currentSpaceID) is replaced by the shared pure-Vue SpaceTree component,
       so no new npm dependency.  On save the picked space id is serialized to
       {"spaces":[id]} exactly as the legacy ok() did. -->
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
              {{ t(operation === 'add' ? 'USER.ADD_PRIVILEGE' : 'USER.EDIT_PRIVILEGE') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <form
              class="form-horizontal"
              role="form"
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
              <!-- space selection tree (legacy #spacetree jstree) -->
              <div class="form-group">
                <div class="col-sm-12">
                  <SpaceTree
                    :spaces="spaces"
                    :selected-id="currentSpaceID"
                    @select="currentSpaceID = $event"
                  />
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
import { notifyLoadError } from '@/utils/listLoad';
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import SpaceTree from '@/components/SpaceTree.vue';
import { listSpaces } from '@/api/space';

const props = defineProps({
  operation: { type: String, required: true },
  privilege: { type: Object, default: null }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

const spaces = ref([]);

// privilege.data is a JSON string like {"spaces":[1]}; restore the first id,
// defaulting to the root (id 1) exactly like the legacy add controller.
function parseSpaceID(data) {
  try {
    const parsed = JSON.parse(data);
    if (parsed && Array.isArray(parsed.spaces) && parsed.spaces.length) {
      return parsed.spaces[0];
    }
  } catch {
    // fall through to the root default
  }
  return 1;
}

const model = reactive({
  id: props.privilege ? props.privilege.id : undefined,
  name: props.privilege ? props.privilege.name : ''
});

const currentSpaceID = ref(props.privilege ? parseSpaceID(props.privilege.data) : 1);
const dirty = reactive({ name: false });

// legacy footer: ng-disabled="form_privilege.$invalid" -> only name is required
const canSave = computed(() => Boolean(model.name));

function buildPayload() {
  const payload = {
    name: model.name,
    data: JSON.stringify({ spaces: [currentSpaceID.value] })
  };
  if (model.id !== undefined) {
    payload.id = model.id;
  }
  return payload;
}

function ok() {
  emit('save', buildPayload());
}

function cancel() {
  emit('cancel');
}

function loadSpaces() {
  listSpaces()
    .then((response) => {
      spaces.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onKeydown(event) {
  if (event.key === 'Escape') cancel();
}

onMounted(() => {
  document.addEventListener('keydown', onKeydown);
  document.body.classList.add('modal-open');
  loadSpaces();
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

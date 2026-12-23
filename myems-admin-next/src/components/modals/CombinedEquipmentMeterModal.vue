<template>
  <!-- Input/output choice shown before binding a meter to a combined
       equipment, a port of
       views/settings/combinedequipment/combinedequipmentmeter.model.html +
       ModalEditCombinedEquipmentMeterCtrl. The legacy dialog opens with size
       "sm" and backdrop "static" and only carries a Save button (no cancel);
       is_output defaults to false, the radios use string values like the
       legacy ng-model ("false" / "true") and are converted by ok(). -->
  <div
    class="modal myems-modal"
    tabindex="-1"
    role="dialog"
    style="display: block"
  >
    <div class="modal-dialog modal-sm">
      <div class="modal-content">
        <div class="inmodal">
          <div class="modal-body">
            <form
              class="form-horizontal"
              @submit.prevent
            >
              <div class="form-group">
                <label class="col-sm-2 control-label" />
                <div class="col-sm-8">
                  <div class="radio radio-info radio-inline">
                    <input
                      id="radioCombinedOut1"
                      v-model="isOutput"
                      type="radio"
                      name="radioCombinedOut"
                      value="false"
                    >
                    <label for="radioCombinedOut1">{{ t('COMBINED_EQUIPMENT.INPUT_METER') }}</label>
                  </div>
                  <div class="radio radio-info radio-inline">
                    <input
                      id="radioCombinedOut2"
                      v-model="isOutput"
                      type="radio"
                      name="radioCombinedOut"
                      value="true"
                    >
                    <label for="radioCombinedOut2">{{ t('COMBINED_EQUIPMENT.OUTPUT_METER') }}</label>
                  </div>
                </div>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button
              v-write
              type="button"
              class="btn btn-primary"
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
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';

// No click.self close: the legacy uibModal used backdrop "static".
const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

const isOutput = ref('false');

function ok() {
  // legacy ok(): close(angular.fromJson($scope.is_output))
  emit('save', isOutput.value === 'true');
}

function onKeydown(event) {
  if (event.key === 'Escape') {
    emit('cancel');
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

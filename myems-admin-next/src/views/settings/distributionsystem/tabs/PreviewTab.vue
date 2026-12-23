<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('DISTRIBUTION_SYSTEM.PREVIEW_DESCRIPTION')"
      :more-text="t('DISTRIBUTION_SYSTEM.PREVIEW_DESCRIPTION_MORE')"
    />
    <div class="row">
      <div class="col-lg-3">
        <div class="panel panel-info">
          <div class="panel-heading">
            {{ t('COMMON.DISTRIBUTION_SYSTEM') }}
          </div>
          <div class="panel-body">
            <form
              role="form"
              @submit.prevent
            >
              <div class="form-group no-margin">
                <label>{{ t('DISTRIBUTION_SYSTEM.SELECT_DISTRIBUTION_SYSTEM') }}</label>
                <select
                  class="form-control"
                  :value="currentSystem ? String(currentSystem.id) : ''"
                  @change="onSystemChange"
                >
                  <option
                    value=""
                    disabled
                    hidden
                  >
                    {{ t('COMMON.PLACEHOLDER') }}
                  </option>
                  <option
                    v-for="system in systems"
                    :key="system.id"
                    :value="String(system.id)"
                  >
                    {{ system.name }}
                  </option>
                </select>
              </div>
            </form>
          </div>
        </div>
      </div>
      <div class="col-lg-9">
        <div class="panel panel-primary">
          <div class="panel-heading">
            {{ (currentSystem ? currentSystem.name : '') + t('DISTRIBUTION_SYSTEM.N_S_PREVIEW') }}
          </div>
          <div class="panel-body">
            <div
              id="preview-svg"
              ref="previewEl"
              style="height: 100%; width: 100%; zoom: 100%"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { notifyLoadError } from '@/utils/listLoad';
import { nextTick, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';
import { renderSanitizedSvgPreview } from '@/utils/svgSanitize';
import { listDistributionSystems } from '@/api/distributionsystem';

// Preview tab, a port of distributionsystem.html (Preview uib-tab) +
// DistributionSystemPreviewController.
// GET /distributionsystems already nests each row's svg (source_code included),
// so the chosen system's drawing renders directly. The stored markup is never
// assigned to innerHTML: renderSanitizedSvgPreview rebuilds it as SVG DOM after
// stripping scripts/handlers, exactly like the legacy helper. Default selection
// stays empty (only the placeholder shows), matching the legacy ui-select.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();

const systems = ref([]);
const currentSystem = ref(null);
const previewEl = ref(null);

function render() {
  const svg = currentSystem.value ? currentSystem.value.svg : null;
  renderSanitizedSvgPreview(previewEl.value, svg ? svg.source_code : null);
}

function loadSystems() {
  const selectedId = currentSystem.value ? currentSystem.value.id : null;
  listDistributionSystems()
    .then((response) => {
      systems.value = response.status === 200 ? response.data : [];
      if (selectedId !== null) {
        currentSystem.value = systems.value.find((item) => item.id === selectedId) || null;
        nextTick(render);
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onSystemChange(event) {
  const value = event.target.value;
  currentSystem.value =
    value === '' ? null : systems.value.find((item) => String(item.id) === value) || null;
  render();
}

watch(() => props.active, (val) => {
  if (val) loadSystems();
});

watch(() => props.version, () => {
  loadSystems();
});

onMounted(() => {
  loadSystems();
});
</script>

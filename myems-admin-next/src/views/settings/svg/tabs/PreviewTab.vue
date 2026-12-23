<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SVG.PREVIEW_DESCRIPTION')"
      :more-text="t('SVG.PREVIEW_DESCRIPTION_MORE')"
    />
    <div class="row">
      <div class="col-lg-3">
        <div class="panel panel-info">
          <div class="panel-heading">
            {{ t('COMMON.SVG') }}
          </div>
          <div class="panel-body">
            <form
              role="form"
              @submit.prevent
            >
              <div class="form-group no-margin">
                <label>{{ t('SVG.SELECT_SVG') }}</label>
                <select
                  class="form-control"
                  :value="currentSvg ? String(currentSvg.id) : ''"
                  @change="onSvgChange"
                >
                  <option
                    value=""
                    disabled
                    hidden
                  >
                    {{ t('COMMON.PLACEHOLDER') }}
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
            </form>
          </div>
        </div>
      </div>
      <div class="col-lg-9">
        <div class="panel panel-primary">
          <div class="panel-heading">
            {{ (currentSvg ? currentSvg.name : '') + t('SVG.N_S_PREVIEW') }}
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
import { listSvgsFull } from '@/api/svg';

// Preview tab, a port of svg.html (preview uib-tab) + SVGPreviewController.
// The select loads the FULL rows (no Quickmode) because the preview needs the
// source_code that the list tab's Quickmode rows omit. The stored markup is
// never assigned to innerHTML: renderSanitizedSvgPreview rebuilds it as SVG DOM
// after stripping scripts/handlers, exactly like the legacy helper.
// Default selection stays empty (only the placeholder shows), matching the
// legacy ui-select behavior.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();

const svgs = ref([]);
const currentSvg = ref(null);
const previewEl = ref(null);

function render() {
  renderSanitizedSvgPreview(
    previewEl.value,
    currentSvg.value ? currentSvg.value.source_code : null
  );
}

function loadSvgs() {
  const selectedId = currentSvg.value ? currentSvg.value.id : null;
  listSvgsFull()
    .then((response) => {
      svgs.value = response.status === 200 ? response.data : [];
      if (selectedId !== null) {
        currentSvg.value = svgs.value.find((item) => item.id === selectedId) || null;
        nextTick(render);
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onSvgChange(event) {
  const value = event.target.value;
  currentSvg.value =
    value === '' ? null : svgs.value.find((item) => String(item.id) === value) || null;
  render();
}

watch(() => props.active, (val) => {
  if (val) loadSvgs();
});

watch(() => props.version, () => {
  loadSvgs();
});

onMounted(() => {
  loadSvgs();
});
</script>

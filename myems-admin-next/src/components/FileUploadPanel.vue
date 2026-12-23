<template>
  <!-- Dropzone-equivalent upload zone for the cost file tab. The legacy page
       used ng-dropzone (url/acceptedFiles='.xlsx'/maxFilesize='100'); this
       component only renders the same default "Click(or Drop) to add files"
       look and forwards the chosen file. The parent performs the multipart
       POST (axios FormData field "file") so the shared auth interceptor can
       attach the User-UUID / Token headers. -->
  <div
    class="dropzone"
    :class="{ 'dz-drag-hover': dragOver }"
    role="button"
    tabindex="0"
    @click="openPicker"
    @keydown.enter.prevent="openPicker"
    @dragover.prevent="dragOver = true"
    @dragenter.prevent="dragOver = true"
    @dragleave="dragOver = false"
    @drop.prevent="onDrop"
  >
    <div class="dz-default dz-message">
      <span>{{ t('SETTING.CLICK_OR_DROP_FILES') }}</span>
    </div>
    <input
      ref="fileInput"
      type="file"
      :accept="accept"
      style="display: none"
      @change="onChange"
    >
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useToaster } from '@/composables/useToaster';

const props = defineProps({
  accept: { type: String, default: '.xlsx' },
  maxSizeMb: { type: Number, default: 100 }
});

const emit = defineEmits(['select']);

const { t } = useI18n();
const toaster = useToaster();
const fileInput = ref(null);
const dragOver = ref(false);

function openPicker() {
  if (fileInput.value) {
    fileInput.value.click();
  }
}

function onChange(event) {
  const file = event.target.files && event.target.files[0];
  // reset so picking the same file twice still fires change
  event.target.value = '';
  acceptFile(file);
}

function onDrop(event) {
  dragOver.value = false;
  const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
  acceptFile(file);
}

// legacy dropzone config: acceptedFiles may be a single suffix
// ('.xlsx') or a comma separated list (knowledgefile uses
// '.xlsx,.xls,.pdf,.docx,.doc,.dwg,.jpg,.png,.csv'); maxFilesize='100'.
function acceptFile(file) {
  if (!file) {
    return;
  }
  const extensions = (props.accept || '')
    .split(',')
    .map((ext) => ext.trim().toLowerCase())
    .filter(Boolean);
  const lowerName = file.name.toLowerCase();
  if (extensions.length && !extensions.some((ext) => lowerName.endsWith(ext))) {
    toaster.pop({
      type: 'error',
      title: t('API.ERROR'),
      body: t('SETTING.FILE_TYPE_NOT_ALLOWED'),
      showCloseButton: true
    });
    return;
  }
  if (file.size > props.maxSizeMb * 1024 * 1024) {
    toaster.pop({
      type: 'error',
      title: t('API.ERROR'),
      body: t('SETTING.FILE_TOO_LARGE'),
      showCloseButton: true
    });
    return;
  }
  emit('select', file);
}
</script>

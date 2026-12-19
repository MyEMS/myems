<template>
  <canvas
    ref="canvasRef"
    width="86"
    height="34"
    class="cell-captcha-canvas"
    @click="refresh"
  />
</template>

<script setup>
import { onMounted, ref } from 'vue';

// Canvas captcha, a 1:1 port of the legacy captcha directive
// (myems-admin/app/directives/directives.js, L591-639):
// 5 random chars from the same alphabet, 86x34 canvas, #EEE background,
// 24px Arial black text centered, click to refresh.
// Validation stays client-side (case-insensitive compare in useAuth).

defineProps({
  modelValue: {
    type: String,
    default: ''
  }
});

const emit = defineEmits(['update:modelValue']);

const canvasRef = ref(null);
let code = '';

function generateCode() {
  const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXTZabcdefghiklmnopqrstuvwxyz';
  const codeLength = 5;
  let result = '';
  for (let i = 0; i < codeLength; i += 1) {
    const randomIndex = Math.floor(Math.random() * chars.length);
    result += chars.substring(randomIndex, randomIndex + 1);
  }
  return result;
}

function draw() {
  const canvas = canvasRef.value;
  if (!canvas) {
    return;
  }
  const context = canvas.getContext('2d');
  context.fillStyle = '#EEE';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.font = '24px Arial';
  context.fillStyle = 'black';
  context.textAlign = 'center';
  context.fillText(code, canvas.width / 2, canvas.height / 2 + 10);
}

function refresh() {
  code = generateCode();
  emit('update:modelValue', code);
  draw();
}

onMounted(refresh);

defineExpose({ refresh });
</script>

<style scoped>
/* intrinsic size of the legacy canvas template (width=86 height=34);
   pinned so the flex input-group row cannot stretch or squeeze it */
.cell-captcha-canvas {
  width: 86px;
  height: 34px;
  flex: 0 0 86px;
}
</style>

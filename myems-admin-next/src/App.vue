<template>
  <router-view />
  <AppToaster />
</template>

<script setup>
import AppToaster from '@/components/AppToaster.vue';

// Root component: layout shell comes from the router (AdminLayout),
// the global toaster container replicates the legacy <toaster-container>.
</script>

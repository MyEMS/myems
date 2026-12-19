<template>
  <div id="wrapper">
    <AppSidebar />
    <div
      id="page-wrapper"
      class="gray-bg"
    >
      <AppTopbar
        :title="pageTitle"
        @toggle-sidebar="toggleSidebar"
      />
      <router-view />
      <!-- Legacy content.html wraps the footer include in .page-footer so the
           theme's margin-top:auto can pin it to the bottom of #page-wrapper -->
      <div class="page-footer">
        <AppFooter />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { useRoute } from 'vue-router';
import AppSidebar from './partials/AppSidebar.vue';
import AppTopbar from './partials/AppTopbar.vue';
import AppFooter from './partials/AppFooter.vue';
import { useAppStore } from '@/stores/app';
import { useWebMessageStore } from '@/stores/webmessage';
import { useSessionHeartbeat } from '@/composables/useSessionHeartbeat';
import { logout } from '@/composables/useAuth';

// Admin shell layout, ported from myems-admin/views/common/content.html
// (navigation + topnavbar + ui-view + footer wrapped in .page-footer inside
// #page-wrapper.gray-bg; the right sidebar is commented out in the legacy
// template and therefore not migrated).

const route = useRoute();
const appStore = useAppStore();

const pageTitle = computed(() => (route.meta && route.meta.titleKey) || route.path);

function toggleSidebar() {
  appStore.toggleSidebar();
}

// Inspinia collapses the sidebar through the body.mini-navbar class
watch(
  () => appStore.sidebarMinimized,
  (minimized) => {
    document.body.classList.toggle('mini-navbar', minimized);
  },
  { immediate: true }
);

// Session heartbeat (is_logged_in cookie, 5 min sliding expiry) is active
// only inside the authenticated area, like the legacy LoginController which
// skipped the timer on /login; expiry triggers the shared logout flow.
useSessionHeartbeat(logout);

// Alarm badge polling: GET /webmessagesnew once + every minute
// (legacy $interval(getWebMessage, 1000 * 60 * 1) outside /login)
const webMessageStore = useWebMessageStore();

onMounted(() => {
  webMessageStore.startPolling();
});

onBeforeUnmount(() => {
  webMessageStore.stopPolling();
  document.body.classList.remove('mini-navbar');
});
</script>

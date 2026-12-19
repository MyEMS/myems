<template>
  <nav
    class="navbar-default navbar-static-side"
    role="navigation"
  >
    <div class="sidebar-collapse">
      <ul
        id="side-menu"
        ref="sideMenuRef"
        class="nav metismenu"
      >
        <li class="nav-header">
          <div class="profile-element">
            <img
              alt="image"
              class="logopng"
              :src="logoUrl"
            >
          </div>
          <div class="logo-element">
            {{ t('MY_EMS_NAME') }}
          </div>
        </li>
        <li
          v-for="group in groups"
          :key="group.key"
          :class="{ active: isGroupActive(group) || isGroupOpen(group) }"
        >
          <a
            href="#"
            @click.prevent="toggleGroup(group)"
          >
            <i :class="group.icon" />
            <span class="nav-label">{{ t(group.titleKey) }}</span>
            <span class="fa arrow" />
          </a>
          <ul
            class="nav nav-second-level collapse"
            :class="{ in: isGroupOpen(group) }"
          >
            <li
              v-for="item in group.children"
              :key="item.path"
              :class="{ active: route.path === item.path }"
            >
              <router-link :to="item.path">
                {{ t(item.titleKey) }}
              </router-link>
            </li>
          </ul>
        </li>
      </ul>
    </div>
  </nav>
</template>

<script setup>
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import logoUrl from '@/assets/img/myemslogo.png';
import { menuGroups } from '@/menu/config';
import { useAppStore } from '@/stores/app';

// Sidebar ported from myems-admin/views/common/navigation.html (43 leaves).
// The metismenu (jQuery) behaviour is re-implemented with local state:
// - defaults are route-driven: a group opens/highlights only when the current
//   route matches one of its own children paths. This deliberately does NOT
//   reuse the legacy $state.includes('settings') prefix match: the Settings
//   group and the Advanced group both live under /settings/*, so the shared
//   prefix made clicking an Advanced leaf also expand Settings. Matching on the
//   concrete children keeps the two groups independent;
// - a header click overrides the default until the next navigation resets it,
//   so the active group can also be collapsed;
// - metismenu default accordion:true: opening a group collapses the others.
// Class contract (legacy parity): the group li only ever carries "active"
// (legacy ng-class plus the active class metismenu itself adds while expanded);
// the open state lives on the sub ul as "in". The li must NOT get an "open"
// class - style.css ".nav .open > a { background:#fff }" would render the
// group header white-on-white. The arrow direction comes from
// ".active > a > .fa.arrow:before" in the theme, so active also covers the
// manually expanded state.
// The minimalizaSidebar directive's #side-menu hide + fadeIn(400) replay on
// maximize is reproduced with the migrated animate.css fadeIn class.

const { t } = useI18n();
const route = useRoute();
const appStore = useAppStore();

const groups = computed(() => menuGroups);

const openState = reactive({});

function isGroupActive(group) {
  // Match on this group's own leaves instead of a shared activeState prefix, so
  // that the Settings and Advanced groups (both under /settings/*) stay
  // independent and only the group owning the current route expands.
  return group.children.some(
    (child) => route.path === child.path || route.path.startsWith(child.path + '/')
  );
}

function isGroupOpen(group) {
  const manual = openState[group.key];
  if (manual !== undefined) {
    return manual;
  }
  return isGroupActive(group);
}

function toggleGroup(group) {
  const willOpen = !isGroupOpen(group);
  openState[group.key] = willOpen;
  if (willOpen) {
    // metismenu accordion: opening this group collapses the others
    groups.value.forEach((other) => {
      if (other.key !== group.key) {
        openState[other.key] = false;
      }
    });
  }
}

// Legacy ng-class was recomputed on every state change: once the route left a
// group, manually opened groups collapsed again; reset to reproduce that.
watch(
  () => route.path,
  () => {
    Object.keys(openState).forEach((key) => {
      delete openState[key];
    });
  },
  { immediate: true }
);

// Replay the legacy minimalizaSidebar menu animation on maximize
// ($('body').hasClass('mini-navbar') toggling -> #side-menu.hide() + fadeIn(400))
const sideMenuRef = ref(null);
let fadeTimer = null;

watch(
  () => appStore.sidebarMinimized,
  (minimized) => {
    const el = sideMenuRef.value;
    if (!el || minimized) {
      // entering mini: legacy just removes the inline style (no animation)
      if (el && minimized) {
        el.removeAttribute('style');
        el.classList.remove('animated', 'fadeIn');
      }
      return;
    }
    el.style.display = 'none';
    requestAnimationFrame(() => {
      el.style.display = '';
      el.classList.add('animated', 'fadeIn');
      if (fadeTimer) {
        clearTimeout(fadeTimer);
      }
      fadeTimer = setTimeout(() => {
        el.classList.remove('animated', 'fadeIn');
      }, 400);
    });
  }
);

onBeforeUnmount(() => {
  if (fadeTimer) {
    clearTimeout(fadeTimer);
  }
});
</script>

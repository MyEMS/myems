<template>
  <div class="row border-bottom">
    <nav
      class="navbar navbar-static-top"
      role="navigation"
      style="margin-bottom: 0"
    >
      <div class="navbar-header">
        <!-- Same markup as the minimalizaSidebar directive template -->
        <a
          class="navbar-minimalize minimalize-styl-2 btn btn-primary"
          href="#"
          @click.prevent="$emit('toggle-sidebar')"
        >
          <i class="fa fa-bars" />
        </a>
        <span class="logo">{{ displayTitle }}</span>
      </div>
      <ul class="nav navbar-top-links navbar-right">
        <li>
          <a
            href="#"
            @click.prevent="toggleFullscreen"
          >
            <i class="fa fa-arrows-alt" />
            {{ isFullscreen ? t('EXITFULLSCREEN') : t('FULLSCREEN') }}
          </a>
        </li>
        <!-- Alarm dropdown, topnavbar.html L22-46 (uib-dropdown auto-close="outsideClick") -->
        <li
          ref="alarmRef"
          :class="{ open: alarmOpen }"
        >
          <a
            class="count-info"
            href="#"
            @click.prevent="alarmOpen = !alarmOpen"
          >
            <i class="fa fa-bell-o" />
            <span
              v-show="webMessageStore.count > 0"
              class="label label-warning"
            >
              {{ webMessageStore.count }}
            </span>
          </a>
          <ul class="dropdown-menu dropdown-messages">
            <li
              v-for="(webmessage, index) in alarmPreview"
              :key="index"
            >
              <div class="dropdown-messages-box">
                <div>
                  <small class="pull-right label-danger">{{ webmessage.status }}</small>
                  <strong>{{ webmessage.subject }}</strong>. <br>
                  {{ webmessage.message.slice(0, 50) }}...<br>
                  <small class="text-muted">{{ formatDateTime(webmessage.created_datetime) }}</small>
                </div>
              </div>
              <span class="divider" />
            </li>
            <li>
              <div class="text-center link-block">
                <router-link to="/fdd/webmessage">
                  <i class="fa fa-angle-right" />
                  <strong>{{ t('FDD.ALARM_LIST') }}</strong>
                </router-link>
              </div>
            </li>
          </ul>
        </li>
        <!-- User dropdown, topnavbar.html L47-69 -->
        <li
          ref="userRef"
          :class="{ open: userOpen }"
        >
          <a
            class="count-info"
            href="#"
            @click.prevent="userOpen = !userOpen"
          >
            <i class="fa fa-user">{{ userName }}</i>
          </a>
          <ul class="dropdown-menu dropdown-messages">
            <li>
              <div class="dropdown-messages-box">
                <div class="text-center">
                  <strong>{{ userName }}</strong> <br>
                  {{ userEmail }}<br>
                </div>
              </div>
            </li>
            <li>
              <span class="divider" />
              <div class="text-center link-block">
                <a
                  href="#"
                  @click.prevent="openChangePassword"
                >
                  <i class="fa fa-angle-right" />
                  <strong>{{ t('USER.CHANGE_PASSWORD') }}</strong>
                </a>
              </div>
            </li>
          </ul>
        </li>
        <li>
          <a
            href="#"
            @click.prevent="logout"
          >
            <i class="fa fa-sign-out" /> {{ t('LOGOUT') }}
          </a>
        </li>
      </ul>
    </nav>
    <ChangePasswordModal
      v-if="showPwdModal"
      @close="showPwdModal = false"
    />
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useUserStore } from '@/stores/user';
import { useWebMessageStore } from '@/stores/webmessage';
import { useFullscreen } from '@/composables/useFullscreen';
import { logout } from '@/composables/useAuth';
import { formatDateTime } from '@/utils/date';
import ChangePasswordModal from '@/components/ChangePasswordModal.vue';

// Top navbar ported from myems-admin/views/common/topnavbar.html:
// fullscreen toggle, webmessagesnew alarm badge + preview dropdown
// (first 5 unread messages), user dropdown with change-password dialog,
// logout. Note: the legacy admin has no language dropdown here
// (login page only), so none is added, keeping behavior parity.

const props = defineProps({
  title: {
    type: String,
    default: ''
  }
});

defineEmits(['toggle-sidebar']);

const { t } = useI18n();
const userStore = useUserStore();
const webMessageStore = useWebMessageStore();
const { isFullscreen, toggle: toggleFullscreen } = useFullscreen();

const alarmOpen = ref(false);
const userOpen = ref(false);
const showPwdModal = ref(false);
const alarmRef = ref(null);
const userRef = ref(null);

const displayTitle = computed(() =>
  props.title && props.title.includes('.') ? t(props.title) : props.title
);
const userName = computed(() => userStore.displayName);
const userEmail = computed(() =>
  userStore.currentUser ? userStore.currentUser.email : ''
);
// legacy shows webmessages.slice(0,5)
const alarmPreview = computed(() => webMessageStore.messages.slice(0, 5));

function openChangePassword() {
  userOpen.value = false;
  showPwdModal.value = true;
}

// auto-close="outsideClick" equivalent
function onDocumentClick(event) {
  if (alarmRef.value && !alarmRef.value.contains(event.target)) {
    alarmOpen.value = false;
  }
  if (userRef.value && !userRef.value.contains(event.target)) {
    userOpen.value = false;
  }
}

onMounted(() => {
  document.addEventListener('click', onDocumentClick);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick);
});
</script>

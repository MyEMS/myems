<template>
  <div class="wrapper wrapper-content animated fadeInRight">
    <div class="row">
      <div class="col-lg-12">
        <div class="tabs-container">
          <ul class="nav nav-tabs">
            <li
              v-for="tab in tabs"
              :key="tab.key"
              :class="{ active: activeTab === tab.key }"
            >
              <a
                href="#"
                @click.prevent="activate(tab.key)"
              >{{ t(tab.labelKey) }}</a>
            </li>
          </ul>
          <div class="tab-content">
            <div
              v-if="visited.list"
              v-show="activeTab === 'list'"
              class="tab-pane"
              :class="{ active: activeTab === 'list' }"
            >
              <UserListTab :version="listVersion" />
            </div>
            <div
              v-if="visited.newuser"
              v-show="activeTab === 'newuser'"
              class="tab-pane"
              :class="{ active: activeTab === 'newuser' }"
            >
              <NewUserListTab @changed="onNewUserChanged" />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import UserListTab from './tabs/UserListTab.vue';
import NewUserListTab from './tabs/NewUserListTab.vue';

// "User" page (menu item /users/user), a port of views/users/user/user.html +
// UserMasterController. Two tabs: the user list and the new user (approval)
// list. The master controller only relayed one broadcast
// (handleEmitNewUserChanged -> handleBroadcastNewUserChanged -> the user list
// reloads), so approving a new user bumps a single version ref that the user
// list tab watches.

const { t } = useI18n();

const tabs = [
  { key: 'list', labelKey: 'USER.USER_LIST' },
  { key: 'newuser', labelKey: 'USER.NEW_USER_LIST' }
];

const activeTab = ref('list');
const visited = reactive({
  list: true,
  newuser: false
});
const listVersion = ref(0);

function activate(key) {
  activeTab.value = key;
  visited[key] = true;
}

function onNewUserChanged() {
  listVersion.value += 1;
}
</script>

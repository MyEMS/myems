<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.MENU_DESCRIPTION')"
      :more-text="t('SETTING.MENU_DESCRIPTION_MORE')"
    />
    <div class="row">
      <!-- Left: menu hierarchy tree (replaces the legacy jstree) -->
      <div class="col-lg-3">
        <div class="panel panel-info">
          <div class="panel-heading">
            {{ t('SETTING.SELECT_MENU') }}
          </div>
          <div
            class="panel-body"
            style="overflow: auto; max-height: 700px"
          >
            <MenuTree
              :menus="menus"
              :selected-id="selectedId"
              @select="onSelect"
            />
          </div>
        </div>
      </div>
      <!-- Right: selected menu + its children -->
      <div class="col-lg-9">
        <div class="panel panel-info">
          <div class="panel-heading">
            {{ t('SETTING.CURRENT_SELECTED_MENU') }}
          </div>
          <div class="panel-body">
            <DataTable
              :columns="columns"
              :rows="currentRows"
            >
              <template #cell-is_hidden="{ row }">
                {{ t(row.is_hidden ? 'SETTING.YES' : 'SETTING.NO') }}
              </template>
              <template #cell-action="{ row }">
                <a
                  v-write
                  class="btn btn-primary btn-rounded btn-xs"
                  href="#"
                  @click.prevent="editMenu(row._raw)"
                >{{ t('SETTING.EDIT') }}</a>
              </template>
            </DataTable>
          </div>
        </div>
        <div class="panel panel-info">
          <div class="panel-heading">
            {{ t('SETTING.CHILD_MENUS') }}
          </div>
          <div class="panel-body">
            <DataTable
              :columns="columns"
              :rows="childRows"
            >
              <template #cell-is_hidden="{ row }">
                {{ t(row.is_hidden ? 'SETTING.YES' : 'SETTING.NO') }}
              </template>
              <template #cell-action="{ row }">
                <a
                  v-write
                  class="btn btn-primary btn-rounded btn-xs"
                  href="#"
                  @click.prevent="editMenu(row._raw)"
                >{{ t('SETTING.EDIT') }}</a>
              </template>
            </DataTable>
          </div>
        </div>
      </div>
    </div>

    <MenuModal
      v-if="editing"
      :menu="editing"
      @save="onModalSave"
      @cancel="editing = null"
    />
  </div>
</template>

<script setup>
import { notifyLoadError } from '@/utils/listLoad';
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';
import DataTable from '@/components/DataTable.vue';
import MenuTree from '@/components/MenuTree.vue';
import MenuModal from '@/components/modals/MenuModal.vue';
import { useToaster } from '@/composables/useToaster';
import { listMenus, getMenuChildren, updateMenu } from '@/api/menu';

// Menu list tab, a port of menu.html (the single uib-tab) + MenuController.
// Left tree (MenuTree) is built from the flat GET /menus list by parent_menu_id;
// selecting a node calls GET /menus/{id}/children and fills the "current"
// single-row table plus the "child menus" table. Edit opens MenuModal and PUTs
// the toggled visibility (PUT /menus/{id}); on success the tree is reloaded and
// the current selection's children refreshed (legacy refreshMenuTree).
// menu.name is an i18n key: it is translated for display with a raw fallback
// (legacy $translate.instant(menu.name) || menu.name).

const { t, te } = useI18n();
const toaster = useToaster();

const menus = ref([]);
const selectedId = ref(null);
const currentMenu = ref(null);
const currentMenuChildren = ref([]);
const editing = ref(null);

function dn(key) {
  return key != null && te(key) ? t(key) : key;
}

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  { key: 'parentName', label: t('SETTING.PARENT_MENU') },
  { key: 'is_hidden', label: t('SETTING.IS_HIDDEN') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

// Map an API menu (current or child) to a display row, keeping the raw object
// so the edit dialog receives the untranslated name/id/is_hidden.
function toRow(m) {
  return {
    id: m.id,
    name: dn(m.name),
    parentName: m.parent_menu ? dn(m.parent_menu.name) : '',
    is_hidden: Boolean(m.is_hidden),
    _raw: m
  };
}

const currentRows = computed(() =>
  currentMenu.value && currentMenu.value.id != null ? [toRow(currentMenu.value)] : []
);
const childRows = computed(() => currentMenuChildren.value.map(toRow));

function loadChildren(menuId) {
  getMenuChildren(menuId)
    .then((response) => {
      if (response.status === 200) {
        currentMenu.value = response.data.current;
        currentMenuChildren.value = response.data.children || [];
      } else {
        currentMenu.value = null;
        currentMenuChildren.value = [];
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onSelect(menuId) {
  selectedId.value = menuId;
  loadChildren(menuId);
}

function loadMenus() {
  listMenus()
    .then((response) => {
      menus.value = response.status === 200 ? response.data : [];
      // Mirror the legacy jstree "ready" selection: show the first menu so the
      // right-hand panels are populated on first load.
      if (menus.value.length) {
        const keep =
          selectedId.value != null &&
          menus.value.some((m) => m.id === selectedId.value)
            ? selectedId.value
            : menus.value[0].id;
        onSelect(keep);
      } else {
        selectedId.value = null;
        currentMenu.value = null;
        currentMenuChildren.value = [];
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function editMenu(menu) {
  editing.value = menu;
}

function onModalSave(menu) {
  editing.value = null;
  const template = t('COMMON.MENU');
  updateMenu(menu)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_UPDATE_BODY', { template }),
        showCloseButton: true
      });
      loadMenus();
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t('TOASTER.ERROR_UPDATE_BODY', { template }),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}

onMounted(() => {
  loadMenus();
});
</script>

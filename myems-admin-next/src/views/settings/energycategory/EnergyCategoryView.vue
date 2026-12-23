<template>
  <div class="wrapper wrapper-content animated fadeInRight">
    <div class="row">
      <div class="col-lg-12">
        <div class="tabs-container">
          <ul class="nav nav-tabs">
            <li :class="{ active: activeTab === 'category' }">
              <a
                href="#"
                @click.prevent="activeTab = 'category'"
              >{{ t('SETTING.CATEGORY') }}</a>
            </li>
            <li :class="{ active: activeTab === 'item' }">
              <a
                href="#"
                @click.prevent="activeTab = 'item'"
              >{{ t('SETTING.ENERGY_ITEM') }}</a>
            </li>
          </ul>
          <div class="tab-content">
            <div
              v-show="activeTab === 'category'"
              class="tab-pane"
              :class="{ active: activeTab === 'category' }"
            >
              <EnergyCategoryTab
                :categories="categories"
                @changed="loadCategories"
              />
            </div>
            <div
              v-show="activeTab === 'item'"
              class="tab-pane"
              :class="{ active: activeTab === 'item' }"
            >
              <EnergyItemTab :categories="categories" />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import EnergyCategoryTab from './tabs/EnergyCategoryTab.vue';
import EnergyItemTab from './tabs/EnergyItemTab.vue';
import { listCategories } from '@/api/category';
import { notifyLoadError } from '@/utils/listLoad';

// "Energy Category" page (menu item /settings/energycategory), a port of
// views/settings/category/category.html + EnergyCategoryMasterController.
// Both tabs are rendered together (v-show) like the legacy uib-tabset, so
// the item tab keeps its list when switching tabs. The categories array is
// the shared state (legacy $rootScope-inherited $scope.categories): the
// category tab emits "changed" after CRUD, reproducing the legacy
// handleEmitEnergyCategoryChanged broadcast that refreshed the item tab's
// category dropdown.

const { t } = useI18n();

const activeTab = ref('category');
const categories = ref([]);

function loadCategories() {
  listCategories()
    .then((response) => {
      categories.value = response.data;
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

onMounted(() => {
  loadCategories();
});
</script>

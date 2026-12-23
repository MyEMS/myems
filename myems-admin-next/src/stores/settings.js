import { defineStore } from 'pinia';
import { listCategories } from '@/api/category';
import { listTariffs } from '@/api/tariff';
import { listEmissionFactors } from '@/api/emissionfactor';
import { listCostCenters } from '@/api/costcenter';
import { notifyLoadError } from '@/utils/listLoad';

/**
 * Shared settings lists (plan section 13.2): replaces the legacy per-page
 * reload + $emit/$on broadcast combination (handleEmitTariffChanged,
 * handleEmitEmissionFactorChanged, handleEmitCostCenterChanged).
 * Each page calls the matching action after a successful CRUD; the tariff /
 * emission factor modals read categories from here, and the cost center
 * binding tabs read the source lists from here.
 */
export const useSettingsStore = defineStore('settings', {
  state: () => ({
    categories: [],
    tariffs: [],
    emissionfactors: [],
    costcenters: []
  }),
  actions: {
    async loadCategories() {
      try {
        const response = await listCategories();
        this.categories = response.status === 200 ? response.data : [];
      } catch (err) {
        notifyLoadError(err);
      }
    },
    async loadTariffs() {
      try {
        const response = await listTariffs();
        this.tariffs = response.status === 200 ? response.data : [];
      } catch (err) {
        notifyLoadError(err);
      }
    },
    async loadEmissionFactors() {
      try {
        const response = await listEmissionFactors();
        this.emissionfactors = response.status === 200 ? response.data : [];
      } catch (err) {
        notifyLoadError(err);
      }
    },
    async loadCostCenters() {
      try {
        const response = await listCostCenters();
        this.costcenters = response.status === 200 ? response.data : [];
      } catch (err) {
        notifyLoadError(err);
      }
    }
  }
});

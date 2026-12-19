import { createRouter, createWebHistory } from 'vue-router';
import { setupGuards } from './guards';
import { menuGroups } from '@/menu/config';

const PlaceholderView = () => import('@/views/placeholder/PlaceholderView.vue');

/**
 * Real view overrides by menu path (phase 2 onwards).
 * Entries here replace PlaceholderView for specific menu leaves while the
 * rest of the 43 routes stay placeholders. Values must stay lazy (arrow
 * + dynamic import) so they are split out of the first-screen chunk.
 */
const viewsMap = {
  // M6: energy category + energy item (plan section 12, legacy state settings.category)
  '/settings/category': () => import('@/views/settings/energycategory/EnergyCategoryView.vue'),
  // M7: energy tariff (plan section 13, legacy state settings.tariff)
  '/settings/tariff': () => import('@/views/settings/tariff/TariffView.vue'),
  // M7: emission factor + cost center (plan section 13)
  '/settings/emissionfactor': () => import('@/views/settings/emissionfactor/EmissionFactorView.vue'),
  '/settings/costcenter': () => import('@/views/settings/costcenter/CostCenterView.vue'),
  // M7: contact + gateway (plan section 13)
  '/settings/contact': () => import('@/views/settings/contact/ContactView.vue'),
  '/settings/gateway': () => import('@/views/settings/gateway/GatewayView.vue'),
  // M8: protocol + data source (plan section 8)
  '/settings/protocol': () => import('@/views/settings/protocol/ProtocolView.vue'),
  '/settings/datasource': () => import('@/views/settings/datasource/DataSourceView.vue'),
  // M9: meter family (plan section 8, three-phase core resources)
  '/settings/meter': () => import('@/views/settings/meter/MeterView.vue'),
  // M10: sensor + equipment (plan section 8, three-phase core resources)
  '/settings/sensor': () => import('@/views/settings/sensor/SensorView.vue'),
  '/settings/equipment': () => import('@/views/settings/equipment/EquipmentView.vue'),
  // M11: combined equipment (plan section 8, three-phase core resources)
  '/settings/combinedequipment': () => import('@/views/settings/combinedequipment/CombinedEquipmentView.vue'),
  // M12: space (plan section 8, three-phase core resources)
  '/settings/space': () => import('@/views/settings/space/SpaceView.vue'),
  // M13: tenant (plan section 8, three-phase core resources)
  '/settings/tenant': () => import('@/views/settings/tenant/TenantView.vue'),
  // M14: store (plan section 8, three-phase core resources)
  '/settings/store': () => import('@/views/settings/store/StoreView.vue'),
  // M15: shopfloor (plan section 8, three-phase core resources)
  '/settings/shopfloor': () => import('@/views/settings/shopfloor/ShopfloorView.vue'),
  // M16: energy flow diagram (plan section 8, three-phase core resources)
  '/settings/energyflowdiagram': () => import('@/views/settings/energyflowdiagram/EnergyFlowDiagramView.vue'),
  // M17: svg (plan section 8, three-phase core resources)
  '/settings/svg': () => import('@/views/settings/svg/SvgView.vue'),
  // M18: distributionsystem (plan section 8, three-phase core resources)
  '/settings/distributionsystem': () => import('@/views/settings/distributionsystem/DistributionSystemView.vue'),
  // M19: menu (plan section 8, settings core resources)
  '/settings/menu': () => import('@/views/settings/menu/MenuView.vue'),
  // M20: knowledgefile (plan section 8, settings core resources)
  '/settings/knowledgefile': () => import('@/views/settings/knowledgefile/KnowledgeFileView.vue'),
  // M21: workingcalendar (plan section 8, settings core resources)
  '/settings/workingcalendar': () => import('@/views/settings/workingcalendar/WorkingCalendarView.vue'),
  // M22: user (users group)
  '/users/user': () => import('@/views/users/user/UserView.vue'),
  // M23: privilege (users group)
  '/users/privilege': () => import('@/views/users/privilege/PrivilegeView.vue'),
  // M24: api key (users group)
  '/users/apikey': () => import('@/views/users/apikey/ApiKeyView.vue'),
  '/users/log': () => import('@/views/users/log/LogView.vue'),
  // M26: command (advanced settings group, url lives under /settings/*)
  '/settings/command': () => import('@/views/settings/command/CommandView.vue'),
  // M27: control mode (advanced settings group, url lives under /settings/*)
  '/settings/controlmode': () => import('@/views/settings/controlmode/ControlModeView.vue'),
  // M28: IoT SIM card (advanced settings group, url lives under /settings/*)
  '/settings/iotsimcard': () => import('@/views/settings/iotsimcard/IoTSIMCardView.vue'),
  // M29: microgrid (advanced settings group, url lives under /settings/*)
  '/settings/microgrid': () => import('@/views/settings/microgrid/MicrogridView.vue'),
  // M30: virtual power plant (advanced settings group, url lives under /settings/*)
  '/settings/virtualpowerplant': () => import('@/views/settings/virtualpowerplant/VirtualPowerPlantView.vue'),
  // M31: energy storage power station (advanced settings group, url under /settings/*)
  '/settings/energystoragepowerstation': () => import('@/views/settings/energystoragepowerstation/EnergyStoragePowerStationView.vue'),
  // M32: wind farm (advanced settings group, url lives under /settings/*)
  '/settings/windfarm': () => import('@/views/settings/windfarm/WindFarmView.vue'),
  // M33: email server (advanced settings group, url lives under /settings/*)
  '/settings/emailserver': () => import('@/views/settings/emailserver/EmailServerView.vue'),
  // M34: advanced report (advanced settings group, url lives under /settings/*)
  '/settings/advancedreport': () => import('@/views/settings/advancedreport/AdvancedReportView.vue'),
  // M35: energy plan file (advanced settings group, url lives under /settings/*)
  '/settings/energyplanfile': () => import('@/views/settings/energyplanfile/EnergyPlanFileView.vue'),
  // M36: FDD rule (fault detection & diagnosis group, first ported page)
  '/fdd/rule': () => import('@/views/fdd/rule/RuleView.vue'),
  // M37: FDD text message alarms (fault detection & diagnosis group)
  '/fdd/textmessage': () => import('@/views/fdd/textmessage/TextMessageView.vue'),
  // M38: FDD email message alarms (fault detection & diagnosis group)
  '/fdd/emailmessage': () => import('@/views/fdd/emailmessage/EmailMessageView.vue'),
  // M39: FDD web message alarms (fault detection & diagnosis group)
  '/fdd/webmessage': () => import('@/views/fdd/webmessage/WebMessageView.vue'),
  // M40: FDD wechat message alarms (last page of the fdd group)
  '/fdd/wechatmessage': () => import('@/views/fdd/wechatmessage/WechatMessageView.vue'),
  // M41: photovoltaic power station (advanced settings group)
  '/settings/photovoltaicpowerstation': () => import('@/views/settings/photovoltaicpowerstation/PhotovoltaicPowerStationView.vue'),
  // M42: energy storage container (last page of the advanced settings group)
  '/settings/energystoragecontainer': () => import('@/views/settings/energystoragecontainer/EnergyStorageContainerView.vue')
};

/**
 * Route table.
 * One lazy child is generated per menu leaf (43 entries, single source of
 * truth: src/menu/config.js), rendering PlaceholderView unless the path is
 * listed in viewsMap. meta.titleKey drives the top navbar title, mirroring
 * the legacy pageTitle data.
 */
const menuRoutes = menuGroups.flatMap((group) =>
  group.children.map((item) => ({
    // advanced group leaves live under /settings/* like settings (legacy urls)
    path: item.path,
    name: item.path.replace(/^\//, '').replace(/\//g, '-'),
    component: viewsMap[item.path] || PlaceholderView,
    meta: { requiresAuth: true, titleKey: item.titleKey }
  }))
);

const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/login/LoginView.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/',
    component: () => import('@/layouts/AdminLayout.vue'),
    children: [
      { path: '', redirect: '/settings/space' },
      ...menuRoutes
    ]
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/'
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

setupGuards(router);

export default router;

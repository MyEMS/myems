/**
 * Static menu tree, the single source of truth for the sidebar and routes.
 * Entries/order/icons/titleKeys are a 1:1 port of
 * myems-admin/views/common/navigation.html (4 groups, 43 leaves).
 *
 * The Settings group and the Advanced group both live under /settings/*, but
 * AppSidebar expands a group only when the current route matches one of that
 * group's own children paths (not the activeState prefix), so the two groups
 * stay independent: an Advanced leaf does not expand the Settings group.
 * activeState is kept only as coarse metadata and is no longer used by the
 * sidebar active/open logic.
 */
export const menuGroups = [
  {
    key: 'settings',
    icon: 'fa fa-gears',
    titleKey: 'MENU.SETTINGS.SETTINGS',
    activeState: 'settings',
    children: [
      { path: '/settings/category', titleKey: 'MENU.SETTINGS.CATEGORY' },
      { path: '/settings/tariff', titleKey: 'MENU.SETTINGS.TARIFF' },
      { path: '/settings/emissionfactor', titleKey: 'MENU.SETTINGS.EMISSION_FACTOR' },
      { path: '/settings/costcenter', titleKey: 'MENU.SETTINGS.COSTCENTER' },
      { path: '/settings/contact', titleKey: 'MENU.SETTINGS.CONTACT' },
      { path: '/settings/gateway', titleKey: 'MENU.SETTINGS.GATEWAY' },
      { path: '/settings/protocol', titleKey: 'MENU.SETTINGS.PROTOCOL' },
      { path: '/settings/datasource', titleKey: 'MENU.SETTINGS.DATASOURCE' },
      { path: '/settings/meter', titleKey: 'MENU.SETTINGS.METER' },
      { path: '/settings/sensor', titleKey: 'MENU.SETTINGS.SENSOR' },
      { path: '/settings/equipment', titleKey: 'MENU.SETTINGS.EQUIPMENT' },
      { path: '/settings/combinedequipment', titleKey: 'MENU.SETTINGS.COMBINED_EQUIPMENT' },
      { path: '/settings/space', titleKey: 'MENU.SETTINGS.SPACE' },
      { path: '/settings/tenant', titleKey: 'MENU.SETTINGS.TENANT' },
      { path: '/settings/store', titleKey: 'MENU.SETTINGS.STORE' },
      { path: '/settings/shopfloor', titleKey: 'MENU.SETTINGS.SHOPFLOOR' },
      { path: '/settings/energyflowdiagram', titleKey: 'MENU.SETTINGS.ENERGY_FLOW_DIAGRAM' },
      { path: '/settings/svg', titleKey: 'MENU.SETTINGS.SVG' },
      { path: '/settings/distributionsystem', titleKey: 'MENU.SETTINGS.DISTRIBUTION_SYSTEM' },
      { path: '/settings/menu', titleKey: 'MENU.SETTINGS.MENU' },
      { path: '/settings/knowledgefile', titleKey: 'MENU.SETTINGS.KNOWLEDGEFILE' },
      {
        path: '/settings/workingcalendar',
        titleKey: 'MENU.SETTINGS.WORKING_CALENDAR'
      }
    ]
  },
  {
    key: 'users',
    icon: 'fa fa-user',
    titleKey: 'MENU.USERSETTING.USERSETTING',
    activeState: 'users',
    children: [
      { path: '/users/user', titleKey: 'MENU.USERSETTING.USER' },
      { path: '/users/privilege', titleKey: 'MENU.USERSETTING.PRIVILEGE' },
      { path: '/users/apikey', titleKey: 'MENU.USERSETTING.API_KEY' },
      { path: '/users/log', titleKey: 'MENU.USERSETTING.LOG' }
    ]
  },
  {
    key: 'advanced',
    icon: 'fa fa-gears',
    titleKey: 'MENU.SETTINGS.ADVANCED',
    activeState: 'settings',
    children: [
      { path: '/settings/command', titleKey: 'MENU.SETTINGS.COMMAND' },
      { path: '/settings/controlmode', titleKey: 'MENU.SETTINGS.CONTROL_MODE' },
      { path: '/settings/iotsimcard', titleKey: 'MENU.SETTINGS.IOTSIMCARD' },
      { path: '/settings/microgrid', titleKey: 'MENU.SETTINGS.MICROGRID' },
      { path: '/settings/virtualpowerplant', titleKey: 'MENU.SETTINGS.VIRTUAL_POWER_PLANT' },
      {
        path: '/settings/energystoragecontainer',
        titleKey: 'MENU.SETTINGS.ENERGY_STORAGE_CONTAINER'
      },
      {
        path: '/settings/energystoragepowerstation',
        titleKey: 'MENU.SETTINGS.ENERGY_STORAGE_POWER_STATION'
      },
      {
        path: '/settings/photovoltaicpowerstation',
        titleKey: 'MENU.SETTINGS.PHOTOVOLTAIC_POWER_STATION'
      },
      { path: '/settings/windfarm', titleKey: 'MENU.SETTINGS.WIND_FARM' },
      { path: '/settings/emailserver', titleKey: 'MENU.SETTINGS.EMAIL_SERVER' },
      { path: '/settings/advancedreport', titleKey: 'MENU.SETTINGS.ADVANCED_REPORT' },
      { path: '/settings/energyplanfile', titleKey: 'MENU.SETTINGS.ENERGY_PLAN_FILE' }
    ]
  },
  {
    key: 'fdd',
    icon: 'fa fa-bell-o',
    titleKey: 'MENU.FDD.FDD',
    activeState: 'fdd',
    children: [
      { path: '/fdd/rule', titleKey: 'MENU.FDD.RULE' },
      { path: '/fdd/textmessage', titleKey: 'MENU.FDD.MESSAGEALARM' },
      { path: '/fdd/emailmessage', titleKey: 'MENU.FDD.EMAILALARM' },
      { path: '/fdd/webmessage', titleKey: 'MENU.FDD.WEBALARM' },
      { path: '/fdd/wechatmessage', titleKey: 'MENU.FDD.WECHATALARM' }
    ]
  }
];

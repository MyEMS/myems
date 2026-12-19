/**
 * Configuration for the three photovoltaic power station sub-device tabs (M41).
 *
 * Every legacy sub-device tab (photovoltaicpowerstationgrid.controller.js and
 * friends) follows the same shape as the microgrid ones (M29): a station
 * selector, a table, an add button that appears after a station is selected,
 * and edit / bind point / delete row actions. Only the table columns, the
 * dialog fields and the i18n keys differ, so PVPSSubDeviceTab.vue +
 * PhotovoltaicPowerStationSubDeviceModal.vue are generic and driven by the
 * configs below.
 *
 * Field types:
 *  - text   -> required text input
 *  - number -> required number input (no legacy min/max, unit in the label)
 *  - point  -> select over the station data source points (submitted as
 *              {key}_id); optional fields are allow-clear and omitted from the
 *              payload when empty
 *  - meter  -> required select over all meters (submitted as {key}_id)
 *
 * The grid / load dialogs carry 16 optional metering points each and the
 * invertor dialog 84 (field order kept verbatim from the legacy model html
 * files). NOTE the legacy invertor dialog references
 * PHOTOVOLTAIC_POWER_STATION.GENERATION_METER / INPUT_MODEL /
 * INPUT_SERIAL_NUMBER, which the legacy translations never defined (the raw
 * keys render as-is); the port keeps the references.
 */

// the 16 optional metering points shared by the grid and load dialogs, in
// legacy field order
const meteringPoints = [
  { key: 'total_active_power_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.TOTAL_ACTIVE_POWER_POINT' },
  { key: 'active_power_a_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.ACTIVE_POWER_A_POINT' },
  { key: 'active_power_b_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.ACTIVE_POWER_B_POINT' },
  { key: 'active_power_c_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.ACTIVE_POWER_C_POINT' },
  { key: 'total_reactive_power_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.TOTAL_REACTIVE_POWER_POINT' },
  { key: 'reactive_power_a_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.REACTIVE_POWER_A_POINT' },
  { key: 'reactive_power_b_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.REACTIVE_POWER_B_POINT' },
  { key: 'reactive_power_c_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.REACTIVE_POWER_C_POINT' },
  { key: 'total_apparent_power_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.TOTAL_APPARENT_POWER_POINT' },
  { key: 'apparent_power_a_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.APPARENT_POWER_A_POINT' },
  { key: 'apparent_power_b_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.APPARENT_POWER_B_POINT' },
  { key: 'apparent_power_c_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.APPARENT_POWER_C_POINT' },
  { key: 'total_power_factor_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.TOTAL_POWER_FACTOR_POINT' },
  { key: 'active_energy_import_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.ACTIVE_ENERGY_IMPORT_POINT' },
  { key: 'active_energy_export_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.ACTIVE_ENERGY_EXPORT_POINT' },
  { key: 'active_energy_net_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.ACTIVE_ENERGY_NET_POINT' }
];

// the 7 optional electrical measurement points of the invertor dialog
const invertorMeasurePoints = [
  { key: 'today_energy_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.TODAY_ENERGY' },
  { key: 'efficiency_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.EFFICIENCY' },
  { key: 'temperature_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.TEMPERATURE' },
  { key: 'power_factor_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.POWER_FACTOR' },
  { key: 'active_power_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.ACTIVE_POWER' },
  { key: 'reactive_power_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.REACTIVE_POWER' },
  { key: 'frequency_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.FREQUENCY' }
];

// the 9 voltage/current points of the invertor dialog
const invertorUibPoints = [
  { key: 'uab_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.UAB' },
  { key: 'ubc_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.UBC' },
  { key: 'uca_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.UCA' },
  { key: 'ua_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.UA' },
  { key: 'ub_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.UB' },
  { key: 'uc_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.UC' },
  { key: 'ia_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.IA' },
  { key: 'ib_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.IB' },
  { key: 'ic_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.IC' }
];

// the 28 x (voltage, current) string points of the invertor dialog (pv1_u .. pv28_i)
const invertorPvPoints = [];
for (let i = 1; i <= 28; i += 1) {
  invertorPvPoints.push({
    key: 'pv' + i + '_u_point',
    type: 'point',
    optional: true,
    labelKey: 'PHOTOVOLTAIC_POWER_STATION.PV' + i + '_U'
  });
  invertorPvPoints.push({
    key: 'pv' + i + '_i_point',
    type: 'point',
    optional: true,
    labelKey: 'PHOTOVOLTAIC_POWER_STATION.PV' + i + '_I'
  });
}

// the mppt total / power plus the 10 mppt energy points of the invertor dialog
const invertorMpptPoints = [
  { key: 'mppt_total_energy_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.MPPT_TOTAL_ENERGY' },
  { key: 'mppt_power_point', type: 'point', optional: true, labelKey: 'PHOTOVOLTAIC_POWER_STATION.MPPT_POWER' }
];
for (let i = 1; i <= 10; i += 1) {
  invertorMpptPoints.push({
    key: 'mppt_' + i + '_energy_point',
    type: 'point',
    optional: true,
    labelKey: 'PHOTOVOLTAIC_POWER_STATION.MPPT_' + i + '_ENERGY'
  });
}

export const subDeviceTypes = {
  invertor: {
    segment: 'invertors',
    tabTitleKey: 'PHOTOVOLTAIC_POWER_STATION.INVERTOR',
    nSKey: 'PHOTOVOLTAIC_POWER_STATION.N_S_INVERTOR',
    addKey: 'PHOTOVOLTAIC_POWER_STATION.ADD_INVERTOR',
    editKey: 'PHOTOVOLTAIC_POWER_STATION.EDIT_INVERTOR',
    toasterTemplateKey: 'PHOTOVOLTAIC_POWER_STATION.INVERTOR',
    columns: [
      { key: 'name', labelKey: 'PHOTOVOLTAIC_POWER_STATION.INVERTOR' },
      { key: 'model', labelKey: 'PHOTOVOLTAIC_POWER_STATION.MODEL' },
      { key: 'serial_number', labelKey: 'PHOTOVOLTAIC_POWER_STATION.SERIAL_NUMBER' }
    ],
    fields: [
      {
        key: 'name',
        type: 'text',
        labelKey: 'SETTING.NAME',
        errKey: 'SETTING.INPUT_NAME'
      },
      {
        key: 'model',
        type: 'text',
        labelKey: 'PHOTOVOLTAIC_POWER_STATION.MODEL',
        errKey: 'PHOTOVOLTAIC_POWER_STATION.INPUT_MODEL'
      },
      {
        key: 'serial_number',
        type: 'text',
        labelKey: 'PHOTOVOLTAIC_POWER_STATION.SERIAL_NUMBER',
        errKey: 'PHOTOVOLTAIC_POWER_STATION.INPUT_SERIAL_NUMBER'
      },
      {
        key: 'invertor_state_point',
        type: 'point',
        labelKey: 'PHOTOVOLTAIC_POWER_STATION.INVERTOR_STATE'
      },
      {
        key: 'communication_state_point',
        type: 'point',
        labelKey: 'PHOTOVOLTAIC_POWER_STATION.COMMUNICATION_STATE'
      },
      {
        key: 'total_energy_point',
        type: 'point',
        labelKey: 'PHOTOVOLTAIC_POWER_STATION.TOTAL_ENERGY'
      },
      {
        key: 'generation_meter',
        type: 'meter',
        labelKey: 'PHOTOVOLTAIC_POWER_STATION.GENERATION_METER'
      },
      ...invertorMeasurePoints,
      ...invertorUibPoints,
      ...invertorPvPoints,
      ...invertorMpptPoints
    ]
  },
  grid: {
    segment: 'grids',
    tabTitleKey: 'PHOTOVOLTAIC_POWER_STATION.GRID',
    nSKey: 'PHOTOVOLTAIC_POWER_STATION.N_S_GRID',
    addKey: 'PHOTOVOLTAIC_POWER_STATION.ADD_GRID',
    editKey: 'PHOTOVOLTAIC_POWER_STATION.EDIT_GRID',
    toasterTemplateKey: 'PHOTOVOLTAIC_POWER_STATION.GRID',
    columns: [
      { key: 'name', labelKey: 'PHOTOVOLTAIC_POWER_STATION.GRID_NAME' },
      { key: 'power_point', labelKey: 'PHOTOVOLTAIC_POWER_STATION.POWER_POINT', ref: true },
      { key: 'buy_meter', labelKey: 'PHOTOVOLTAIC_POWER_STATION.BUY_METER', ref: true },
      { key: 'sell_meter', labelKey: 'PHOTOVOLTAIC_POWER_STATION.SELL_METER', ref: true },
      { key: 'capacity', labelKey: 'PHOTOVOLTAIC_POWER_STATION.CAPACITY', unit: '(kW)' }
    ],
    fields: [
      {
        key: 'name',
        type: 'text',
        labelKey: 'PHOTOVOLTAIC_POWER_STATION.GRID_NAME',
        errKey: 'PHOTOVOLTAIC_POWER_STATION.INPUT_GRID_NAME'
      },
      { key: 'power_point', type: 'point', labelKey: 'PHOTOVOLTAIC_POWER_STATION.POWER_POINT' },
      { key: 'buy_meter', type: 'meter', labelKey: 'PHOTOVOLTAIC_POWER_STATION.BUY_METER' },
      { key: 'sell_meter', type: 'meter', labelKey: 'PHOTOVOLTAIC_POWER_STATION.SELL_METER' },
      {
        key: 'capacity',
        type: 'number',
        labelKey: 'PHOTOVOLTAIC_POWER_STATION.CAPACITY',
        unit: '(kW)',
        errKey: 'PHOTOVOLTAIC_POWER_STATION.INPUT_CAPACITY'
      },
      ...meteringPoints
    ]
  },
  load: {
    segment: 'loads',
    tabTitleKey: 'PHOTOVOLTAIC_POWER_STATION.LOAD',
    nSKey: 'PHOTOVOLTAIC_POWER_STATION.N_S_LOAD',
    addKey: 'PHOTOVOLTAIC_POWER_STATION.ADD_LOAD',
    editKey: 'PHOTOVOLTAIC_POWER_STATION.EDIT_LOAD',
    toasterTemplateKey: 'PHOTOVOLTAIC_POWER_STATION.LOAD',
    columns: [
      { key: 'name', labelKey: 'PHOTOVOLTAIC_POWER_STATION.LOAD_NAME' },
      { key: 'power_point', labelKey: 'PHOTOVOLTAIC_POWER_STATION.POWER_POINT', ref: true },
      { key: 'meter', labelKey: 'PHOTOVOLTAIC_POWER_STATION.METER', ref: true },
      { key: 'rated_input_power', labelKey: 'PHOTOVOLTAIC_POWER_STATION.RATED_INPUT_POWER', unit: '(kW)' }
    ],
    fields: [
      {
        key: 'name',
        type: 'text',
        labelKey: 'PHOTOVOLTAIC_POWER_STATION.LOAD_NAME',
        errKey: 'PHOTOVOLTAIC_POWER_STATION.INPUT_LOAD_NAME'
      },
      { key: 'power_point', type: 'point', labelKey: 'PHOTOVOLTAIC_POWER_STATION.POWER_POINT' },
      { key: 'meter', type: 'meter', labelKey: 'PHOTOVOLTAIC_POWER_STATION.METER' },
      {
        key: 'rated_input_power',
        type: 'number',
        labelKey: 'PHOTOVOLTAIC_POWER_STATION.RATED_INPUT_POWER',
        unit: '(kW)',
        errKey: 'PHOTOVOLTAIC_POWER_STATION.INPUT_CAPACITY'
      },
      ...meteringPoints
    ]
  }
};

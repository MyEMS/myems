/**
 * Configuration for the eight microgrid sub-device tabs (M29).
 *
 * Every legacy sub-device tab (microgridbattery.controller.js and friends)
 * follows the same shape: a microgrid selector, a table, an add button that
 * appears after a microgrid is selected, and edit / bind point / delete row
 * actions. Only the table columns, the dialog fields and the i18n keys differ,
 * so SubDeviceTab.vue + MicrogridSubDeviceModal.vue are generic and driven by
 * the configs below.
 *
 * Field types:
 *  - text   -> required text input
 *  - number -> required number input (legacy min 0 / max 999999 on every
 *              sub-device number, unit suffix in the label)
 *  - point  -> required select over the microgrid data source points
 *              (submitted as {key}_id)
 *  - meter  -> required select over all meters (submitted as {key}_id)
 */
export const subDeviceTypes = {
  powerconversionsystem: {
    segment: 'powerconversionsystems',
    tabTitleKey: 'MICROGRID.MICROGRID_POWER_CONVERSION_SYSTEM',
    nSKey: 'MICROGRID.N_S_MICROGRID_POWER_CONVERSION_SYSTEM',
    addKey: 'MICROGRID.ADD_MICROGRID_POWER_CONVERSION_SYSTEM',
    editKey: 'MICROGRID.EDIT_MICROGRID_POWER_CONVERSION_SYSTEM',
    toasterTemplateKey: 'MICROGRID.MICROGRID_POWER_CONVERSION_SYSTEM',
    columns: [
      { key: 'name', labelKey: 'MICROGRID.MICROGRID_POWER_CONVERSION_SYSTEM' },
      { key: 'run_state_point', labelKey: 'MICROGRID.RUN_STATE_POINT', ref: true },
      { key: 'rated_output_power', labelKey: 'MICROGRID.RATED_OUTPUT_POWER', unit: '(kW)' }
    ],
    fields: [
      {
        key: 'name',
        type: 'text',
        labelKey: 'SETTING.NAME',
        errKey: 'MICROGRID.INPUT_MICROGRID_POWER_CONVERSION_SYSTEM'
      },
      { key: 'run_state_point', type: 'point', labelKey: 'MICROGRID.RUN_STATE_POINT' },
      {
        key: 'rated_output_power',
        type: 'number',
        labelKey: 'MICROGRID.RATED_OUTPUT_POWER',
        unit: '(kW)',
        errKey: 'MICROGRID.INPUT_CAPACITY'
      },
      {
        key: 'today_charge_energy_point',
        type: 'point',
        labelKey: 'MICROGRID.TODAY_CHARGE_ENERGY_POINT'
      },
      {
        key: 'today_discharge_energy_point',
        type: 'point',
        labelKey: 'MICROGRID.TODAY_DISCHARGE_ENERGY_POINT'
      },
      {
        key: 'total_charge_energy_point',
        type: 'point',
        labelKey: 'MICROGRID.TOTAL_CHARGE_ENERGY_POINT'
      },
      {
        key: 'total_discharge_energy_point',
        type: 'point',
        labelKey: 'MICROGRID.TOTAL_DISCHARGE_ENERGY_POINT'
      }
    ]
  },
  photovoltaic: {
    segment: 'photovoltaics',
    tabTitleKey: 'MICROGRID.MICROGRID_PHOTOVOLTAIC',
    nSKey: 'MICROGRID.N_S_MICROGRID_PHOTOVOLTAIC',
    addKey: 'MICROGRID.ADD_MICROGRID_PHOTOVOLTAIC',
    editKey: 'MICROGRID.EDIT_MICROGRID_PHOTOVOLTAIC',
    toasterTemplateKey: 'MICROGRID.MICROGRID_PHOTOVOLTAIC',
    columns: [
      { key: 'name', labelKey: 'MICROGRID.MICROGRID_PHOTOVOLTAIC_NAME' },
      { key: 'power_point', labelKey: 'MICROGRID.POWER_POINT', ref: true },
      { key: 'meter', labelKey: 'MICROGRID.METER', ref: true },
      { key: 'rated_power', labelKey: 'MICROGRID.RATED_POWER', unit: '(kW)' }
    ],
    fields: [
      {
        key: 'name',
        type: 'text',
        labelKey: 'MICROGRID.MICROGRID_PHOTOVOLTAIC_NAME',
        errKey: 'MICROGRID.INPUT_MICROGRID_PHOTOVOLTAIC_NAME'
      },
      { key: 'power_point', type: 'point', labelKey: 'MICROGRID.POWER_POINT' },
      { key: 'meter', type: 'meter', labelKey: 'MICROGRID.METER' },
      {
        key: 'rated_power',
        type: 'number',
        labelKey: 'MICROGRID.RATED_POWER',
        unit: '(kW)',
        errKey: 'MICROGRID.INPUT_CAPACITY'
      }
    ]
  },
  battery: {
    segment: 'batteries',
    tabTitleKey: 'MICROGRID.MICROGRID_BATTERY',
    nSKey: 'MICROGRID.N_S_MICROGRID_BATTERY',
    addKey: 'MICROGRID.ADD_MICROGRID_BATTERY',
    editKey: 'MICROGRID.EDIT_MICROGRID_BATTERY',
    toasterTemplateKey: 'MICROGRID.MICROGRID_BATTERY',
    columns: [
      { key: 'name', labelKey: 'MICROGRID.MICROGRID_BATTERY_NAME' },
      { key: 'battery_state_point', labelKey: 'MICROGRID.BATTERY_STATE_POINT', ref: true },
      { key: 'soc_point', labelKey: 'MICROGRID.SOC_POINT', ref: true },
      { key: 'power_point', labelKey: 'MICROGRID.POWER_POINT', ref: true },
      { key: 'charge_meter', labelKey: 'MICROGRID.CHARGE_METER', ref: true },
      { key: 'discharge_meter', labelKey: 'MICROGRID.DISCHARGE_METER', ref: true },
      { key: 'rated_capacity', labelKey: 'MICROGRID.RATED_CAPACITY', unit: ' (kWh)' },
      { key: 'rated_power', labelKey: 'MICROGRID.RATED_POWER', unit: ' (kW)' },
      { key: 'nominal_voltage', labelKey: 'MICROGRID.NOMINAL_VOLTAGE', unit: ' (V)' }
    ],
    fields: [
      {
        key: 'name',
        type: 'text',
        labelKey: 'MICROGRID.MICROGRID_BATTERY_NAME',
        errKey: 'MICROGRID.INPUT_MICROGRID_BATTERY_NAME'
      },
      { key: 'battery_state_point', type: 'point', labelKey: 'MICROGRID.BATTERY_STATE_POINT' },
      { key: 'soc_point', type: 'point', labelKey: 'MICROGRID.SOC_POINT' },
      { key: 'power_point', type: 'point', labelKey: 'MICROGRID.POWER_POINT' },
      { key: 'charge_meter', type: 'meter', labelKey: 'MICROGRID.CHARGE_METER' },
      { key: 'discharge_meter', type: 'meter', labelKey: 'MICROGRID.DISCHARGE_METER' },
      {
        key: 'rated_capacity',
        type: 'number',
        labelKey: 'MICROGRID.RATED_CAPACITY',
        unit: ' (kWh)',
        errKey: 'MICROGRID.INPUT_CAPACITY'
      },
      {
        key: 'rated_power',
        type: 'number',
        labelKey: 'MICROGRID.RATED_POWER',
        unit: ' (kW)',
        errKey: 'MICROGRID.INPUT_CAPACITY'
      },
      {
        key: 'nominal_voltage',
        type: 'number',
        labelKey: 'MICROGRID.NOMINAL_VOLTAGE',
        unit: ' (V)',
        errKey: 'MICROGRID.INPUT_NOMINAL_VOLTAGE'
      }
    ]
  },
  evcharger: {
    segment: 'evchargers',
    tabTitleKey: 'MICROGRID.MICROGRID_EVCHARGER',
    nSKey: 'MICROGRID.N_S_MICROGRID_EVCHARGER',
    addKey: 'MICROGRID.ADD_MICROGRID_EVCHARGER',
    editKey: 'MICROGRID.EDIT_MICROGRID_EVCHARGER',
    toasterTemplateKey: 'MICROGRID.MICROGRID_EVCHARGER',
    columns: [
      { key: 'name', labelKey: 'MICROGRID.MICROGRID_EVCHARGER_NAME' },
      { key: 'power_point', labelKey: 'MICROGRID.POWER_POINT', ref: true },
      { key: 'meter', labelKey: 'MICROGRID.METER', ref: true },
      { key: 'rated_output_power', labelKey: 'MICROGRID.RATED_OUTPUT_POWER', unit: '(kW)' }
    ],
    fields: [
      {
        key: 'name',
        type: 'text',
        labelKey: 'MICROGRID.MICROGRID_EVCHARGER_NAME',
        errKey: 'MICROGRID.INPUT_MICROGRID_EVCHARGER_NAME'
      },
      { key: 'power_point', type: 'point', labelKey: 'MICROGRID.POWER_POINT' },
      { key: 'meter', type: 'meter', labelKey: 'MICROGRID.METER' },
      {
        key: 'rated_output_power',
        type: 'number',
        labelKey: 'MICROGRID.RATED_OUTPUT_POWER',
        unit: '(kW)',
        errKey: 'MICROGRID.INPUT_CAPACITY'
      }
    ]
  },
  grid: {
    segment: 'grids',
    tabTitleKey: 'MICROGRID.MICROGRID_GRID',
    nSKey: 'MICROGRID.N_S_MICROGRID_GRID',
    addKey: 'MICROGRID.ADD_MICROGRID_GRID',
    editKey: 'MICROGRID.EDIT_MICROGRID_GRID',
    toasterTemplateKey: 'MICROGRID.MICROGRID_GRID',
    columns: [
      { key: 'name', labelKey: 'MICROGRID.MICROGRID_GRID_NAME' },
      { key: 'power_point', labelKey: 'MICROGRID.POWER_POINT', ref: true },
      { key: 'buy_meter', labelKey: 'MICROGRID.BUY_METER', ref: true },
      { key: 'sell_meter', labelKey: 'MICROGRID.SELL_METER', ref: true },
      { key: 'capacity', labelKey: 'MICROGRID.CAPACITY', unit: '(kW)' }
    ],
    fields: [
      {
        key: 'name',
        type: 'text',
        labelKey: 'MICROGRID.MICROGRID_GRID_NAME',
        errKey: 'MICROGRID.INPUT_MICROGRID_GRID_NAME'
      },
      { key: 'power_point', type: 'point', labelKey: 'MICROGRID.POWER_POINT' },
      { key: 'buy_meter', type: 'meter', labelKey: 'MICROGRID.BUY_METER' },
      { key: 'sell_meter', type: 'meter', labelKey: 'MICROGRID.SELL_METER' },
      {
        key: 'capacity',
        type: 'number',
        labelKey: 'MICROGRID.CAPACITY',
        unit: '(kW)',
        errKey: 'MICROGRID.INPUT_CAPACITY'
      }
    ]
  },
  load: {
    segment: 'loads',
    tabTitleKey: 'MICROGRID.MICROGRID_LOAD',
    nSKey: 'MICROGRID.N_S_MICROGRID_LOAD',
    addKey: 'MICROGRID.ADD_MICROGRID_LOAD',
    editKey: 'MICROGRID.EDIT_MICROGRID_LOAD',
    toasterTemplateKey: 'MICROGRID.MICROGRID_LOAD',
    columns: [
      { key: 'name', labelKey: 'MICROGRID.MICROGRID_LOAD_NAME' },
      { key: 'power_point', labelKey: 'MICROGRID.POWER_POINT', ref: true },
      { key: 'meter', labelKey: 'MICROGRID.METER', ref: true },
      { key: 'rated_input_power', labelKey: 'MICROGRID.RATED_INPUT_POWER', unit: '(kW)' }
    ],
    fields: [
      {
        key: 'name',
        type: 'text',
        labelKey: 'MICROGRID.MICROGRID_LOAD_NAME',
        errKey: 'MICROGRID.INPUT_MICROGRID_LOAD_NAME'
      },
      { key: 'power_point', type: 'point', labelKey: 'MICROGRID.POWER_POINT' },
      { key: 'meter', type: 'meter', labelKey: 'MICROGRID.METER' },
      {
        key: 'rated_input_power',
        type: 'number',
        labelKey: 'MICROGRID.RATED_INPUT_POWER',
        unit: '(kW)',
        errKey: 'MICROGRID.INPUT_CAPACITY'
      }
    ]
  },
  heatpump: {
    segment: 'heatpumps',
    tabTitleKey: 'MICROGRID.MICROGRID_HEATPUMP',
    nSKey: 'MICROGRID.N_S_MICROGRID_HEATPUMP',
    addKey: 'MICROGRID.ADD_MICROGRID_HEATPUMP',
    editKey: 'MICROGRID.EDIT_MICROGRID_HEATPUMP',
    toasterTemplateKey: 'MICROGRID.MICROGRID_HEATPUMP',
    columns: [
      { key: 'name', labelKey: 'MICROGRID.MICROGRID_HEATPUMP_NAME' },
      { key: 'power_point', labelKey: 'MICROGRID.POWER_POINT', ref: true },
      { key: 'electricity_meter', labelKey: 'MICROGRID.ELECTRICITY_METER', ref: true },
      { key: 'heat_meter', labelKey: 'MICROGRID.HEAT_METER', ref: true },
      { key: 'cooling_meter', labelKey: 'MICROGRID.COOLING_METER', ref: true },
      { key: 'rated_input_power', labelKey: 'MICROGRID.RATED_INPUT_POWER', unit: '(kW)' }
    ],
    fields: [
      {
        key: 'name',
        type: 'text',
        labelKey: 'MICROGRID.MICROGRID_HEATPUMP_NAME',
        errKey: 'MICROGRID.INPUT_MICROGRID_HEATPUMP_NAME'
      },
      { key: 'power_point', type: 'point', labelKey: 'MICROGRID.POWER_POINT' },
      { key: 'electricity_meter', type: 'meter', labelKey: 'MICROGRID.ELECTRICITY_METER' },
      { key: 'heat_meter', type: 'meter', labelKey: 'MICROGRID.HEAT_METER' },
      { key: 'cooling_meter', type: 'meter', labelKey: 'MICROGRID.COOLING_METER' },
      {
        key: 'rated_input_power',
        type: 'number',
        labelKey: 'MICROGRID.RATED_INPUT_POWER',
        unit: '(kW)',
        errKey: 'MICROGRID.INPUT_CAPACITY'
      }
    ]
  },
  generator: {
    segment: 'generators',
    tabTitleKey: 'MICROGRID.MICROGRID_GENERATOR',
    nSKey: 'MICROGRID.N_S_MICROGRID_GENERATOR',
    addKey: 'MICROGRID.ADD_MICROGRID_GENERATOR',
    editKey: 'MICROGRID.EDIT_MICROGRID_GENERATOR',
    toasterTemplateKey: 'MICROGRID.MICROGRID_GENERATOR',
    columns: [
      { key: 'name', labelKey: 'MICROGRID.MICROGRID_GENERATOR_NAME' },
      { key: 'power_point', labelKey: 'MICROGRID.POWER_POINT', ref: true },
      { key: 'meter', labelKey: 'MICROGRID.METER', ref: true },
      { key: 'rated_output_power', labelKey: 'MICROGRID.RATED_OUTPUT_POWER', unit: '(kW)' }
    ],
    fields: [
      {
        key: 'name',
        type: 'text',
        labelKey: 'MICROGRID.MICROGRID_GENERATOR_NAME',
        errKey: 'MICROGRID.INPUT_MICROGRID_GENERATOR_NAME'
      },
      { key: 'power_point', type: 'point', labelKey: 'MICROGRID.POWER_POINT' },
      { key: 'meter', type: 'meter', labelKey: 'MICROGRID.METER' },
      {
        key: 'rated_output_power',
        type: 'number',
        labelKey: 'MICROGRID.RATED_OUTPUT_POWER',
        unit: '(kW)',
        errKey: 'MICROGRID.INPUT_CAPACITY'
      }
    ]
  }
};

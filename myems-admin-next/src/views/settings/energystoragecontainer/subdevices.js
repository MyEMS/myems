/**
 * Configuration for the eight energy storage container sub-device tabs (M42).
 *
 * Every legacy sub-device controller/tab (energystoragecontainer{pcs,battery,
 * grid,load,hvac,firecontrol,dcdc,sts}.controller.js + the matching fragments
 * inside energystoragecontainer.html) follows the shape the photovoltaic power
 * station module introduced (M41): a container selector on the left, a table on
 * the right, an add button that only appears once a container is selected and
 * edit / bind point / delete row actions. EnergyStorageContainerSubDeviceTab
 * .vue + EnergyStorageContainerSubDeviceModal.vue are generic and driven by the
 * configs below.
 *
 * Differences from the photovoltaic configs:
 *  - every dialog field is required (no optional / allow-clear selects), rows
 *    still use col-sm-5/7;
 *  - the number inputs only carry a "required" error branch (no
 *    SETTING.INVALID_FORMAT like the container dialog);
 *  - the bind point dialog is titled with the EDIT_... key (the legacy
 *    ModalBind...Ctrl sets $scope.operation to the edit wording).
 *
 * Column and field units are copied verbatim from the legacy markup: the
 * container / pcs / grid / load tables and dialogs glue the unit to the label
 * ("...(kW)"), only the battery table and dialog keep the line break between
 * the mustache and the unit ("... (kWh)"), which HTML renders as one space.
 *
 * Legacy quirk kept: the STS dialog validates its name against
 * INPUT_ENERGY_STORAGE_CONTAINER_FIRECONTROL_NAME (copy-paste in
 * energystoragecontainersts.model.html).
 */

export const subDeviceTypes = {
  powerconversionsystem: {
    segment: 'powerconversionsystems',
    nSKey: 'ENERGY_STORAGE_CONTAINER.N_S_ENERGY_STORAGE_CONTAINER_POWER_CONVERSION_SYSTEM',
    addKey: 'ENERGY_STORAGE_CONTAINER.ADD_ENERGY_STORAGE_CONTAINER_POWER_CONVERSION_SYSTEM',
    editKey: 'ENERGY_STORAGE_CONTAINER.EDIT_ENERGY_STORAGE_CONTAINER_POWER_CONVERSION_SYSTEM',
    toasterTemplateKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_POWER_CONVERSION_SYSTEM',
    // legacy deleteEnergyStorageContainerPowerconversionsystem reloads the
    // device list and the data source points but not the data sources
    reloadDataSourcesOnDelete: false,
    columns: [
      { key: 'name', labelKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_POWER_CONVERSION_SYSTEM' },
      { key: 'run_state_point', labelKey: 'ENERGY_STORAGE_CONTAINER.RUN_STATE_POINT', ref: true },
      { key: 'rated_output_power', labelKey: 'ENERGY_STORAGE_CONTAINER.RATED_OUTPUT_POWER', unit: '(kW)' }
    ],
    fields: [
      { key: 'name', type: 'text', labelKey: 'SETTING.NAME', errKey: 'SETTING.INPUT_NAME' },
      { key: 'run_state_point', type: 'point', labelKey: 'ENERGY_STORAGE_CONTAINER.RUN_STATE_POINT' },
      {
        key: 'rated_output_power',
        type: 'number',
        labelKey: 'ENERGY_STORAGE_CONTAINER.RATED_OUTPUT_POWER',
        unit: '(kW)',
        errKey: 'ENERGY_STORAGE_CONTAINER.INPUT_CAPACITY'
      }
    ]
  },
  battery: {
    segment: 'batteries',
    nSKey: 'ENERGY_STORAGE_CONTAINER.N_S_ENERGY_STORAGE_CONTAINER_BATTERY',
    addKey: 'ENERGY_STORAGE_CONTAINER.ADD_ENERGY_STORAGE_CONTAINER_BATTERY',
    editKey: 'ENERGY_STORAGE_CONTAINER.EDIT_ENERGY_STORAGE_CONTAINER_BATTERY',
    toasterTemplateKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_BATTERY',
    reloadDataSourcesOnDelete: true,
    columns: [
      { key: 'name', labelKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_BATTERY_NAME' },
      { key: 'battery_state_point', labelKey: 'ENERGY_STORAGE_CONTAINER.BATTERY_STATE_POINT', ref: true },
      { key: 'soc_point', labelKey: 'ENERGY_STORAGE_CONTAINER.SOC_POINT', ref: true },
      { key: 'power_point', labelKey: 'ENERGY_STORAGE_CONTAINER.POWER_POINT', ref: true },
      { key: 'charge_meter', labelKey: 'ENERGY_STORAGE_CONTAINER.CHARGE_METER', ref: true },
      { key: 'discharge_meter', labelKey: 'ENERGY_STORAGE_CONTAINER.DISCHARGE_METER', ref: true },
      { key: 'rated_capacity', labelKey: 'ENERGY_STORAGE_CONTAINER.RATED_CAPACITY', unit: ' (kWh)' },
      { key: 'rated_power', labelKey: 'ENERGY_STORAGE_CONTAINER.RATED_POWER', unit: ' (kW)' },
      { key: 'nominal_voltage', labelKey: 'ENERGY_STORAGE_CONTAINER.NOMINAL_VOLTAGE', unit: ' (V)' }
    ],
    fields: [
      {
        key: 'name',
        type: 'text',
        labelKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_BATTERY_NAME',
        errKey: 'ENERGY_STORAGE_CONTAINER.INPUT_ENERGY_STORAGE_CONTAINER_BATTERY_NAME'
      },
      { key: 'battery_state_point', type: 'point', labelKey: 'ENERGY_STORAGE_CONTAINER.BATTERY_STATE_POINT' },
      { key: 'soc_point', type: 'point', labelKey: 'ENERGY_STORAGE_CONTAINER.SOC_POINT' },
      { key: 'power_point', type: 'point', labelKey: 'ENERGY_STORAGE_CONTAINER.POWER_POINT' },
      { key: 'charge_meter', type: 'meter', labelKey: 'ENERGY_STORAGE_CONTAINER.CHARGE_METER' },
      { key: 'discharge_meter', type: 'meter', labelKey: 'ENERGY_STORAGE_CONTAINER.DISCHARGE_METER' },
      {
        key: 'rated_capacity',
        type: 'number',
        labelKey: 'ENERGY_STORAGE_CONTAINER.RATED_CAPACITY',
        unit: ' (kWh)',
        errKey: 'ENERGY_STORAGE_CONTAINER.INPUT_CAPACITY'
      },
      {
        key: 'rated_power',
        type: 'number',
        labelKey: 'ENERGY_STORAGE_CONTAINER.RATED_POWER',
        unit: ' (kW)',
        errKey: 'ENERGY_STORAGE_CONTAINER.INPUT_CAPACITY'
      },
      {
        key: 'nominal_voltage',
        type: 'number',
        labelKey: 'ENERGY_STORAGE_CONTAINER.NOMINAL_VOLTAGE',
        unit: ' (V)',
        errKey: 'ENERGY_STORAGE_CONTAINER.INPUT_NOMINAL_VOLTAGE'
      }
    ]
  },
  grid: {
    segment: 'grids',
    nSKey: 'ENERGY_STORAGE_CONTAINER.N_S_ENERGY_STORAGE_CONTAINER_GRID',
    addKey: 'ENERGY_STORAGE_CONTAINER.ADD_ENERGY_STORAGE_CONTAINER_GRID',
    editKey: 'ENERGY_STORAGE_CONTAINER.EDIT_ENERGY_STORAGE_CONTAINER_GRID',
    toasterTemplateKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_GRID',
    reloadDataSourcesOnDelete: true,
    columns: [
      { key: 'name', labelKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_GRID_NAME' },
      { key: 'power_point', labelKey: 'ENERGY_STORAGE_CONTAINER.POWER_POINT', ref: true },
      { key: 'buy_meter', labelKey: 'ENERGY_STORAGE_CONTAINER.BUY_METER', ref: true },
      { key: 'sell_meter', labelKey: 'ENERGY_STORAGE_CONTAINER.SELL_METER', ref: true },
      { key: 'capacity', labelKey: 'ENERGY_STORAGE_CONTAINER.CAPACITY', unit: '(kW)' }
    ],
    fields: [
      {
        key: 'name',
        type: 'text',
        labelKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_GRID_NAME',
        errKey: 'ENERGY_STORAGE_CONTAINER.INPUT_ENERGY_STORAGE_CONTAINER_GRID_NAME'
      },
      { key: 'power_point', type: 'point', labelKey: 'ENERGY_STORAGE_CONTAINER.POWER_POINT' },
      { key: 'buy_meter', type: 'meter', labelKey: 'ENERGY_STORAGE_CONTAINER.BUY_METER' },
      { key: 'sell_meter', type: 'meter', labelKey: 'ENERGY_STORAGE_CONTAINER.SELL_METER' },
      {
        key: 'capacity',
        type: 'number',
        labelKey: 'ENERGY_STORAGE_CONTAINER.CAPACITY',
        unit: '(kW)',
        errKey: 'ENERGY_STORAGE_CONTAINER.INPUT_CAPACITY'
      }
    ]
  },
  load: {
    segment: 'loads',
    nSKey: 'ENERGY_STORAGE_CONTAINER.N_S_ENERGY_STORAGE_CONTAINER_LOAD',
    addKey: 'ENERGY_STORAGE_CONTAINER.ADD_ENERGY_STORAGE_CONTAINER_LOAD',
    editKey: 'ENERGY_STORAGE_CONTAINER.EDIT_ENERGY_STORAGE_CONTAINER_LOAD',
    toasterTemplateKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_LOAD',
    reloadDataSourcesOnDelete: true,
    columns: [
      { key: 'name', labelKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_LOAD_NAME' },
      { key: 'power_point', labelKey: 'ENERGY_STORAGE_CONTAINER.POWER_POINT', ref: true },
      { key: 'meter', labelKey: 'ENERGY_STORAGE_CONTAINER.METER', ref: true },
      { key: 'rated_input_power', labelKey: 'ENERGY_STORAGE_CONTAINER.RATED_INPUT_POWER', unit: '(kW)' }
    ],
    fields: [
      {
        key: 'name',
        type: 'text',
        labelKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_LOAD_NAME',
        errKey: 'ENERGY_STORAGE_CONTAINER.INPUT_ENERGY_STORAGE_CONTAINER_LOAD_NAME'
      },
      { key: 'power_point', type: 'point', labelKey: 'ENERGY_STORAGE_CONTAINER.POWER_POINT' },
      { key: 'meter', type: 'meter', labelKey: 'ENERGY_STORAGE_CONTAINER.METER' },
      {
        key: 'rated_input_power',
        type: 'number',
        labelKey: 'ENERGY_STORAGE_CONTAINER.RATED_INPUT_POWER',
        unit: '(kW)',
        errKey: 'ENERGY_STORAGE_CONTAINER.INPUT_CAPACITY'
      }
    ]
  },
  hvac: {
    segment: 'hvacs',
    nSKey: 'ENERGY_STORAGE_CONTAINER.N_S_ENERGY_STORAGE_CONTAINER_HVAC',
    addKey: 'ENERGY_STORAGE_CONTAINER.ADD_ENERGY_STORAGE_CONTAINER_HVAC',
    editKey: 'ENERGY_STORAGE_CONTAINER.EDIT_ENERGY_STORAGE_CONTAINER_HVAC',
    toasterTemplateKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_HVAC',
    reloadDataSourcesOnDelete: true,
    columns: [
      { key: 'name', labelKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_HVAC_NAME' }
    ],
    fields: [
      {
        key: 'name',
        type: 'text',
        labelKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_HVAC_NAME',
        errKey: 'ENERGY_STORAGE_CONTAINER.INPUT_ENERGY_STORAGE_CONTAINER_HVAC_NAME'
      }
    ]
  },
  firecontrol: {
    segment: 'firecontrols',
    nSKey: 'ENERGY_STORAGE_CONTAINER.N_S_ENERGY_STORAGE_CONTAINER_FIRECONTROL',
    addKey: 'ENERGY_STORAGE_CONTAINER.ADD_ENERGY_STORAGE_CONTAINER_FIRECONTROL',
    editKey: 'ENERGY_STORAGE_CONTAINER.EDIT_ENERGY_STORAGE_CONTAINER_FIRECONTROL',
    toasterTemplateKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_FIRECONTROL',
    reloadDataSourcesOnDelete: true,
    columns: [
      { key: 'name', labelKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_FIRECONTROL_NAME' }
    ],
    fields: [
      {
        key: 'name',
        type: 'text',
        labelKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_FIRECONTROL_NAME',
        errKey: 'ENERGY_STORAGE_CONTAINER.INPUT_ENERGY_STORAGE_CONTAINER_FIRECONTROL_NAME'
      }
    ]
  },
  dcdc: {
    segment: 'dcdcs',
    nSKey: 'ENERGY_STORAGE_CONTAINER.N_S_ENERGY_STORAGE_CONTAINER_DCDC',
    addKey: 'ENERGY_STORAGE_CONTAINER.ADD_ENERGY_STORAGE_CONTAINER_DCDC',
    editKey: 'ENERGY_STORAGE_CONTAINER.EDIT_ENERGY_STORAGE_CONTAINER_DCDC',
    toasterTemplateKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_DCDC',
    reloadDataSourcesOnDelete: true,
    columns: [
      { key: 'name', labelKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_DCDC_NAME' }
    ],
    fields: [
      {
        key: 'name',
        type: 'text',
        labelKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_DCDC_NAME',
        errKey: 'ENERGY_STORAGE_CONTAINER.INPUT_ENERGY_STORAGE_CONTAINER_DCDC_NAME'
      }
    ]
  },
  sts: {
    segment: 'stses',
    nSKey: 'ENERGY_STORAGE_CONTAINER.N_S_ENERGY_STORAGE_CONTAINER_STS',
    addKey: 'ENERGY_STORAGE_CONTAINER.ADD_ENERGY_STORAGE_CONTAINER_STS',
    editKey: 'ENERGY_STORAGE_CONTAINER.EDIT_ENERGY_STORAGE_CONTAINER_STS',
    toasterTemplateKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_STS',
    reloadDataSourcesOnDelete: true,
    columns: [
      { key: 'name', labelKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_STS_NAME' }
    ],
    fields: [
      {
        key: 'name',
        type: 'text',
        labelKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_STS_NAME',
        // legacy reuses the firecontrol wording (copy-paste in the model html)
        errKey: 'ENERGY_STORAGE_CONTAINER.INPUT_ENERGY_STORAGE_CONTAINER_FIRECONTROL_NAME'
      }
    ]
  }
};

// Tab order inside energystoragecontainer.html (after bind data source).
export const subDeviceOrder = [
  'powerconversionsystem',
  'battery',
  'grid',
  'load',
  'hvac',
  'firecontrol',
  'dcdc',
  'sts'
];

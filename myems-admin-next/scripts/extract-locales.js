/**
 * One-off extractor: converts legacy angular-translate bundles (myems-admin/app/translations/*.js)
 * into vue-i18n message files (src/locales/*.json).
 *
 * - Key names are preserved 1:1 (e.g. MENU.SETTINGS.CATEGORY) so translation assets
 *   stay interchangeable between the two generations of the admin UI.
 * - Only the subtrees required by the current phase are kept; the lists below are
 *   the source of truth of the trimming decision (plan section 5.2, extended by
 *   section 12.5 for phase 2 / M6 energy category).
 * - Keys missing in a language (compared against en) are backfilled from en and
 *   reported in the summary, so the bundle never shows raw keys due to legacy gaps.
 * - New keys for this project are added under COMMON.* with per-language values.
 *
 * Usage:
 *   node scripts/extract-locales.js
 *   MYEMS_ADMIN_DIR=/path/to/myems-admin node scripts/extract-locales.js
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const legacyDir = process.env.MYEMS_ADMIN_DIR
  ? path.resolve(process.env.MYEMS_ADMIN_DIR, 'app/translations')
  : path.resolve(projectRoot, '../myems-admin/app/translations');
const outDir = path.join(projectRoot, 'src/locales');

// Same order as the option list in myems-admin/views/login/login.html
const LANGUAGES = [
  'de', 'en', 'zh_CN', 'fr', 'es', 'ru', 'ar', 'vi', 'th', 'tr',
  'ms', 'id', 'zh_TW', 'pt', 'ko_KR', 'it', 'pol', 'nl', 'jp', 'fa'
];

// Top-level namespaces kept in full.
// SWEET.* was added with phase 2 / M6 (energy category delete confirmation).
const KEPT_NAMESPACES = ['MENU', 'LOGIN', 'TOASTER', 'USER', 'FDD', 'API', 'COMMON', 'SWEET', 'COSTCENTER', 'CONTACT', 'GATEWAY', 'PROTOCOL', 'DATA_SOURCE', 'POINT', 'METER', 'SENSOR', 'EQUIPMENT', 'COMBINED_EQUIPMENT', 'SPACE', 'TIMEZONE', 'WORKING_CALENDAR', 'TENANT', 'STORE', 'SHOPFLOOR', 'ENERGY_FLOW_DIAGRAM', 'SVG', 'DISTRIBUTION_SYSTEM', 'KNOWLEDGEFILE', 'COMMAND', 'IOTSIMCARD', 'MICROGRID', 'VIRTUAL_POWER_PLANT', 'ENERGY_STORAGE_POWER_STATION', 'WIND_FARM', 'ADVANCED_REPORT', 'PHOTOVOLTAIC_POWER_STATION', 'ENERGY_STORAGE_CONTAINER'];

// Phase 2 (M6 energy category module): SETTING.* is kept by an explicit key
// whitelist (plan section 12.5); the remaining SETTING keys stay trimmed until
// their modules land. Values missing in a language fall back to en.
const PHASE2_SETTING_KEYS = [
  'ID', 'NAME', 'UNIT', 'KGCE', 'KGCO2E', 'ACTION', 'EDIT', 'DELETE', 'SAVE', 'CANCEL',
  'CATEGORY', 'ADD_CATEGORY', 'EDIT_CATEGORY',
  'CATEGORY_DESCRIPTION', 'CATEGORY_DESCRIPTION_MORE',
  'CATEGORY_DIALOG_DESCRIPTION', 'CATEGORY_DIALOG_DESCRIPTION_MORE',
  'ENERGY_ITEM', 'ADD_ENERGY_ITEM', 'EDIT_ENERGY_ITEM',
  'ENERGY_ITEM_DESCRIPTION', 'ENERGY_ITEM_DESCRIPTION_MORE', 'ENERGY_ITEM_DIALOG_DESCRIPTION',
  'INPUT_NAME', 'INPUT_UNIT', 'INPUT_KGCE', 'INPUT_KGCO2E',
  'INPUT_CATEGORY_NAME_PLACEHOLDER', 'INPUT_CATEGORY_UNIT_PLACEHOLDER',
  'INPUT_CATEGORY_KGCE_PLACEHOLDER', 'INPUT_CATEGORY_KGCO2E_PLACEHOLDER',
  'INPUT_ENERGY_ITEM_NAME_PLACEHOLDER', 'INVALID_FORMAT'
];

// Phase 2 (M7 energy tariff module, plan section 13.5): extra SETTING.* keys.
// COMMON.TARIFF.* (peak types) and TOASTER.COPY_SUCCESS are already kept in
// full by KEPT_NAMESPACES, so they are not listed here.
const M7_TARIFF_SETTING_KEYS = [
  'TARIFF', 'TARIFF_LIST', 'TARIFF_NAME', 'TARIFF_TYPE', 'TIMEOFUSE',
  'TARIFF_VALID_FROM', 'TARIFF_VALID_THROUGH', 'TARIFF_VALIDITY_WARNING',
  'ADD_TARIFF', 'EDIT_TARIFF', 'SELECT_CATEGORY', 'SELECT_DATE',
  'TIME_OF_USE_START_TIME', 'TIME_OF_USE_END_TIME', 'PEAK_TYPE', 'PRICE', 'ADD',
  'TARIFF_DESCRIPTION', 'TARIFF_DESCRIPTION_MORE',
  'TARIFF_DIALOG_DESCRIPTION', 'TARIFF_DIALOG_DESCRIPTION_MORE',
  'INPUT_TARIFF_NAME_PLACEHOLDER',
  'SEARCH', 'IMPORT', 'EXPORT', 'CLONE', 'COPY',
  'IMPORT_FORMAT_TEMPLATE', 'USE_IMPORT_TEMPLATE',
  'IMPORT_TARIFF_DESCRIPTION', 'IMPORT_TARIFF_DESCRIPTION_MORE', 'IMPORT_TARIFF_FORMAT_HINT',
  'END_TIME_SHOULD_BE_AFTER_START_TIME', 'TARIFF_TIME_PERIODS_OVERLAP',
  'TARIFF_NOT_FULL_DAY_COVERAGE', 'VALID_THROUGH_TIME_SHOULD_BE_AFTER_VALID_FROM_TIME'
];
// Phase 2 (M7 emission factor module, plan section 13.5): extra SETTING.*
// keys on top of the tariff whitelist above.
const M7_EMISSION_FACTOR_SETTING_KEYS = [
  'EMISSION_FACTOR', 'EMISSION_FACTOR_LIST', 'EMISSION_FACTOR_NAME',
  'ADD_EMISSION_FACTOR', 'EDIT_EMISSION_FACTOR',
  'EMISSION_FACTOR_DESCRIPTION', 'EMISSION_FACTOR_DESCRIPTION_MORE',
  'EMISSION_FACTOR_DIALOG_DESCRIPTION', 'EMISSION_FACTOR_DIALOG_DESCRIPTION_MORE',
  'EMISSION_FACTOR_VALIDITY_WARNING',
  'VALID_FROM', 'VALID_THROUGH', 'FACTOR', 'INPUT_EMISSION_FACTOR_NAME_PLACEHOLDER',
  'IMPORT_EMISSION_FACTOR_DESCRIPTION', 'IMPORT_EMISSION_FACTOR_DESCRIPTION_MORE',
  'IMPORT_EMISSION_FACTOR_FORMAT_HINT',
  'EMISSION_FACTOR_TIME_PERIODS_OVERLAP', 'EMISSION_FACTOR_NOT_FULL_DAY_COVERAGE'
];

// Phase 2 (M7 cost center module, plan section 13.5): SETTING.* keys for the
// four tabs, drag-and-drop binding and cost file upload. COSTCENTER.*
// (EXTERNAL_ID) is a small top-level namespace kept in full above.
const M7_COSTCENTER_SETTING_KEYS = [
  'COSTCENTER', 'ADD_COSTCENTER', 'EDIT_COSTCENTER',
  'COSTCENTER_DESCRIPTION', 'COSTCENTER_DESCRIPTION_MORE',
  'COSTCENTER_DIALOG_DESCRIPTION', 'COSTCENTER_DIALOG_DESCRIPTION_MORE',
  'BIND_TARIFF', 'BIND_TARIFF_DESCRIPTION', 'BIND_TARIFF_DESCRIPTION_MORE',
  'BIND_EMISSION_FACTOR', 'BIND_EMISSION_FACTOR_DESCRIPTION',
  'BIND_EMISSION_FACTOR_DESCRIPTION_MORE',
  'SELECT_COSTCENTER', 'N_S_TARIFF', 'N_S_EMISSION_FACTOR',
  'TRASH', 'DRAG_TO_BIND', 'DRAG_TO_UNBIND', 'OPTIONAL',
  'COST_FILE', 'COST_FILE_DESCRIPTION', 'COST_FILE_DESCRIPTION_MORE',
  'STATUS', 'UPLOAD_TIME', 'RESTORE', 'RESTORE_SUCCESS',
  'INPUT_COSTCENTER_NAME_PLACEHOLDER', 'INPUT_COSTCENTER_EXTERNAL_ID_PLACEHOLDER'
];

// Phase 2 (M7 contact / gateway modules, plan section 13.5): SETTING.*
// keys. CONTACT.* and GATEWAY.* are small top-level namespaces kept in
// full by KEPT_NAMESPACES above.
const M7_CONTACT_GATEWAY_SETTING_KEYS = [
  'CONTACT', 'ADD_CONTACT', 'EDIT_CONTACT',
  'CONTACT_DESCRIPTION', 'CONTACT_DESCRIPTION_MORE',
  'CONTACT_DIALOG_DESCRIPTION', 'CONTACT_DIALOG_DESCRIPTION_MORE',
  'GATEWAY_DESCRIPTION', 'GATEWAY_DESCRIPTION_MORE',
  'GATEWAY_DIALOG_DESCRIPTION', 'GATEWAY_DIALOG_DESCRIPTION_MORE',
  'IMPORT_GATEWAY_DESCRIPTION', 'IMPORT_GATEWAY_DESCRIPTION_MORE',
  'IMPORT_GATEWAY_FORMAT_HINT',
  'INPUT_CONTACT_NAME_PLACEHOLDER', 'INPUT_CONTACT_EMAIL_PLACEHOLDER',
  'INPUT_CONTACT_PHONE_PLACEHOLDER', 'INPUT_GATEWAY_NAME_PLACEHOLDER',
  'DESCRIPTION', 'ENTER_DESCRIPTION'
];

// M8 protocol / data source modules (plan section 8): SETTING.* keys for
// the protocol page, the three data source tabs (data source / point /
// data repair file) and their dialogs. PROTOCOL.*, DATA_SOURCE.* and
// POINT.* are small top-level namespaces kept in full above.
const M8_SETTING_KEYS = [
  'PROTOCOL_DESCRIPTION', 'PROTOCOL_DESCRIPTION_MORE',
  'PROTOCOL_DIALOG_DESCRIPTION', 'PROTOCOL_DIALOG_DESCRIPTION_MORE',
  'INPUT_PROTOCOL_NAME_PLACEHOLDER', 'INPUT_PROTOCOL_CODE_PLACEHOLDER',
  'DATASOURCE_DESCRIPTION', 'DATASOURCE_DESCRIPTION_MORE',
  'DATASOURCE_DIALOG_DESCRIPTION', 'DATASOURCE_DIALOG_DESCRIPTION_MORE',
  'INPUT_DATASOURCE_NAME_PLACEHOLDER', 'INPUT_DATASOURCE_CONNECTION_PLACEHOLDER',
  'IMPORT_DATASOURCE_DESCRIPTION', 'IMPORT_DATASOURCE_DESCRIPTION_MORE',
  'IMPORT_DATASOURCE_FORMAT_HINT',
  'POINT', 'POINT_DESCRIPTION', 'POINT_DESCRIPTION_MORE',
  'POINT_DIALOG_DESCRIPTION', 'POINT_DIALOG_DESCRIPTION_MORE',
  'ADD_POINT', 'EDIT_POINT',
  'INPUT_POINT_NAME_PLACEHOLDER', 'INPUT_POINT_UNIT_PLACEHOLDER',
  'INPUT_POINT_ADDRESS_PLACEHOLDER', 'INPUT_POINT_FAULTS_PLACEHOLDER',
  'INPUT_POINT_DEFINITIONS_PLACEHOLDER',
  'IMPORT_POINT_DESCRIPTION', 'IMPORT_POINT_DESCRIPTION_MORE',
  'IMPORT_POINT_FORMAT_HINT',
  'DATA_REPAIR_FILE', 'DATA_REPAIR_FILE_DESCRIPTION',
  'DATA_REPAIR_FILE_DESCRIPTION_MORE', 'DOWNLOAD_DATA_REPAIR_TEMPLATE',
  'NO', 'YES'
];

// M9 meter modules (plan section 8, three-phase core resources): SETTING.*
// keys for the seven tabs (meter / bind point / tree view / virtual meter /
// offline meter / offline meter file / bind command) and their dialogs.
// METER.* is a top-level namespace kept in full by KEPT_NAMESPACES above.
const M9_SETTING_KEYS = [
  'METER', 'ADD_METER', 'EDIT_METER',
  'METER_DESCRIPTION', 'METER_DESCRIPTION_MORE',
  'METER_DIALOG_DESCRIPTION', 'METER_DIALOG_DESCRIPTION_MORE',
  'BIND_POINT', 'BIND_POINT_DESCRIPTION', 'BIND_POINT_DESCRIPTION_MORE',
  'POINT_LIST', 'N_S_POINT', 'PLEASE_SELECT_METER_FIRST',
  'VIRTUAL_METER', 'ADD_VIRTUAL_METER', 'EDIT_VIRTUAL_METER',
  'VIRTUAL_METER_DESCRIPTION', 'VIRTUAL_METER_DESCRIPTION_MORE',
  'VIRTUAL_METER_DIALOG_DESCRIPTION', 'VIRTUAL_METER_DIALOG_DESCRIPTION_MORE',
  'OFFLINE_METER', 'ADD_OFFLINE_METER', 'EDIT_OFFLINE_METER',
  'OFFLINE_METER_DESCRIPTION', 'OFFLINE_METER_DESCRIPTION_MORE',
  'OFFLINE_METER_DIALOG_DESCRIPTION', 'OFFLINE_METER_DIALOG_DESCRIPTION_MORE',
  'OFFLINE_METER_FILE', 'OFFLINE_METER_FILE_DESCRIPTION',
  'OFFLINE_METER_FILE_DESCRIPTION_MORE',
  'BIND_COMMAND', 'BIND_COMMAND_DESCRIPTION', 'BIND_COMMAND_DESCRIPTION_MORE',
  'COMMAND_LIST', 'N_S_COMMAND', 'SELECT_METER',
  'INPUT_METER_NAME_PLACEHOLDER',
  'IMPORT_METER_DESCRIPTION', 'IMPORT_METER_DESCRIPTION_MORE',
  'IMPORT_METER_FORMAT_HINT',
  'IMPORT_VIRTUAL_METER_DESCRIPTION', 'IMPORT_VIRTUAL_METER_DESCRIPTION_MORE',
  'IMPORT_VIRTUAL_METER_FORMAT_HINT',
  'IMPORT_OFFLINE_METER_DESCRIPTION', 'IMPORT_OFFLINE_METER_DESCRIPTION_MORE',
  'IMPORT_OFFLINE_METER_FORMAT_HINT',
  'VARIABLE_NAME', 'METER_TYPE', 'METER_NAME', 'IS_INPUT_COUNTED',
  'IS_ENABLED', 'EXPRESSION', 'INPUT_EXPRESSION', 'SELECT_ENERGY_ITEM'
];

// M10 sensor / equipment modules (plan section 8, three-phase core
// resources): SETTING.* keys for the two sensor tabs (sensor / bind point)
// and the five equipment tabs (equipment / bind meter / bind data source /
// bind parameter / bind command) plus their dialogs. SENSOR.* and
// EQUIPMENT.* are top-level namespaces kept in full by KEPT_NAMESPACES
// above.
const M10_SETTING_KEYS = [
  'SENSOR_DESCRIPTION', 'SENSOR_DESCRIPTION_MORE',
  'SENSOR_DIALOG_DESCRIPTION', 'SENSOR_DIALOG_DESCRIPTION_MORE',
  'INPUT_SENSOR_NAME_PLACEHOLDER', 'IMPORT_SENSOR_DESCRIPTION',
  'IMPORT_SENSOR_DESCRIPTION_MORE', 'IMPORT_SENSOR_FORMAT_HINT',
  'PLEASE_SELECT_SENSOR_FIRST',
  'EQUIPMENT_DESCRIPTION', 'EQUIPMENT_DESCRIPTION_MORE',
  'EQUIPMENT_DIALOG_DESCRIPTION', 'EQUIPMENT_DIALOG_DESCRIPTION_MORE',
  'INPUT_EQUIPMENT_NAME_PLACEHOLDER', 'IMPORT_EQUIPMENT_DESCRIPTION',
  'IMPORT_EQUIPMENT_DESCRIPTION_MORE', 'IMPORT_EQUIPMENT_FORMAT_HINT',
  'PLEASE_SELECT_EQUIPMENT_FIRST',
  'IS_OUTPUT_COUNTED', 'INPUT_EFFICIENCY_INDICATOR', 'SELECT_SVG',
  'BIND_METER', 'BIND_METER_DESCRIPTION', 'BIND_METER_DESCRIPTION_MORE',
  'N_S_METER', 'CONFIRM_BIND_METER', 'CONFIRM_BIND_METER_MESSAGE',
  'BIND_DATA_SOURCE', 'BIND_DATA_SOURCE_DESCRIPTION',
  'BIND_DATA_SOURCE_DESCRIPTION_MORE', 'N_S_DATA_SOURCE', 'DATA_SOURCE_LIST',
  'BIND_PARAMETER_DESCRIPTION', 'BIND_PARAMETER_DESCRIPTION_MORE',
  'PARAMETER_DIALOG_DESCRIPTION', 'PARAMETER_DIALOG_DESCRIPTION_MORE'
];

// M11 combined equipment module (plan section 8, three-phase core
// resources): SETTING.* keys for the six tabs (combined equipment / bind
// equipment / bind meter / bind data source / bind parameter / bind
// command) plus their dialogs; the shared BIND_METER / BIND_DATA_SOURCE /
// BIND_COMMAND / PARAMETER_DIALOG wording already lives in the M10 list.
// COMBINED_EQUIPMENT.* is a top-level namespace kept in full by
// KEPT_NAMESPACES above.
const M11_SETTING_KEYS = [
  'COMBINED_EQUIPMENT_DESCRIPTION', 'COMBINED_EQUIPMENT_DESCRIPTION_MORE',
  'COMBINED_EQUIPMENT_DIALOG_DESCRIPTION', 'COMBINED_EQUIPMENT_DIALOG_DESCRIPTION_MORE',
  'INPUT_COMBINED_EQUIPMENT_NAME_PLACEHOLDER',
  'IMPORT_COMBINED_EQUIPMENT_DESCRIPTION', 'IMPORT_COMBINED_EQUIPMENT_DESCRIPTION_MORE',
  'IMPORT_COMBINED_EQUIPMENT_FORMAT_HINT',
  'PLEASE_SELECT_COMBINED_EQUIPMENT_FIRST'
];

// M12 space module (plan section 8, three-phase core resources): SETTING.*
// keys for the space CRUD tab, 15 binding tabs and the space modal.
// SPACE.*, TIMEZONE.* and WORKING_CALENDAR.* are top-level namespaces kept
// in full by KEPT_NAMESPACES above.
const M12_SETTING_KEYS = [
  'SELECT_SPACE', 'PLEASE_SELECT_SPACE_FIRST',
  'ADD_SPACE', 'EDIT_SPACE',
  'SPACE_DESCRIPTION', 'SPACE_DESCRIPTION_MORE',
  'SPACE_DIALOG_DESCRIPTION', 'SPACE_DIALOG_DESCRIPTION_MORE',
  'IMPORT_SPACE_DESCRIPTION', 'IMPORT_SPACE_DESCRIPTION_MORE', 'IMPORT_SPACE_FORMAT_HINT',
  'INPUT_SPACE_NAME_PLACEHOLDER', 'INPUT_SPACE_AREA_PLACEHOLDER',
  'INPUT_SPACE_NUMBER_OF_OCCUPANTS_PLACEHOLDER',
  'INPUT_SPACE_LONGITUDE_PLACEHOLDER', 'INPUT_SPACE_LATITUDE_PLACEHOLDER',
  'TIMEZONE', 'SELECT_TIMEZONE', 'SELECT_CONTACT', 'NUMBER_OF_OCCUPANTS',
  'N_S_SENSOR', 'BIND_SENSOR', 'COMMAND'
];

// M13 tenant module (plan section 8, three-phase core resources): SETTING.*
// keys for the seven tabs (tenant / tenant type / bind meter / bind point /
// bind sensor / bind working calendar / bind command) and their dialogs.
// TENANT.* is a top-level namespace kept in full by KEPT_NAMESPACES above.
const M13_SETTING_KEYS = [
  'TENANT_DESCRIPTION', 'TENANT_DESCRIPTION_MORE',
  'TENANT_DIALOG_DESCRIPTION', 'TENANT_DIALOG_DESCRIPTION_MORE',
  'ADD_TENANT', 'EDIT_TENANT', 'IMPORT_TENANT_DESCRIPTION', 'IMPORT_TENANT_DESCRIPTION_MORE',
  'IMPORT_TENANT_FORMAT_HINT', 'EXPORT_TENANT_DESCRIPTION',
  'EXPORT_TENANT_DESCRIPTION_MORE', 'SELECT_TENANT', 'PLEASE_SELECT_TENANT_FIRST',
  'TENANT_TYPE', 'TENANT_TYPE_DESCRIPTION', 'TENANT_TYPE_DESCRIPTION_MORE',
  'TENANT_TYPE_DIALOG_DESCRIPTION', 'TENANT_TYPE_DIALOG_DESCRIPTION_MORE',
  'ADD_TENANT_TYPE', 'EDIT_TENANT_TYPE', 'TENANT_TYPE_NAME', 'INPUT_TENANT_NAME_PLACEHOLDER',
  'INPUT_TENANT_TYPE_NAME_PLACEHOLDER', 'INPUT_TENANT_TYPE_DESCRIPTION_PLACEHOLDER',
  'SELECT_TENANT_TYPE', 'AREA', 'SIMPLIFIED_CODE', 'ENTER_SIMPLIFIED_CODE',
  'WORKING_CALENDAR', 'SENSOR_LIST'
];

// M14 store module (plan section 8, three-phase core resources): SETTING.*
// keys for the seven tabs (store / store type / bind meter / bind point /
// bind sensor / bind working calendar / bind command) and their dialogs.
// STORE.* is a top-level namespace kept in full by KEPT_NAMESPACES above.
const M14_SETTING_KEYS = [
  'STORE_DESCRIPTION', 'STORE_DESCRIPTION_MORE',
  'STORE_DIALOG_DESCRIPTION', 'STORE_DIALOG_DESCRIPTION_MORE',
  'ADD_STORE', 'EDIT_STORE', 'IMPORT_STORE_DESCRIPTION',
  'IMPORT_STORE_DESCRIPTION_MORE', 'IMPORT_STORE_FORMAT_HINT',
  'SELECT_STORE', 'PLEASE_SELECT_STORE_FIRST', 'INPUT_AREA',
  'INPUT_STORE_NAME_PLACEHOLDER',
  'STORE_TYPE', 'STORE_TYPE_DESCRIPTION', 'STORE_TYPE_DESCRIPTION_MORE',
  'STORE_TYPE_DIALOG_DESCRIPTION', 'STORE_TYPE_DIALOG_DESCRIPTION_MORE',
  'ADD_STORE_TYPE', 'EDIT_STORE_TYPE', 'STORE_TYPE_NAME',
  'INPUT_STORE_TYPE_NAME_PLACEHOLDER', 'INPUT_STORE_TYPE_DESCRIPTION_PLACEHOLDER',
  'SELECT_STORE_TYPE', 'STORE_TYPE_SIMPLIFIED_CODE', 'ENTER_STORE_TYPE_SIMPLIFIED_CODE'
];

// M15 shopfloor module (plan section 8, three-phase core resources):
// SETTING.* keys for the seven tabs (shopfloor / bind meter / bind
// equipment / bind point / bind sensor / bind working calendar / bind
// command) and their dialogs. SHOPFLOOR.* is a top-level namespace kept
// in full by KEPT_NAMESPACES above. Unlike store/tenant, shopfloor has
// no shopfloortype tab; the extra bind-equipment wording lives in the
// SHOPFLOOR namespace.
const M15_SETTING_KEYS = [
  'SHOPFLOOR_DESCRIPTION', 'SHOPFLOOR_DESCRIPTION_MORE',
  'SHOPFLOOR_DIALOG_DESCRIPTION', 'SHOPFLOOR_DIALOG_DESCRIPTION_MORE',
  'INPUT_SHOPFLOOR_NAME_PLACEHOLDER', 'INPUT_SHOPFLOOR_AREA_PLACEHOLDER',
  'INPUT_SHOPFLOOR_DESCRIPTION_PLACEHOLDER',
  'SELECT_SHOPFLOOR_CONTACT_PLACEHOLDER', 'SELECT_SHOPFLOOR_COST_CENTER_PLACEHOLDER',
  'PLEASE_SELECT_SHOPFLOOR_FIRST',
  'IMPORT_SHOPFLOOR_DESCRIPTION', 'IMPORT_SHOPFLOOR_DESCRIPTION_MORE', 'IMPORT_SHOPFLOOR_FORMAT_HINT',
  'EXPORT_SHOPFLOOR_DESCRIPTION', 'EXPORT_SHOPFLOOR_DESCRIPTION_MORE',
  'BIND_SENSOR_DESCRIPTION', 'BIND_SENSOR_DESCRIPTION_MORE'
];

// M16 energy flow diagram module (plan section 8, three-phase core
// resources): SETTING.* keys for the four tabs (energy flow diagram /
// node / link / preview) and their dialogs. ENERGY_FLOW_DIAGRAM.* is a
// top-level namespace kept in full by KEPT_NAMESPACES above, so the
// node/link/preview wording needs no SETTING entries.
const M16_SETTING_KEYS = [
  'ENERGY_FLOW_DIAGRAM_DESCRIPTION', 'ENERGY_FLOW_DIAGRAM_DESCRIPTION_MORE',
  'ENERGY_FLOW_DIAGRAM_DIALOG_DESCRIPTION', 'ENERGY_FLOW_DIAGRAM_DIALOG_DESCRIPTION_MORE',
  'INPUT_ENERGY_FLOW_DIAGRAM_NAME_PLACEHOLDER',
  'INPUT_ENERGY_FLOW_DIAGRAM_NODE_NAME_PLACEHOLDER',
  'SELECT_ENERGY_FLOW_DIAGRAM_SOURCE_NODE_PLACEHOLDER',
  'SELECT_ENERGY_FLOW_DIAGRAM_TARGET_NODE_PLACEHOLDER',
  'SELECT_ENERGY_FLOW_DIAGRAM_METER_PLACEHOLDER',
  'INPUT_ENERGY_FLOW_DIAGRAM_DESCRIPTION_PLACEHOLDER',
  'IMPORT_ENERGY_FLOW_DIAGRAM_DESCRIPTION', 'IMPORT_ENERGY_FLOW_DIAGRAM_DESCRIPTION_MORE',
  'IMPORT_ENERGY_FLOW_DIAGRAM_FORMAT_HINT',
  'EXPORT_ENERGY_FLOW_DIAGRAM_DESCRIPTION', 'EXPORT_ENERGY_FLOW_DIAGRAM_DESCRIPTION_MORE'
];

// M17 svg module (plan section 8, three-phase core resources): SETTING.*
// keys for the two tabs (svg list / preview) and the svg dialog. SVG.* is
// a top-level namespace kept in full by KEPT_NAMESPACES above; the
// SETTING.SELECT_SVG wording is already whitelisted by M10.
const M17_SETTING_KEYS = [
  'SVG_DESCRIPTION', 'SVG_DESCRIPTION_MORE',
  'SVG_DIALOG_DESCRIPTION', 'SVG_DIALOG_DESCRIPTION_MORE',
  'INPUT_SVG_NAME_PLACEHOLDER', 'INPUT_SVG_DESCRIPTION_PLACEHOLDER',
  'IMPORT_SVG_DESCRIPTION', 'IMPORT_SVG_DESCRIPTION_MORE', 'IMPORT_SVG_FORMAT_HINT',
  'EXPORT_SVG_DESCRIPTION', 'EXPORT_SVG_DESCRIPTION_MORE'
];

// M18 distributionsystem module (plan section 8, three-phase core resources):
// SETTING.* keys for the four tabs (system list / distribution circuit /
// bind point / preview) and the two dialogs. DISTRIBUTION_SYSTEM.* is a
// top-level namespace kept in full by KEPT_NAMESPACES above; the shared
// bind-point wording (BIND_POINT, N_S_POINT, TRASH, POINT_LIST, DRAG_TO_*)
// and the CRUD wording (IMPORT/EXPORT/CLONE/SEARCH) are already whitelisted
// by earlier milestones.
const M18_SETTING_KEYS = [
  'DISTRIBUTION_SYSTEM_DESCRIPTION', 'DISTRIBUTION_SYSTEM_DESCRIPTION_MORE',
  'DISTRIBUTION_SYSTEM_DIALOG_DESCRIPTION', 'DISTRIBUTION_SYSTEM_DIALOG_DESCRIPTION_MORE',
  'INPUT_DISTRIBUTION_SYSTEM_NAME_PLACEHOLDER', 'INPUT_DISTRIBUTION_SYSTEM_DESCRIPTION_PLACEHOLDER',
  'IMPORT_DISTRIBUTION_SYSTEM_DESCRIPTION', 'IMPORT_DISTRIBUTION_SYSTEM_DESCRIPTION_MORE',
  'IMPORT_DISTRIBUTION_SYSTEM_FORMAT_HINT',
  'EXPORT_DISTRIBUTION_SYSTEM_DESCRIPTION', 'EXPORT_DISTRIBUTION_SYSTEM_DESCRIPTION_MORE',
  'PLEASE_SELECT_DISTRIBUTION_CIRCUIT_FIRST'
];

// M19 menu module (plan section 8, settings core resources):
// SETTING.* keys for the menu tree page (single tab) and its edit dialog.
// MENU.* is a top-level namespace kept in full by KEPT_NAMESPACES above
// (menu.name values are keys inside it, e.g. MENU.SETTINGS.MENU); the
// shared CRUD wording (ID/NAME/ACTION/EDIT/CANCEL/SAVE/INPUT_NAME) and
// YES/NO are already whitelisted by earlier milestones.
const M19_SETTING_KEYS = [
  'MENU_DESCRIPTION', 'MENU_DESCRIPTION_MORE',
  'SELECT_MENU', 'CURRENT_SELECTED_MENU', 'CHILD_MENUS',
  'PARENT_MENU', 'IS_HIDDEN',
  'MENU_DIALOG_DESCRIPTION', 'MENU_DIALOG_DESCRIPTION_MORE',
  'INPUT_MENU_DISPLAY_NAME_PLACEHOLDER', 'EDIT_MENU'
];

// M20 knowledgefile module (plan section 8, settings core resources):
// SETTING.* keys for the single knowledge-file tab (description banner and
// the delete toast template name). KNOWLEDGEFILE.* is a top-level namespace
// kept in full by KEPT_NAMESPACES above; the shared CRUD wording
// (ID/NAME/ACTION/DELETE/RESTORE/RESTORE_SUCCESS) is already whitelisted.
const M20_SETTING_KEYS = [
  'KNOWLEDGE_FILE_DESCRIPTION', 'KNOWLEDGE_FILE_DESCRIPTION_MORE',
  'KNOWLEDGEFILE',
  'INVALID_INPUT_HINT', 'CLICK_OR_DROP_FILES', 'FILE_TYPE_NOT_ALLOWED', 'FILE_TOO_LARGE'
];

// M21: working calendar list + non working day + batch weekend
const M21_SETTING_KEYS = [
  'WORKING_CALENDAR_DESCRIPTION', 'WORKING_CALENDAR_DESCRIPTION_MORE',
  'WORKING_CALENDAR_DIALOG_DESCRIPTION', 'WORKING_CALENDAR_DIALOG_DESCRIPTION_MORE',
  'INPUT_WORKING_CALENDAR_NAME_PLACEHOLDER', 'INPUT_WORKING_CALENDAR_DESCRIPTION_PLACEHOLDER',
  'IMPORT_WORKING_CALENDAR_DESCRIPTION', 'IMPORT_WORKING_CALENDAR_DESCRIPTION_MORE',
  'IMPORT_WORKING_CALENDAR_FORMAT_HINT',
  'NON_WORKING_DAY', 'ADD_NON_WORKING_DAY', 'EDIT_NON_WORKING_DAY',
  'BATCH_ADD_WEEKEND', 'INPUT_NON_WORKING_DAY_DESCRIPTION_PLACEHOLDER',
  'START_DATE', 'END_DATE', 'START_DATE_AFTER_END_DATE', 'NO_WEEKEND_IN_RANGE',
  'BATCH_ADD_RESULT'
];

// M22: user list + new user approval (protected-super-admin wording)
const M22_SETTING_KEYS = [
  'USER', 'UNLOCK', 'NOT_NULLABLE'
];

// M24: api key list + dialog (created / expires time columns)
const M24_SETTING_KEYS = [
  'CREATED_TIME', 'EXPIRES_TIME'
];

// M26: command list + dialog (add / edit titles, import format hint)
const M26_SETTING_KEYS = [
  'ADD_COMMAND', 'EDIT_COMMAND', 'IMPORT_COMMAND_FORMAT_HINT'
];

// M27: control mode list + dialog (add / edit titles, is-active / power-value
// columns, overlap & full-day coverage errors, import format hint)
const M27_SETTING_KEYS = [
  'CONTROL_MODE_LIST', 'ADD_CONTROL_MODE', 'EDIT_CONTROL_MODE',
  'IMPORT_CONTROL_MODE_FORMAT_HINT', 'IS_ACTIVE', 'POWER_VALUE',
  'TIME_PERIOD_OVERLAP_ERROR', 'CONTROL_MODE_NOT_FULL_DAY_COVERAGE'
];

// M28: IoT SIM card toaster wording (the IOTSIMCARD namespace itself is a
// top-level namespace kept in full by KEPT_NAMESPACES above)
const M28_SETTING_KEYS = [
  'IOTSIMCARD'
];

// M29: microgrid list + dialog (add / edit / import titles, microgrid
// selector wording; the MICROGRID namespace itself is kept in full above)
const M29_SETTING_KEYS = [
  'ADD_MICROGRID', 'EDIT_MICROGRID', 'IMPORT_MICROGRID_FORMAT_HINT',
  'SELECT_MICROGRID', 'PLEASE_SELECT_MICROGRID_FIRST', 'N_S_USER', 'OK'
];

// M30: virtual power plant list + dialog (add / edit / import titles,
// cost center / balancing price point / svg selectors, bind microgrid
// wording; the VIRTUAL_POWER_PLANT namespace itself is kept in full above)
const M30_SETTING_KEYS = [
  'ADD_VIRTUAL_POWER_PLANT', 'EDIT_VIRTUAL_POWER_PLANT',
  'IMPORT_VIRTUAL_POWER_PLANT_FORMAT_HINT', 'SELECT_VIRTUAL_POWER_PLANT',
  'BIND_MICROGRID', 'N_S_MICROGRID', 'MICROGRID_LIST'
];

// M31: energy storage power station list + dialog (add / edit / import
// titles, station / container / contact selectors, bind wording; the
// ENERGY_STORAGE_POWER_STATION namespace itself is kept in full above;
// N_S_USER / SELECT_DATE / INVALID_FORMAT / SEARCH / IMPORT / EXPORT /
// CLONE are already whitelisted by earlier milestones)
const M31_SETTING_KEYS = [
  'ADD_ENERGY_STORAGE_POWER_STATION', 'EDIT_ENERGY_STORAGE_POWER_STATION',
  'IMPORT_ENERGY_STORAGE_POWER_STATION_FORMAT_HINT',
  'SELECT_ENERGY_STORAGE_POWER_STATION', 'BIND_ENERGY_STORAGE_CONTAINER',
  'N_S_ENERGY_STORAGE_CONTAINER', 'SELECT_ENERGY_STORAGE_CONTAINER',
  'ENERGY_STORAGE_CONTAINER_LIST', 'SELECT_CONTACT'
];

// M32: wind farm list + dialog (add / edit / import titles; the
// WIND_FARM namespace itself is kept in full above and the shared
// CRUD / contact / cost center wording is already whitelisted by
// earlier milestones)
const M32_SETTING_KEYS = [
  'ADD_WIND_FARM', 'EDIT_WIND_FARM', 'IMPORT_WIND_FARM_FORMAT_HINT'
];

// M33: email server list + edit dialog (tab heading, add / edit titles,
// column labels and the host / port / user name / password / from-addr
// input hints); the shared CRUD wording (ID/EDIT/ACTION/CANCEL/SAVE) and
// USER.PASSWORD are already whitelisted by earlier milestones
const M33_SETTING_KEYS = [
  'EMAIL_SERVER', 'ADD_EMAIL_SERVER', 'EDIT_EMAIL_SERVER',
  'HOST', 'PORT', 'REQUIRES_AUTHENTICATION', 'USER_NAME', 'FROM_ADDR',
  'INPUT_HOST', 'INPUT_PORT', 'INVALID_PORT',
  'INPUT_USER_NAME', 'INVALID_USER_NAME',
  'INPUT_PASSWORD', 'INVALID_PASSWORD',
  'INPUT_FROM_ADDR', 'INVALID_FROM_ADDR'
];

// M34: advanced report list + dialog (the ON / OFF cell rendering and the
// import format hint; the ADVANCED_REPORT namespace itself is kept in
// full above, and ID / NAME / EDIT / DELETE / IMPORT / EXPORT / CLONE /
// ACTION / CANCEL / SAVE / SELECT_DATE / INPUT_NAME are already
// whitelisted by earlier milestones)
const M34_SETTING_KEYS = [
  'ON', 'OFF', 'IMPORT_ADVANCED_REPORT_FORMAT_HINT'
];

// M35: energy plan file tab heading (the shared list wording STATUS /
// UPLOAD_TIME / RESTORE / RESTORE_SUCCESS / OFFLINE_METER_FILE is already
// whitelisted by earlier milestones)
const M35_SETTING_KEYS = [
  'ENERGY_PLAN_FILE'
];

// M36: FDD rule import format hint (the FDD namespace is already kept in
// full above and ID / NAME / ACTION / ON / OFF / EDIT / DELETE / EXPORT /
// CLONE / SAVE / CANCEL / IMPORT / INPUT_NAME / NOT_NULLABLE are already
// whitelisted by earlier milestones)
const M36_SETTING_KEYS = [
  'IMPORT_RULE_FORMAT_HINT'
];

// M41: photovoltaic power station tab / dialog wording (the
// PHOTOVOLTAIC_POWER_STATION namespace is kept in full above and NAME /
// DESCRIPTION / BIND_DATA_SOURCE / N_S_DATA_SOURCE / DATA_SOURCE_LIST /
// N_S_USER / SELECT_CONTACT / COSTCENTER etc. are already whitelisted by
// earlier milestones)
const M41_SETTING_KEYS = [
  'ADD_PHOTOVOLTAIC_POWER_STATION',
  'EDIT_PHOTOVOLTAIC_POWER_STATION',
  'SELECT_PHOTOVOLTAIC_POWER_STATION',
  'IMPORT_PHOTOVOLTAIC_POWER_STATION_FORMAT_HINT'
];

// M42: energy storage container tab / dialog wording (the
// ENERGY_STORAGE_CONTAINER namespace is kept in full above and NAME /
// DESCRIPTION / BIND_DATA_SOURCE / BIND_COMMAND / N_S_DATA_SOURCE /
// N_S_POINT / SELECT_CONTACT / SELECT_ENERGY_STORAGE_CONTAINER /
// PEAK_TYPE / END_TIME_SHOULD_BE_AFTER_START_TIME /
// TIME_PERIOD_OVERLAP_ERROR etc. are already whitelisted by earlier
// milestones)
const M42_SETTING_KEYS = [
  'ADD_ENERGY_STORAGE_CONTAINER',
  'EDIT_ENERGY_STORAGE_CONTAINER',
  'IMPORT_ENERGY_STORAGE_CONTAINER_FORMAT_HINT',
  'PLEASE_SELECT_ENERGY_STORAGE_CONTAINER_FIRST',
  'SCHEDULE',
  'SCHEDULE_START_TIME',
  'SCHEDULE_END_TIME',
  'SCHEDULE_POWER'
];

// Top-level string keys kept for the shell (topbar / login / footer)
const KEPT_TOP_LEVEL = ['MY_EMS_NAME', 'LANGUAGE', 'FULLSCREEN', 'EXITFULLSCREEN', 'LOGOUT'];

// New keys introduced by this project (must exist in all 20 languages)
const NEW_COMMON_KEYS = {
  en: {
    HOME: 'Home',
    FEATURE_IN_DEVELOPMENT: 'This feature is under development.',
    CANCEL: 'Cancel',
    SAVE: 'Save'
  },
  zh_CN: {
    HOME: '首页',
    FEATURE_IN_DEVELOPMENT: '功能开发中。',
    CANCEL: '取消',
    SAVE: '保存'
  },
  zh_TW: {
    HOME: '首頁',
    FEATURE_IN_DEVELOPMENT: '功能開發中。',
    CANCEL: '取消',
    SAVE: '儲存'
  },
  de: {
    HOME: 'Startseite',
    FEATURE_IN_DEVELOPMENT: 'Diese Funktion wird entwickelt.',
    CANCEL: 'Abbrechen',
    SAVE: 'Speichern'
  },
  fr: {
    HOME: 'Accueil',
    FEATURE_IN_DEVELOPMENT: 'Cette fonctionnalite est en cours de developpement.',
    CANCEL: 'Annuler',
    SAVE: 'Enregistrer'
  },
  es: {
    HOME: 'Inicio',
    FEATURE_IN_DEVELOPMENT: 'Esta funcion esta en desarrollo.',
    CANCEL: 'Cancelar',
    SAVE: 'Guardar'
  },
  ru: {
    HOME: 'Главная',
    FEATURE_IN_DEVELOPMENT: 'Эта функция в разработке.',
    CANCEL: 'Отмена',
    SAVE: 'Сохранить'
  },
  ar: {
    HOME: 'الرئيسية',
    FEATURE_IN_DEVELOPMENT: 'هذه الميزة قيد التطوير.',
    CANCEL: 'إلغاء',
    SAVE: 'حفظ'
  },
  fa: {
    HOME: 'خانه',
    FEATURE_IN_DEVELOPMENT: 'این قابلیت در حال توسعه است.',
    CANCEL: 'لغو',
    SAVE: 'ذخیره'
  },
  vi: {
    HOME: 'Trang chu',
    FEATURE_IN_DEVELOPMENT: 'Tinh nang nay dang phat trien.',
    CANCEL: 'Huy',
    SAVE: 'Luu'
  },
  th: {
    HOME: 'หน้าแรก',
    FEATURE_IN_DEVELOPMENT: 'ฟีเจอร์นี้อยู่ระหว่างการพัฒนา.',
    CANCEL: 'ยกเลิก',
    SAVE: 'บันทึก'
  },
  tr: {
    HOME: 'Ana Sayfa',
    FEATURE_IN_DEVELOPMENT: 'Bu ozellik gelistirilmektedir.',
    CANCEL: 'Iptal',
    SAVE: 'Kaydet'
  },
  ms: {
    HOME: 'Laman Utama',
    FEATURE_IN_DEVELOPMENT: 'Ciri ini sedang dibangunkan.',
    CANCEL: 'Batal',
    SAVE: 'Simpan'
  },
  id: {
    HOME: 'Beranda',
    FEATURE_IN_DEVELOPMENT: 'Fitur ini sedang dikembangkan.',
    CANCEL: 'Batal',
    SAVE: 'Simpan'
  },
  pt: {
    HOME: 'Inicio',
    FEATURE_IN_DEVELOPMENT: 'Este recurso esta em desenvolvimento.',
    CANCEL: 'Cancelar',
    SAVE: 'Guardar'
  },
  ko_KR: {
    HOME: '홈',
    FEATURE_IN_DEVELOPMENT: '이 기능은 개발 중이다.',
    CANCEL: '취소',
    SAVE: '저장'
  },
  it: {
    HOME: 'Home',
    FEATURE_IN_DEVELOPMENT: 'Questa funzione e in fase di sviluppo.',
    CANCEL: 'Annulla',
    SAVE: 'Salva'
  },
  pol: {
    HOME: 'Strona glowna',
    FEATURE_IN_DEVELOPMENT: 'Ta funkcja jest w trakcie rozwoju.',
    CANCEL: 'Anuluj',
    SAVE: 'Zapisz'
  },
  nl: {
    HOME: 'Startpagina',
    FEATURE_IN_DEVELOPMENT: 'Deze functie is in ontwikkeling.',
    CANCEL: 'Annuleren',
    SAVE: 'Opslaan'
  },
  jp: {
    HOME: 'ホーム',
    FEATURE_IN_DEVELOPMENT: 'この機能は開発中です。',
    CANCEL: 'キャンセル',
    SAVE: '保存'
  }
};

function loadBundle(lang) {
  const file = path.join(legacyDir, lang + '.js');
  if (!fs.existsSync(file)) {
    throw new Error('Legacy translation file not found: ' + file);
  }
  const code = fs.readFileSync(file, 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(code, sandbox, { filename: file, timeout: 5000 });
  const bundle = sandbox.window.myemsAdminTranslations &&
    sandbox.window.myemsAdminTranslations[lang];
  if (!bundle) {
    throw new Error('Bundle for "' + lang + '" not found in ' + file);
  }
  return bundle;
}

function flattenKeys(obj, prefix, out) {
  Object.keys(obj).forEach((key) => {
    const full = prefix ? prefix + '.' + key : key;
    const value = obj[key];
    if (value && typeof value === 'object') {
      flattenKeys(value, full, out);
    } else {
      out.push(full);
    }
  });
  return out;
}

function getValue(bundle, dottedKey) {
  return dottedKey.split('.').reduce((acc, part) => (acc == null ? acc : acc[part]), bundle);
}

function setValue(target, dottedKey, value) {
  const parts = dottedKey.split('.');
  let node = target;
  for (let i = 0; i < parts.length - 1; i += 1) {
    if (typeof node[parts[i]] !== 'object' || node[parts[i]] === null) {
      node[parts[i]] = {};
    }
    node = node[parts[i]];
  }
  node[parts[parts.length - 1]] = value;
}

// angular-translate uses {{param}} interpolation, vue-i18n uses {param};
// normalize placeholders so translated strings with parameters keep working
function normalizeInterpolation(value) {
  if (typeof value === 'string') {
    return value.replace(/\{\{(\w+)\}\}/g, '{$1}');
  }
  if (value && typeof value === 'object') {
    Object.keys(value).forEach((key) => {
      value[key] = normalizeInterpolation(value[key]);
    });
  }
  return value;
}

function buildMessages(bundle, lang, enKeys) {
  const messages = {};
  KEPT_NAMESPACES.forEach((ns) => {
    if (bundle[ns] && typeof bundle[ns] === 'object') {
      messages[ns] = JSON.parse(JSON.stringify(bundle[ns]));
    } else {
      // Legacy file lacks the whole namespace: copy from en
      messages[ns] = JSON.parse(JSON.stringify(getValue(enBundleCache, ns) || {}));
    }
  });
  KEPT_TOP_LEVEL.forEach((key) => {
    if (typeof bundle[key] === 'string') {
      messages[key] = bundle[key];
    } else if (typeof getValue(enBundleCache, key) === 'string') {
      messages[key] = getValue(enBundleCache, key);
    }
  });
  // M19 menu-label translation keys: tbl_menus.name values are English
  // phrases ("Space Data", "Meter Data", ...) stored as root-level string
  // keys in the legacy bundle and translated per language. Copy them all so
  // the settings menu page can translate DB menu names (the backfill pass
  // below fills any language that omits a key from en).
  Object.keys(bundle).forEach((key) => {
    if (typeof bundle[key] === 'string') {
      messages[key] = bundle[key];
    }
  });
  // The legacy en bundle lacks MENU.SETTINGS.DOWNLOAD_OFFLINE_METER_TEMPLATE
  // (only zh_CN / zh_TW define it). Inject the English label for the other
  // languages so the offline meter file tab never renders a raw key; the
  // backfill pass below propagates it to every remaining bundle.
  if (getValue(messages, 'MENU.SETTINGS.DOWNLOAD_OFFLINE_METER_TEMPLATE') === undefined) {
    if (!messages.MENU) {
      messages.MENU = {};
    }
    if (!messages.MENU.SETTINGS) {
      messages.MENU.SETTINGS = {};
    }
    messages.MENU.SETTINGS.DOWNLOAD_OFFLINE_METER_TEMPLATE = 'Download Offline Meter Template';
  }
  // The legacy bundles lack ENERGY_FLOW_DIAGRAM.SELECT_SOURCE_NODE and
  // ENERGY_FLOW_DIAGRAM.SELECT_TARGET_NODE even though
  // views/settings/energyflowdiagram/energyflowdiagramlink.model.html uses
  // them for the link dialog required-field errors (angular-translate
  // rendered the raw key). Inject the wording here so the Vue port never
  // renders a raw key; zh_CN / zh_TW get a translation, the other
  // languages fall back to the English text.
  const EFD_MISSING_KEYS = {
    SELECT_SOURCE_NODE: {
      zh_CN: '请选择源节点',
      zh_TW: '請選擇源節點'
    },
    SELECT_TARGET_NODE: {
      zh_CN: '请选择目标节点',
      zh_TW: '請選擇目標節點'
    }
  };
  const EFD_MISSING_EN = {
    SELECT_SOURCE_NODE: 'Please select source node',
    SELECT_TARGET_NODE: 'Please select target node'
  };
  if (!messages.ENERGY_FLOW_DIAGRAM || typeof messages.ENERGY_FLOW_DIAGRAM !== 'object') {
    messages.ENERGY_FLOW_DIAGRAM = {};
  }
  Object.keys(EFD_MISSING_EN).forEach((key) => {
    if (messages.ENERGY_FLOW_DIAGRAM[key] === undefined) {
      messages.ENERGY_FLOW_DIAGRAM[key] =
        (EFD_MISSING_KEYS[key] && EFD_MISSING_KEYS[key][lang]) || EFD_MISSING_EN[key];
    }
  });
  // Phase 2 (M6): SETTING.* kept by whitelist, missing values fall back to en
  const settingSource = bundle.SETTING && typeof bundle.SETTING === 'object' ? bundle.SETTING : {};
  const enSetting = (enBundleCache && enBundleCache.SETTING) || {};
  messages.SETTING = {};
  [
    ...PHASE2_SETTING_KEYS,
    ...M7_TARIFF_SETTING_KEYS,
    ...M7_EMISSION_FACTOR_SETTING_KEYS,
    ...M7_COSTCENTER_SETTING_KEYS,
    ...M7_CONTACT_GATEWAY_SETTING_KEYS,
    ...M8_SETTING_KEYS,
    ...M9_SETTING_KEYS,
    ...M10_SETTING_KEYS,
    ...M11_SETTING_KEYS,
    ...M12_SETTING_KEYS,
    ...M13_SETTING_KEYS,
    ...M14_SETTING_KEYS,
    ...M15_SETTING_KEYS,
    ...M16_SETTING_KEYS,
    ...M17_SETTING_KEYS,
    ...M18_SETTING_KEYS,
    ...M19_SETTING_KEYS,
    ...M20_SETTING_KEYS,
    ...M21_SETTING_KEYS,
    ...M22_SETTING_KEYS,
    ...M24_SETTING_KEYS,
    ...M26_SETTING_KEYS,
    ...M27_SETTING_KEYS,
    ...M28_SETTING_KEYS,
    ...M29_SETTING_KEYS,
    ...M30_SETTING_KEYS,
    ...M31_SETTING_KEYS,
    ...M32_SETTING_KEYS,
    ...M33_SETTING_KEYS,
    ...M34_SETTING_KEYS,
    ...M35_SETTING_KEYS,
    ...M36_SETTING_KEYS,
    ...M41_SETTING_KEYS,
    ...M42_SETTING_KEYS
  ].forEach((key) => {
    const value = settingSource[key] !== undefined ? settingSource[key] : enSetting[key];
    if (value !== undefined) {
      messages.SETTING[key] = value;
    } else {
      console.warn('[warn] SETTING.' + key + ' missing in ' + lang + ' and en');
    }
  });
  // Inject the new COMMON keys (overwrite if a legacy value collides)
  Object.keys(NEW_COMMON_KEYS[lang]).forEach((key) => {
    if (!messages.COMMON || typeof messages.COMMON !== 'object') {
      messages.COMMON = {};
    }
    messages.COMMON[key] = NEW_COMMON_KEYS[lang][key];
  });
  // Backfill keys missing compared to en
  // NOTE: keys containing literal dots (e.g. TIMEZONE.U.S. Eastern Standard Time)
  // cannot be resolved via naive split('.'); use flattenKeys-based comparison.
  let backfilled = 0;
  if (enKeys.length > 0) {
    const langKeySet = new Set(flattenKeys(messages, '', []));
    enKeys.forEach((dottedKey) => {
      if (!langKeySet.has(dottedKey)) {
        // Resolve value from enMessagesCache via flattenKeys traversal
        const parts = dottedKey.split('.');
        let value;
        // Try naive split first (fast path for normal keys)
        value = parts.reduce(
          (acc, part) => (acc == null ? acc : acc[part]),
          enMessagesCache
        );
        if (value === undefined) {
          // Fallback: find the value by walking known namespaces
          const ns = parts[0];
          const subKey = parts.slice(1).join('.');
          if (enMessagesCache[ns] && typeof enMessagesCache[ns] === 'object') {
            value = enMessagesCache[ns][subKey];
          }
        }
        if (value !== undefined) {
          // Use setValue for normal keys; special handling for keys whose
          // sub-names contain literal dots (e.g. TIMEZONE.U.S. Eastern ...).
          const ns = dottedKey.substring(0, dottedKey.indexOf('.'));
          const subKey = dottedKey.substring(dottedKey.indexOf('.') + 1);
          if (subKey.includes('.') && !getValue(messages, dottedKey) && messages[ns] && messages[ns][subKey] === undefined) {
            // Dotted key like TIMEZONE.U.S. Mountain Standard Time
            if (!messages[ns] || typeof messages[ns] !== 'object') {
              messages[ns] = {};
            }
            messages[ns][subKey] = value;
          } else {
            setValue(messages, dottedKey, value);
          }
          langKeySet.add(dottedKey);
          backfilled += 1;
        }
      }
    });
  }
  return { messages, backfilled };
}

let enBundleCache = null;
let enMessagesCache = null;
let enKeysCache = null;

function run() {
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }
  // en is the reference bundle for the consistency check
  enBundleCache = loadBundle('en');
  const enBuild = buildMessages(enBundleCache, 'en', []);
  enMessagesCache = normalizeInterpolation(enBuild.messages);
  enKeysCache = flattenKeys(enMessagesCache, '', []);

  const report = [];
  LANGUAGES.forEach((lang) => {
    const bundle = loadBundle(lang);
    const { messages: rawMessages, backfilled } = buildMessages(bundle, lang, enKeysCache);
    const messages = normalizeInterpolation(rawMessages);
    const keys = flattenKeys(messages, '', []);
    const missingInEn = keys.filter((k) => !enKeysCache.includes(k) && !k.startsWith('COMMON.'));
    const outFile = path.join(outDir, lang + '.json');
    fs.writeFileSync(outFile, JSON.stringify(messages, null, 2) + '\n', 'utf8');
    report.push({ lang, keys: keys.length, backfilled, extraVsEn: missingInEn.length });
    if (missingInEn.length > 0) {
      console.warn('[warn] ' + lang + ' has ' + missingInEn.length + ' keys absent from en: ' +
        missingInEn.slice(0, 5).join(', ') + (missingInEn.length > 5 ? ' ...' : ''));
    }
  });

  // Final assertion: every language must cover the en key set completely
  // Uses flattenKeys instead of getValue because some key segments contain
  // literal dots (e.g. TIMEZONE keys like "U.S. Mountain Standard Time").
  let failures = 0;
  LANGUAGES.forEach((lang) => {
    const messages = JSON.parse(fs.readFileSync(path.join(outDir, lang + '.json'), 'utf8'));
    const langKeySet = new Set(flattenKeys(messages, '', []));
    const missing = enKeysCache.filter((k) => !langKeySet.has(k));
    if (missing.length > 0) {
      failures += 1;
      console.error('[FAIL] ' + lang + ' still missing ' + missing.length + ' en keys: ' +
        missing.slice(0, 10).join(', '));
    }
  });
  if (failures > 0) {
    process.exit(1);
  }

  console.table(report);
  console.log('[ok] ' + LANGUAGES.length + ' locale files written to ' + outDir +
    ' (en baseline: ' + enKeysCache.length + ' keys)');
}

run();

<template>
  <!-- Time-of-use dynamic table, a port of the #touTable block in
       views/settings/tariff/tariff.model.html (and the emission factor twin).
       The template row (hour/min/second selects + optional peak type + a
       numeric column) lives here; the parent modal owns the rows array, the
       add/delete validation and the error banner. Legacy parity: the
       template resets to 00:00:00 - 23:59:59 after every successful add. -->
  <table
    v-show="visible"
    class="footable table table-bordered table-hover"
  >
    <thead>
      <tr>
        <th class="text-center">
          {{ t('SETTING.TIME_OF_USE_START_TIME') }}
        </th>
        <th class="text-center">
          {{ t('SETTING.TIME_OF_USE_END_TIME') }}
        </th>
        <th
          v-if="showPeakType"
          class="text-center"
        >
          {{ t('SETTING.PEAK_TYPE') }}
        </th>
        <th class="text-center">
          {{ numericLabel }}
        </th>
        <th class="text-center">
          {{ t('SETTING.ACTION') }}
        </th>
      </tr>
      <tr>
        <td class="text-center sm">
          <div>
            <TimeSelect
              v-model="temp.start_hour"
              :options="hourOptions"
            />
            :
            <TimeSelect
              v-model="temp.start_min"
              :options="minSecOptions"
            />
            :
            <TimeSelect
              v-model="temp.start_second"
              :options="minSecOptions"
            />
          </div>
        </td>
        <td class="text-center sm">
          <div>
            <TimeSelect
              v-model="temp.end_hour"
              :options="hourOptions"
            />
            :
            <TimeSelect
              v-model="temp.end_min"
              :options="minSecOptions"
            />
            :
            <TimeSelect
              v-model="temp.end_second"
              :options="minSecOptions"
            />
          </div>
        </td>
        <td
          v-if="showPeakType"
          class="text-center sm"
        >
          <select
            v-model="temp.peak_type"
            class="form-control input-sm sm"
          >
            <option value="toppeak">
              {{ t('COMMON.TARIFF.TOPPEAK') }}
            </option>
            <option value="onpeak">
              {{ t('COMMON.TARIFF.ONPEAK') }}
            </option>
            <option value="midpeak">
              {{ t('COMMON.TARIFF.MIDPEAK') }}
            </option>
            <option value="offpeak">
              {{ t('COMMON.TARIFF.OFFPEAK') }}
            </option>
            <option value="deep">
              {{ t('COMMON.TARIFF.DEEP') }}
            </option>
          </select>
        </td>
        <td class="text-center sm">
          <input
            v-model="temp[numericKey]"
            type="number"
            min="0"
            :step="numericStep"
            class="form-control input-sm"
            :placeholder="numericLabel"
          >
        </td>
        <td class="text-center sm">
          <a
            v-write
            class="btn btn-primary btn-rounded btn-xs"
            href="#"
            @click.prevent="onAdd"
          >{{ t('SETTING.ADD') }}</a>
        </td>
      </tr>
    </thead>
    <tbody>
      <tr
        v-for="(row, index) in rows"
        :key="index"
      >
        <td class="text-center sm">
          {{ row.start_time_of_day }}
        </td>
        <td class="text-center sm">
          {{ row.end_time_of_day }}
        </td>
        <td
          v-if="showPeakType"
          class="text-center sm"
        >
          {{ t(PEAK_TYPE_LABEL[row.peak_type]) }}
        </td>
        <td class="text-center sm">
          {{ row[numericKey] }}
        </td>
        <td class="text-center sm">
          <a
            v-write
            class="btn btn-danger btn-rounded btn-xs"
            href="#"
            @click.prevent="$emit('remove', index)"
          >{{ t('SETTING.DELETE') }}</a>
        </td>
      </tr>
    </tbody>
  </table>
</template>

<script setup>
import { reactive } from 'vue';
import { useI18n } from 'vue-i18n';
import TimeSelect from './TimeSelect.vue';

// Peak type value -> COMMON.TARIFF.* translation key (legacy PEAK_TYPE const).
const PEAK_TYPE_LABEL = {
  toppeak: 'COMMON.TARIFF.TOPPEAK',
  onpeak: 'COMMON.TARIFF.ONPEAK',
  midpeak: 'COMMON.TARIFF.MIDPEAK',
  offpeak: 'COMMON.TARIFF.OFFPEAK',
  deep: 'COMMON.TARIFF.DEEP'
};

const props = defineProps({
  rows: { type: Array, required: true },
  visible: { type: Boolean, default: true },
  showPeakType: { type: Boolean, default: false },
  // which numeric column the row carries: 'price' (tariff) or 'factor' (emission)
  numericKey: { type: String, default: 'price' },
  // numeric input granularity: tariff price 1e-8, emission factor 1e-6 (legacy)
  numericStep: { type: String, default: '0.00000001' },
  numericLabel: { type: String, default: '' }
});

const emit = defineEmits(['add', 'remove']);

const { t } = useI18n();

const hourOptions = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const minSecOptions = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

// legacy $scope.t defaults: 00:00:00 -> 23:59:59, midpeak, price 0.5
function defaultTemp() {
  return {
    start_hour: '00',
    start_min: '00',
    start_second: '00',
    end_hour: '23',
    end_min: '59',
    end_second: '59',
    peak_type: 'midpeak',
    price: 0.5,
    factor: 0.5,
    // control mode reuses this table with numeric-key 'power_value'
    power_value: 5
  };
}

const temp = reactive(defaultTemp());

// Compose the HH:mm:ss strings the parent validates and stores (legacy add()).
function onAdd() {
  if (props.showPeakType && (temp.peak_type == null || temp.peak_type === '')) {
    return;
  }
  if (temp[props.numericKey] == null || temp[props.numericKey] === '') {
    return;
  }
  const row = {
    start_time_of_day: temp.start_hour + ':' + temp.start_min + ':' + temp.start_second,
    end_time_of_day: temp.end_hour + ':' + temp.end_min + ':' + temp.end_second,
    [props.numericKey]: temp[props.numericKey]
  };
  if (props.showPeakType) {
    row.peak_type = temp.peak_type;
  }
  emit('add', row);
}

// The parent calls this after a successful push to reset the template row.
defineExpose({ reset: () => Object.assign(temp, defaultTemp()) });
</script>

<style scoped>
.sm {
  font-size: 12px;
}
td.sm select,
td.sm input {
  display: inline-block;
  width: auto;
}
</style>

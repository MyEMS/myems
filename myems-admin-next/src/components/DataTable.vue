<template>
  <div>
    <table class="footable table table-bordered table-hover">
      <thead>
        <tr>
          <th
            v-for="col in columns"
            :key="col.key"
            class="text-center"
            :class="{ 'footable-sorted': sortKey === col.key }"
            @click="onSort(col)"
          >
            {{ col.label }}
            <i
              v-if="col.sortable !== false"
              class="fa"
              :class="sortIcon(col)"
            />
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="(row, index) in pagedRows"
          :key="rowKey(row, index)"
        >
          <td
            v-for="col in columns"
            :key="col.key"
            class="text-center"
          >
            <slot
              :name="'cell-' + col.key"
              :row="row"
            >
              {{ cellText(row, col.key) }}
            </slot>
          </td>
        </tr>
        <tr v-if="pagedRows.length === 0">
          <td
            :colspan="columns.length"
            class="text-center"
          >
            {{ emptyText }}
          </td>
        </tr>
      </tbody>
      <!-- legacy footable tfoot: hide-if-no-paging -->
      <tfoot v-if="pageCount > 1">
        <tr>
          <td :colspan="columns.length">
            <ul class="pagination pull-right">
              <li
                v-for="page in pageCount"
                :key="page"
                :class="{ active: page === pageRef }"
              >
                <a
                  href="#"
                  @click.prevent="goto(page)"
                >{{ page }}</a>
              </li>
            </ul>
          </td>
        </tr>
      </tfoot>
    </table>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';

// Generic list table replacing the legacy footable jQuery plugin
// (js/plugins/footable/*) used by myems-admin CRUD pages:
// - header click toggles asc/desc, numeric columns compare by value
//   (legacy data-sort="true" + th data-type="numeric")
// - fixed page size (legacy data-page-size="15") with the same
//   Inspinia ul.pagination markup rendered inside tfoot.hide-if-no-paging
// Cells render row[col.key] by default; use the "cell-<key>" scoped slot
// for action buttons or nested values (e.g. energy_category.name).

const props = defineProps({
  columns: { type: Array, required: true },
  rows: { type: Array, required: true },
  pageSize: { type: Number, default: 15 },
  emptyText: { type: String, default: '' }
});

const sortKey = ref('');
const sortDir = ref(1);
const pageRef = ref(1);

const sortedRows = computed(() => {
  if (!sortKey.value) {
    return props.rows;
  }
  const col = props.columns.find((c) => c.key === sortKey.value);
  const factor = sortDir.value;
  return [...props.rows].sort((a, b) => {
    let va = a[sortKey.value];
    let vb = b[sortKey.value];
    if (col && col.numeric) {
      va = parseFloat(va);
      vb = parseFloat(vb);
      if (Number.isNaN(va)) va = 0;
      if (Number.isNaN(vb)) vb = 0;
      return (va - vb) * factor;
    }
    va = va == null ? '' : String(va);
    vb = vb == null ? '' : String(vb);
    return va.localeCompare(vb) * factor;
  });
});

const pageCount = computed(() => Math.max(1, Math.ceil(sortedRows.value.length / props.pageSize)));

const pagedRows = computed(() => {
  const start = (pageRef.value - 1) * props.pageSize;
  return sortedRows.value.slice(start, start + props.pageSize);
});

// keep the current page valid when rows shrink (e.g. after a delete)
watch(
  () => props.rows.length,
  () => {
    if (pageRef.value > pageCount.value) {
      pageRef.value = pageCount.value;
    }
  }
);

function onSort(col) {
  if (col.sortable === false) {
    return;
  }
  if (sortKey.value === col.key) {
    sortDir.value = -sortDir.value;
  } else {
    sortKey.value = col.key;
    sortDir.value = 1;
  }
  pageRef.value = 1;
}

function sortIcon(col) {
  if (sortKey.value !== col.key) {
    return 'fa-sort';
  }
  return sortDir.value === 1 ? 'fa-sort-asc' : 'fa-sort-desc';
}

function goto(page) {
  pageRef.value = page;
}

function cellText(row, key) {
  const value = row[key];
  return value == null ? '' : value;
}

function rowKey(row, index) {
  return row.id != null ? row.id : index;
}
</script>

<style scoped>
.footable > thead > tr > th {
  cursor: pointer;
}
.footable > thead > tr > th .fa {
  margin-left: 4px;
  opacity: 0.5;
}
</style>

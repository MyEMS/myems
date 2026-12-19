<template>
  <!-- Recursive node of the meter hierarchy, a port of the jstree
       configuration in meter.controller.js (core.multiple=false,
       plugins=["wholerow"], root state.opened=true). jstree is not part of
       the Vue dependencies, so the node markup is hand written: a caret
       toggles the children, clicking the row selects the meter, folder/file
       icons distinguish parents from leaves and the selected row carries the
       wholerow highlight. -->
  <div class="meter-tree-node">
    <div
      class="meter-tree-row"
      :class="{ selected: selectedId === node.id }"
      :style="{ paddingLeft: depth * 16 + 4 + 'px' }"
      @click="onSelect"
    >
      <i
        v-if="hasChildren"
        class="fa meter-tree-caret"
        :class="expanded ? 'fa-caret-down' : 'fa-caret-right'"
        @click.stop="expanded = !expanded"
      />
      <span
        v-else
        class="meter-tree-caret"
      />
      <i
        class="fa meter-tree-icon"
        :class="hasChildren ? (expanded ? 'fa-folder-open' : 'fa-folder') : 'fa-file-o'"
      />
      <span class="meter-tree-label">{{ node.name }}</span>
    </div>
    <div v-if="hasChildren && expanded">
      <MeterTreeNode
        v-for="child in node.children"
        :key="child.id"
        :node="child"
        :selected-id="selectedId"
        :depth="depth + 1"
        @select="onChildSelect"
      />
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';

const props = defineProps({
  // { id, name, children }
  node: { type: Object, required: true },
  selectedId: { type: Number, default: null },
  depth: { type: Number, default: 0 }
});

const emit = defineEmits(['select']);

const hasChildren = computed(() => props.node.children && props.node.children.length > 0);

// legacy jstree: only root nodes were created with state.opened = true
const expanded = ref(props.depth === 0);

function onSelect() {
  emit('select', props.node.id);
}

// bubble the child selection up to the tree root (MeterTreeNode -> TreeViewTab)
function onChildSelect(id) {
  emit('select', id);
}
</script>

<style scoped>
.meter-tree-row {
  cursor: pointer;
  line-height: 24px;
  white-space: nowrap;
}
.meter-tree-row:hover {
  background-color: #f5f5f5;
}
/* legacy jstree wholerow selected row */
.meter-tree-row.selected {
  background-color: #e4e4e4;
}
.meter-tree-caret {
  display: inline-block;
  width: 14px;
  text-align: center;
  color: #666;
}
.meter-tree-icon {
  margin-right: 4px;
  color: #8e8e8e;
}
</style>

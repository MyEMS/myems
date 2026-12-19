<template>
  <!-- Pure-Vue recursive menu tree replacing the legacy jQuery jstree
       (menu.controller.js built treedata and called .jstree()).  Receives the
       flat GET /menus list (each {id, name, parent_menu_id, ...}) and builds a
       parent-child tree from parent_menu_id.  Node labels translate menu.name
       when it is an i18n key (legacy $translate.instant(menu.name) || menu.name)
       and fall back to the raw value otherwise.  Reuses the shared TreeBranch
       node renderer (same carets / folder icons / wholerow highlight as the
       space tree).  Clicking a node emits "select" with its id. -->
  <ul class="menu-tree list-unstyled">
    <TreeBranch
      v-for="node in treeNodes"
      :key="node.id"
      :node="node"
      :depth="0"
      :selected-id="selectedId"
      @select="$emit('select', $event)"
    />
  </ul>
</template>

<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import TreeBranch from './TreeBranch.vue';

const props = defineProps({
  // flat array from GET /menus: [{id, name, route, parent_menu_id, is_hidden}]
  menus: { type: Array, default: () => [] },
  selectedId: { type: Number, default: null }
});

defineEmits(['select']);

const { t, te } = useI18n();

function displayName(key) {
  return te(key) ? t(key) : key;
}

// Build a tree: group menus by parent_menu_id, then walk from roots.
// Roots are the menus without a parent_menu_id (top-level nav entries).
const treeNodes = computed(() => {
  if (!props.menus.length) return [];

  const childMap = {};
  const nodeMap = {};
  props.menus.forEach((menu) => {
    nodeMap[menu.id] = { id: menu.id, name: displayName(menu.name), children: [] };
    const parentId = menu.parent_menu_id != null ? menu.parent_menu_id : null;
    if (parentId != null) {
      if (!childMap[parentId]) childMap[parentId] = [];
      childMap[parentId].push(nodeMap[menu.id]);
    }
  });

  function attach(node) {
    node.children = childMap[node.id] || [];
    node.children.forEach(attach);
  }

  const roots = props.menus
    .filter((m) => m.parent_menu_id == null)
    .map((m) => nodeMap[m.id]);

  roots.forEach(attach);
  return roots;
});
</script>

<style scoped>
.menu-tree {
  margin-bottom: 0;
}
</style>

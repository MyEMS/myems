<template>
  <!-- Pure-Vue recursive space tree replacing the legacy jQuery jstree.
       Receives a flat spaces array (each with id, name, parent_space.id)
       and builds a parent-child tree at computed time.  Nodes render as
       <ul> / <li> with toggle carets and folder icons (Font Awesome,
       already bundled).  Clicking a node name selects it; clicking the
       caret toggles expand/collapse.  selectedId drives the highlight.
       Auto-expands all nodes by default (matching the legacy
       "opened": true on the root). -->
  <ul class="space-tree list-unstyled">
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
import TreeBranch from './TreeBranch.vue';

const props = defineProps({
  // flat array from GET /spaces: [{id, name, parent_space: {id, name}, ...}]
  spaces: { type: Array, default: () => [] },
  selectedId: { type: Number, default: null }
});

defineEmits(['select']);

// Build a tree: group spaces by parent_space.id, then walk from roots.
// Root = space with id 1 (legacy convention: the first space is the root).
const treeNodes = computed(() => {
  if (!props.spaces.length) return [];

  // Map: parentId -> children[]
  const childMap = {};
  const nodeMap = {};
  props.spaces.forEach((space) => {
    const node = { id: space.id, name: space.name, children: [] };
    nodeMap[space.id] = node;
    const parentId =
      space.parent_space && space.parent_space.id ? space.parent_space.id : null;
    if (parentId != null) {
      if (!childMap[parentId]) childMap[parentId] = [];
      childMap[parentId].push(node);
    }
  });

  // Attach children recursively
  function attach(node) {
    const kids = childMap[node.id] || [];
    node.children = kids;
    kids.forEach(attach);
  }

  // Roots: spaces without a parent_space (typically id=1)
  const roots = props.spaces
    .filter((s) => !s.parent_space || !s.parent_space.id)
    .map((s) => nodeMap[s.id]);

  // If no root found (unexpected data), fall back to id=1
  if (roots.length === 0 && nodeMap[1]) roots.push(nodeMap[1]);

  roots.forEach(attach);
  return roots;
});
</script>

<style scoped>
.space-tree {
  margin-bottom: 0;
}
</style>

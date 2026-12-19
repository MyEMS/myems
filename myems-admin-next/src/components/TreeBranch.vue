<template>
  <!-- One node in the SpaceTree, recursive.  The caret toggles children
       (when any exist); the label selects the node.  Matches the legacy
       jstree wholerow behaviour: the entire row highlights on select. -->
  <li>
    <div
      class="tree-node"
      :class="{ 'tree-selected': node.id === selectedId }"
      :style="{ paddingLeft: depth * 18 + 'px' }"
    >
      <span
        v-if="node.children.length"
        class="tree-toggle"
        @click.stop="expanded = !expanded"
      >
        <i
          class="fa"
          :class="expanded ? 'fa-caret-down' : 'fa-caret-right'"
        />
      </span>
      <span
        v-else
        class="tree-toggle tree-toggle-empty"
      />
      <span
        class="tree-icon"
        @click="select"
      >
        <i
          class="fa"
          :class="node.children.length && expanded ? 'fa-folder-open-o' : 'fa-folder-o'"
        />
      </span>
      <span
        class="tree-label"
        @click="select"
      >{{ node.name }}</span>
    </div>
    <ul
      v-if="expanded && node.children.length"
      class="list-unstyled"
    >
      <TreeBranch
        v-for="child in node.children"
        :key="child.id"
        :node="child"
        :depth="depth + 1"
        :selected-id="selectedId"
        @select="$emit('select', $event)"
      />
    </ul>
  </li>
</template>

<script setup>
import { ref } from 'vue';

defineOptions({ name: 'TreeBranch' });

const props = defineProps({
  node: { type: Object, required: true },
  depth: { type: Number, default: 0 },
  selectedId: { type: Number, default: null }
});

const emit = defineEmits(['select']);

// Auto-expand first-level children (matching jstree "opened": true)
const expanded = ref(props.depth < 1);

function select() {
  emit('select', props.node.id);
}
</script>

<style scoped>
.tree-node {
  display: flex;
  align-items: center;
  cursor: pointer;
  padding: 2px 4px;
  border-radius: 3px;
  line-height: 1.6;
}
.tree-node:hover {
  background: #f5f5f5;
}
.tree-selected {
  background: #1ab394;
  color: #fff;
}
.tree-selected:hover {
  background: #18a689;
}
.tree-toggle {
  width: 16px;
  text-align: center;
  flex-shrink: 0;
  cursor: pointer;
}
.tree-toggle-empty {
  cursor: default;
}
.tree-icon {
  margin-right: 4px;
  flex-shrink: 0;
}
.tree-label {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>

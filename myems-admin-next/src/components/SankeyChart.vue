<template>
  <!-- Zero-dependency SVG sankey diagram, replacing the legacy
       <highchart config="energyFlowChart"> (highcharts sankey series) without
       adding any npm dependency.
       Input mirrors the legacy series payload: data = [[from, to, weight], ...]
       where weight is the placeholder random value the legacy preview
       controller generates (Math.floor(Math.random() * 100)).
       Layout: nodes are grouped into columns by longest-path depth (with a
       cycle guard), stacked vertically per column, and links are drawn as
       cubic bezier bands whose thickness follows the weight. -->
  <div class="sankey-chart">
    <svg
      v-if="layout.nodes.length > 0"
      class="sankey-svg"
      :viewBox="`0 0 ${WIDTH} ${layout.height}`"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      :aria-label="title || ''"
    >
      <text
        v-if="title"
        class="sankey-title"
        :x="WIDTH / 2"
        :y="PAD / 2 + 4"
        text-anchor="middle"
      >{{ title }}</text>
      <!-- links -->
      <g class="sankey-links">
        <path
          v-for="(link, index) in layout.links"
          :key="'l' + index"
          class="sankey-link"
          :d="link.path"
          :stroke="link.color"
          :stroke-width="link.thickness"
          fill="none"
        >
          <title>{{ link.description }}</title>
        </path>
      </g>
      <!-- nodes -->
      <g class="sankey-nodes">
        <g
          v-for="node in layout.nodes"
          :key="'n' + node.name"
        >
          <rect
            :x="node.x"
            :y="node.y"
            :width="NODE_W"
            :height="node.height"
            :fill="node.color"
          >
            <title>{{ node.name }}</title>
          </rect>
          <text
            class="sankey-label"
            :x="node.labelX"
            :y="node.y + node.height / 2 + 4"
            :text-anchor="node.labelAnchor"
          >{{ node.name }}</text>
        </g>
      </g>
    </svg>
    <div
      v-else
      class="sankey-empty"
    >
      {{ emptyText }}
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

// Layout constants (logical SVG units; the svg scales via viewBox).
const WIDTH = 900;
const PAD = 32;
const TITLE_H = 18;
const NODE_W = 18;
const NODE_GAP = 14;
const NODE_MIN_H = 6;
const LINK_MIN = 2;
const LINK_MAX = 26;
const INNER_H = 420;

// Palette approximating the legacy highcharts sankey colors.
const PALETTE = [
  '#7cb5ec',
  '#434348',
  '#90ed7d',
  '#f7a35c',
  '#8085e9',
  '#f15c80',
  '#e4d354',
  '#2b908f',
  '#f45b5b',
  '#91e8e1'
];

const props = defineProps({
  title: { type: String, default: '' },
  // [[from, to, weight], ...] - same shape as the legacy series[0].data
  data: { type: Array, default: () => [] },
  emptyText: { type: String, default: '' }
});

const layout = computed(() => {
  const rows = (props.data || []).filter(
    (row) => Array.isArray(row) && row[0] && row[1]
  );
  if (rows.length === 0) {
    return { nodes: [], links: [], height: 0 };
  }

  // 1. Collect unique nodes in first-appearance order.
  const nodes = [];
  const index = new Map();
  const ensure = (name) => {
    if (!index.has(name)) {
      index.set(name, nodes.length);
      nodes.push({ name, inValue: 0, outValue: 0, depth: 0 });
    }
    return index.get(name);
  };

  const links = rows.map(([from, to, weight]) => {
    const source = ensure(from);
    const target = ensure(to);
    const value = Number(weight) || 0;
    nodes[source].outValue += value;
    nodes[target].inValue += value;
    return { source, target, weight: value };
  });

  // 2. Longest-path depth with a cycle guard: the relaxation is bounded by
  // the node count and the depth is capped, so a cyclic graph still lays out.
  const maxDepth = nodes.length - 1;
  for (let i = 0; i < nodes.length; i += 1) {
    let changed = false;
    links.forEach((link) => {
      const next = nodes[link.source].depth + 1;
      if (next <= maxDepth && nodes[link.target].depth < next) {
        nodes[link.target].depth = next;
        changed = true;
      }
    });
    if (!changed) break;
  }

  // 3. Group into columns and size each node by its largest flow.
  const lastDepth = Math.max(0, ...nodes.map((node) => node.depth));
  const columns = Array.from({ length: lastDepth + 1 }, () => []);
  nodes.forEach((node) => {
    node.value = Math.max(node.inValue, node.outValue, 1);
    columns[node.depth].push(node);
  });

  const columnTotal = columns.map((col) =>
    col.reduce((sum, node) => sum + node.value, 0)
  );
  const biggest = Math.max(1, ...columnTotal);
  const scale = INNER_H / biggest;

  const stepX =
    lastDepth === 0 ? 0 : (WIDTH - 2 * PAD - NODE_W) / lastDepth;

  let tallest = 0;
  columns.forEach((col, depth) => {
    let y = PAD + TITLE_H;
    col.forEach((node) => {
      node.x = PAD + depth * stepX;
      node.y = y;
      node.height = Math.max(NODE_MIN_H, node.value * scale);
      node.color = PALETTE[depth % PALETTE.length];
      // last column labels sit to the left of the bar, others to the right
      node.labelAnchor = depth === lastDepth && lastDepth > 0 ? 'end' : 'start';
      node.labelX =
        depth === lastDepth && lastDepth > 0
          ? node.x - 6
          : node.x + NODE_W + 6;
      y += node.height + NODE_GAP;
    });
    tallest = Math.max(tallest, y - NODE_GAP - (PAD + TITLE_H));
  });

  // 4. Stack link endpoints along each node edge.
  const outOffset = new Map();
  const inOffset = new Map();
  const maxWeight = Math.max(1, ...links.map((link) => link.weight));

  const drawn = links.map((link) => {
    const source = nodes[link.source];
    const target = nodes[link.target];
    const thickness = Math.min(
      LINK_MAX,
      Math.max(LINK_MIN, (link.weight / maxWeight) * LINK_MAX)
    );

    const usedOut = outOffset.get(link.source) || 0;
    const usedIn = inOffset.get(link.target) || 0;
    const sourceY = source.y + Math.min(usedOut, source.height) + thickness / 2;
    const targetY = target.y + Math.min(usedIn, target.height) + thickness / 2;
    outOffset.set(link.source, usedOut + thickness);
    inOffset.set(link.target, usedIn + thickness);

    const x0 = source.x + NODE_W;
    const x1 = target.x;
    const curve = (x0 + x1) / 2;

    return {
      path:
        `M ${x0} ${sourceY} C ${curve} ${sourceY}, ` +
        `${curve} ${targetY}, ${x1} ${targetY}`,
      thickness,
      color: source.color,
      // mirrors the legacy accessibility.point.valueDescriptionFormat
      description: `${source.name} -> ${target.name}, ${link.weight}.`
    };
  });

  return {
    nodes,
    links: drawn,
    height: tallest + 2 * PAD + TITLE_H
  };
});
</script>

<style scoped>
.sankey-chart {
  width: 100%;
}

.sankey-svg {
  width: 100%;
  height: auto;
  display: block;
}

.sankey-title {
  font-size: 14px;
  font-weight: 600;
  fill: #676a6c;
}

.sankey-label {
  font-size: 12px;
  fill: #676a6c;
}

.sankey-link {
  opacity: 0.45;
}

.sankey-link:hover {
  opacity: 0.75;
}

.sankey-empty {
  padding: 24px 0;
  text-align: center;
  color: #999;
}
</style>

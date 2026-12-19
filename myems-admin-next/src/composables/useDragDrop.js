import { ref } from 'vue';

/**
 * Shared HTML5 drag-and-drop state machine for the three-column binding
 * panels (MeterBindPanel and SpaceBindPanel).
 *
 * Extracted from MeterBindPanel (M9/M10/M11) so that SpaceBindPanel (M12)
 * can reuse the same logic without duplication.  No public behaviour change
 * for MeterBindPanel: the same refs and handler names are returned.
 *
 * @param {object}  options
 * @param {import('vue').Ref<boolean>} options.enabled  - computed, false blocks drag/drop
 * @param {Function} options.emit  - component emit function (for 'blocked', 'pair', 'unbind')
 */
export function useDragDrop({ enabled, emit }) {
  const dragId = ref(null);
  const dragFromSource = ref(false);
  const dragging = ref(false);
  const overZone = ref('');

  function onDragStart(id, fromSource, event) {
    if (!enabled.value) {
      event.preventDefault();
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'none';
      }
      emit('blocked');
      return;
    }
    dragId.value = id;
    dragFromSource.value = fromSource;
    dragging.value = true;
    if (event.dataTransfer) {
      event.dataTransfer.setData('text', String(id));
      event.dataTransfer.effectAllowed = 'move';
    }
  }

  function onDragEnd() {
    dragId.value = null;
    dragFromSource.value = false;
    dragging.value = false;
    overZone.value = '';
  }

  function onDragOver(event) {
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = enabled.value ? 'move' : 'none';
    }
  }

  function onDragEnter(zone) {
    if (enabled.value) {
      overZone.value = zone;
    }
  }

  function onDragLeave(zone) {
    if (overZone.value === zone) {
      overZone.value = '';
    }
  }

  function onDropBound() {
    overZone.value = '';
    const id = dragId.value;
    const fromSource = dragFromSource.value;
    onDragEnd();
    if (!enabled.value) {
      emit('blocked');
      return;
    }
    if (id != null && fromSource) {
      emit('pair', id);
    }
  }

  function onDropTrash() {
    overZone.value = '';
    const id = dragId.value;
    const fromSource = dragFromSource.value;
    onDragEnd();
    if (!enabled.value) {
      emit('blocked');
      return;
    }
    if (id != null && !fromSource) {
      emit('unbind', id);
    }
  }

  return {
    dragId,
    dragFromSource,
    dragging,
    overZone,
    onDragStart,
    onDragEnd,
    onDragOver,
    onDragEnter,
    onDragLeave,
    onDropBound,
    onDropTrash
  };
}

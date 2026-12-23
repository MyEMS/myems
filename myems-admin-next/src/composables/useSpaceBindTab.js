import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useToaster } from '@/composables/useToaster';
import { listSpaces, listSpaceBound, bindSpaceEntity, unbindSpaceEntity } from '@/api/space';
import { notifyLoadError } from '@/utils/listLoad';

/**
 * Shared composable for the 14 simple space binding tabs (all binding tabs
 * except BindMeter and BindPoint, which have extra UI logic).
 *
 * Every simple tab follows the same flow:
 * 1. Load all spaces -> SpaceTree
 * 2. Load all source entities (e.g. tenants) -> right column
 * 3. When a space is selected -> load bound entities -> middle column
 * 4. Drag source -> middle => bind; drag middle -> trash => unbind
 *
 * @param {object} config
 * @param {string}   config.entityType       - SPACE_BINDINGS key (e.g. 'tenants')
 * @param {Function} config.fetchAllEntities - () => Promise (axios response)
 * @param {string}   config.bindToastKey     - i18n key for bind success
 * @param {string}   config.unbindToastKey   - i18n key for unbind success
 * @param {string}   config.blockedToastKey  - i18n key for no-space warning
 * @param {object}   props                   - { active: Boolean, version: Number }
 */
export function useSpaceBindTab(config, props) {
  const { t } = useI18n();
  const toaster = useToaster();

  const spaces = ref([]);
  const selectedSpaceId = ref(null);
  const entities = ref([]);
  const boundItems = ref([]);
  let boundRequestSeq = 0;

  const isSpaceSelected = computed(() => selectedSpaceId.value != null);

  // bound rows for SpaceBindPanel
  const bound = computed(() =>
    boundItems.value.map((item) => ({
      id: item.id,
      name: item.name,
      title: item.name
    }))
  );

  // source rows = all entities minus bound ids
  const source = computed(() => {
    const boundIds = new Set(boundItems.value.map((item) => String(item.id)));
    return entities.value
      .filter((item) => !boundIds.has(String(item.id)))
      .map((item) => ({ id: item.id, name: item.name }));
  });

  function spaceStillExists(spaceId) {
    return spaces.value.some((space) => String(space.id) === String(spaceId));
  }

  function loadSpaces() {
    listSpaces()
      .then((res) => {
        spaces.value = res.status === 200 ? res.data : [];
        if (selectedSpaceId.value != null && !spaceStillExists(selectedSpaceId.value)) {
          selectedSpaceId.value = null;
          boundItems.value = [];
        }
      })
      .catch((err) => {
        notifyLoadError(err);
      });
  }

  function loadEntities() {
    config.fetchAllEntities()
      .then((res) => {
        entities.value = res.status === 200 ? res.data : [];
      })
      .catch((err) => {
        notifyLoadError(err);
      });
  }

  function loadBound(spaceId) {
    const requestSeq = ++boundRequestSeq;
    listSpaceBound(spaceId, config.entityType)
      .then((res) => {
        if (requestSeq !== boundRequestSeq || String(selectedSpaceId.value) !== String(spaceId)) {
          return;
        }
        boundItems.value = res.status === 200 ? res.data : [];
      })
      .catch((err) => {
        if (requestSeq !== boundRequestSeq || String(selectedSpaceId.value) !== String(spaceId)) {
          return;
        }
        notifyLoadError(err);
      });
  }

  function onSpaceSelect(spaceId) {
    selectedSpaceId.value = spaceId;
    if (spaceId != null) {
      loadBound(spaceId);
    } else {
      boundItems.value = [];
    }
  }

  function onPair(entityId) {
    if (!isSpaceSelected.value) return;
    bindSpaceEntity(selectedSpaceId.value, config.entityType, entityId)
      .then(() => {
        toaster.pop({
          type: 'success',
          title: t('TOASTER.SUCCESS_TITLE'),
          body: t(config.bindToastKey),
          showCloseButton: true
        });
        loadBound(selectedSpaceId.value);
      })
      .catch((err) => {
        toaster.pop({
          type: 'error',
          title: t((err && err.title) || 'API.ERROR'),
          body: t((err && err.description) || 'API.ERROR'),
          showCloseButton: true
        });
      });
  }

  function onUnbind(entityId) {
    if (!isSpaceSelected.value) return;
    unbindSpaceEntity(selectedSpaceId.value, config.entityType, entityId)
      .then(() => {
        toaster.pop({
          type: 'success',
          title: t('TOASTER.SUCCESS_TITLE'),
          body: t(config.unbindToastKey),
          showCloseButton: true
        });
        loadBound(selectedSpaceId.value);
      })
      .catch((err) => {
        toaster.pop({
          type: 'error',
          title: t((err && err.title) || 'API.ERROR'),
          body: t((err && err.description) || 'API.ERROR'),
          showCloseButton: true
        });
      });
  }

  // legacy DragDropWarningService: warning toast, no title
  function onBlocked() {
    toaster.pop({
      type: 'warning',
      body: t(config.blockedToastKey),
      showCloseButton: true
    });
  }

  // active false -> true: reload bound list for current selection
  watch(
    () => props.active,
    (active, prev) => {
      if (active && !prev && selectedSpaceId.value != null) {
        loadBound(selectedSpaceId.value);
      }
    }
  );

  // version change (space CRUD): reload spaces, reset selection
  watch(
    () => props.version,
    () => {
      loadSpaces();
    }
  );

  onMounted(() => {
    loadSpaces();
    loadEntities();
  });

  return {
    spaces,
    selectedSpaceId,
    isSpaceSelected,
    entities,
    bound,
    source,
    onSpaceSelect,
    onPair,
    onUnbind,
    onBlocked,
    loadSpaces,
    loadEntities,
    loadBound
  };
}

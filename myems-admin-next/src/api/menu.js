import http from './http';

/**
 * Menu APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/menu/menu.service.js).
 * No new API is introduced.
 *
 * GET /menus returns a flat list [{id, name, route, parent_menu_id, is_hidden}]
 * where name is an i18n key (translated for display only). PUT /menus/{id} only
 * reads data.is_hidden (name is ignored by the API), which matches the dialog:
 * the name field is disabled and only visibility is editable.
 */

/** GET /menus -> flat menu list */
export function listMenus() {
  return http.get('menus');
}

/** GET /menus/{id}/children -> {current:{id,name,parent_menu:{id,name},is_hidden}, children:[...]} */
export function getMenuChildren(menuId) {
  return http.get('menus/' + menuId + '/children');
}

/** PUT /menus/{id} {data:{is_hidden, ...}}, 200 on success */
export function updateMenu(menu) {
  return http.put('menus/' + menu.id, { data: menu });
}

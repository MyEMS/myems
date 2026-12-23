export function isCompleteAdminSession(user) {
  return !!(
    user &&
    user.uuid &&
    user.token &&
    user.is_admin === true
  );
}

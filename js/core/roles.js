export const ADMIN_ROLES = new Set([
    'super_admin',
    'content_manager',
    'booking_manager',
    'academy_manager',
    'viewer'
]);

export function isAdminRole(role) {
    return ADMIN_ROLES.has(role);
}

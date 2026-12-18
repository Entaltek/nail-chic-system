/**
 * Correo del super admin. Se puede cambiar con la variable SUPER_ADMIN_EMAIL
 * sin tocar código. Es la única fuente de este valor en el backend.
 */
export const SUPER_ADMIN_EMAIL = (process.env.SUPER_ADMIN_EMAIL || "sebastian.cano@entaltek.com").toLowerCase();

export const isSuperAdminEmail = (email?: string | null): boolean =>
  !!email && email.toLowerCase() === SUPER_ADMIN_EMAIL;

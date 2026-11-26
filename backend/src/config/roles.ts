export const ROLES = ['student', 'administrator'] as const;
export type Role = (typeof ROLES)[number];
export const STATUSES = ['active', 'suspended', 'deleted'] as const;
export type Status = (typeof STATUSES)[number];

export type Permission =
  | 'course:read'
  | 'course:write'
  | 'lesson:write'
  | 'user:manage'
  | 'report:export'
  | 'stats:read'
  | 'progress:own';

/** Single place to add future roles. */
export const PERMISSIONS: Record<Role, readonly Permission[]> = {
  student: ['course:read', 'progress:own'],
  administrator: ['course:read', 'course:write', 'lesson:write', 'user:manage', 'report:export', 'stats:read', 'progress:own']
};

export function can(role: string, perm: Permission): boolean {
  return (PERMISSIONS as Record<string, readonly Permission[]>)[role]?.includes(perm) ?? false;
}
export const isRole = (v: unknown): v is Role => typeof v === 'string' && (ROLES as readonly string[]).includes(v);

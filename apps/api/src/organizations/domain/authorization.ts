/** Authorization roles are independent of professional job titles. */
export type OrganizationRole =
  | 'owner' | 'admin' | 'manager' | 'reviewer' | 'contributor' | 'member' | 'viewer';
export type Permission =
  | 'read' | 'write' | 'publish' | 'approve' | 'export' | 'administer' | 'use_ai';

export interface Membership {
  readonly userId: string;
  readonly organizationId: string;
  readonly role: OrganizationRole;
  readonly status: 'active' | 'suspended';
  /** Department scope is assigned by an authorized administrator, not by the caller. */
  readonly managedDepartmentIds: readonly string[];
}

export interface AuthorizationRequest {
  readonly actorId: string;
  readonly organizationId: string;
  readonly permission: Permission;
  readonly departmentId?: string;
}

const permissions: Readonly<Record<OrganizationRole, readonly Permission[]>> = {
  owner: ['read', 'write', 'publish', 'approve', 'export', 'administer', 'use_ai'],
  admin: ['read', 'write', 'publish', 'approve', 'export', 'administer', 'use_ai'],
  manager: ['read', 'write', 'publish', 'approve', 'use_ai'],
  reviewer: ['read', 'approve', 'use_ai'],
  contributor: ['read', 'write', 'use_ai'],
  member: ['read', 'use_ai'],
  viewer: ['read'],
};

/** Membership must come from trusted storage, never from request claims alone. */
export function isAuthorized(membership: Membership | null, request: AuthorizationRequest): boolean {
  if (!membership || !request.actorId || !request.organizationId || membership.status !== 'active' ||
      membership.userId !== request.actorId ||
      membership.organizationId !== request.organizationId ||
      !Object.hasOwn(permissions, membership.role) ||
      !permissions[membership.role].includes(request.permission)) return false;

  // Managers' elevated actions are confined to explicitly assigned departments.
  if (membership.role === 'manager' && ['write', 'publish', 'approve'].includes(request.permission)) {
    return request.departmentId !== undefined && membership.managedDepartmentIds.includes(request.departmentId);
  }
  return true;
}

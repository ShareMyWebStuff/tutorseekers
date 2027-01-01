import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements, userAc } from "better-auth/plugins/admin/access";

export const accessControl = createAccessControl(defaultStatements);

/**
 * What each role may do through Better Auth's admin endpoints. Admins cannot
 * create users, change roles or impersonate anyone: the only way to make an
 * admin is `npm run admin:grant`.
 */
export const roles = {
  admin: accessControl.newRole({
    user: ["list", "get", "ban"],
    session: ["list", "revoke"],
  }),
  tutor: userAc,
  parent: userAc,
  student: userAc,
};

export type Role = keyof typeof roles;

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && Object.hasOwn(roles, value);
}

/** Everyone who gives or has lessons. */
export const lessonRoles: readonly Role[] = ["tutor", "parent", "student"];

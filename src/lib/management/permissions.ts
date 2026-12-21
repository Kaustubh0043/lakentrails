export const roles = ["Owner", "Administrator", "Staff"] as const;
export type Role = typeof roles[number];
export type Principal = { email: string; role: Role };
export const permissions = {
  list: 0, update: 0, calendar: 0, manual: 0, inbox: 0, read: 0,
  analytics: 1, customers: 1, payments: 1, payment: 1, reviews: 1, moderate: 1,
  catalog: 1, draft: 1, reports: 1,
  inventory: 2, privacy: 2, publish: 2, archive: 2, rollback: 2, export: 2,
  retry: 2, delivery: 2, settings: 2, account: 2, preferences: 2, audit: 2,
} as const;
export type Action = keyof typeof permissions;
export function permits(role: Role, action: string): action is Action {
  return Object.hasOwn(permissions, action) && roles.includes(role) &&
    2 - roles.indexOf(role) >= permissions[action as Action];
}

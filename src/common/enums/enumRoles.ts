export const enumRoles = {
  ADMIN: 'ADMIN',
  PARENT: 'PARENT',
} as const;

export type enumRoles = (typeof enumRoles)[keyof typeof enumRoles];

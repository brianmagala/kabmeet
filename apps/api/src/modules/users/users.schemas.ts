import { z } from 'zod';
import { UserRole } from '@prisma/client';

export const updateUserRoleSchema = z.object({
  role: z.nativeEnum(UserRole),
  reason: z.string().trim().max(240).optional(),
});

export type UpdateUserRoleDto = z.infer<typeof updateUserRoleSchema>;

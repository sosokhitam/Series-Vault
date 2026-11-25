import { z } from 'zod';

export const idParamSchema = z.object({
  id: z.string().uuid('ID tidak valid')
});

export const userStatusSchema = z.object({
  is_active: z.boolean()
});

export const auditListQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(100)
});

import { z } from 'zod';

export const idParamSchema = z.object({
  id: z.string().uuid('ID tidak valid')
});

export const userStatusSchema = z.object({
  is_active: z.boolean()
});

export const adminCommentListQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  offset: z.coerce.number().int().min(0).default(0)
});

export const auditListQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).default(0),
  action: z.string().trim().max(100).optional(),
  actor: z.string().trim().max(50).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional()
});

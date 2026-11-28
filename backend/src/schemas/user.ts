import { z } from 'zod';

export const ratingSchema = z.object({
  score: z.coerce.number().int().min(1, 'Rating 1-5').max(5, 'Rating 1-5')
});

export const reviewSchema = z.object({
  score: z.coerce.number().int().min(1, 'Rating 1-5').max(5, 'Rating 1-5'),
  body: z
    .string()
    .trim()
    .min(1, 'Komentar tidak boleh kosong')
    .max(2000, 'Komentar maksimal 2000 karakter')
});

export const commentListQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(50),
  offset: z.coerce.number().int().min(0).default(0)
});

export const myCommentListQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  offset: z.coerce.number().int().min(0).default(0)
});

const playlistDescription = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? null : value),
  z.string().trim().max(500, 'Deskripsi maksimal 500 karakter').nullable().optional()
);

export const playlistCreateSchema = z.object({
  name: z.string().trim().min(1, 'Nama watchlist wajib diisi').max(100, 'Nama maksimal 100 karakter'),
  description: playlistDescription
});

export const playlistUpdateSchema = z
  .object({
    name: z.string().trim().min(1, 'Nama watchlist wajib diisi').max(100).optional(),
    description: playlistDescription
  })
  .refine((value) => Object.keys(value).length > 0, 'Tidak ada perubahan dikirim');

export const playlistItemSchema = z.object({
  film_id: z.string().uuid('Film tidak valid')
});

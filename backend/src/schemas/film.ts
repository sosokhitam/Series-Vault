import { z } from 'zod';
import { normalizeSafeMediaUrl } from '../lib/url.js';

function optionalText(maxLength: number) {
  return z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? null : value),
    z.string().trim().max(maxLength).nullable().optional()
  );
}

function optionalInteger(min: number, max: number) {
  return z.preprocess(
    (value) => (value === '' ? null : value),
    z.union([z.coerce.number().int().min(min).max(max), z.null()]).optional()
  );
}

const mediaUrl = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? null : value),
  z
    .union([
      z.null(),
      z
        .string()
        .trim()
        .max(2048)
        .refine(
          (value) => normalizeSafeMediaUrl(value) !== null,
          'Gambar harus https publik atau path /images/... tanpa karakter kutip/backslash'
        )
        .transform((value) => normalizeSafeMediaUrl(value) as string)
    ])
    .optional()
);

const filmShape = {
  kind: z.enum(['FILM', 'SERIES']),
  title: z.string().trim().min(1, 'Judul wajib diisi').max(200),
  synopsis: optionalText(5000),
  genre: optionalText(100),
  release_year: optionalInteger(1888, 2100),
  duration_minutes: optionalInteger(1, 1000),
  director: optionalText(150),
  cast: optionalText(500),
  poster_url: mediaUrl,
  backdrop_url: mediaUrl
};

export const filmCreateSchema = z.object({
  ...filmShape,
  kind: filmShape.kind.default('FILM')
});

export const filmUpdateSchema = z
  .object(filmShape)
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'Tidak ada perubahan dikirim');

export const filmListQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  sort: z.enum(['title', 'release_year', 'created_at']).default('created_at'),
  order: z.enum(['asc', 'desc']).default('desc'),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).default(0)
});

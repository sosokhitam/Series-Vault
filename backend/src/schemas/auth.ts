import { z } from 'zod';

const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{3,24}$/, 'Username harus 3-24 karakter: huruf, angka, atau underscore');

const passwordSchema = z
  .string()
  .min(8, 'Password minimal 8 karakter')
  .max(72, 'Password maksimal 72 karakter');

export const registerSchema = z.object({
  username: usernameSchema,
  password: passwordSchema
    .regex(/[a-z]/, 'Password harus memuat huruf kecil')
    .regex(/[A-Z]/, 'Password harus memuat huruf besar')
    .regex(/[0-9]/, 'Password harus memuat angka')
});

export const loginSchema = z.object({
  username: usernameSchema,
  password: passwordSchema
});

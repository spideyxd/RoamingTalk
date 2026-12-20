import { z } from 'zod';

export const userSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string().nullable().optional(),
  createdAt: z.string().optional(),
});
export type User = z.infer<typeof userSchema>;

export const tokensSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  /** ISO timestamp. */
  accessTokenExpiresAt: z.string(),
});
export type AuthTokens = z.infer<typeof tokensSchema>;

export const sessionResponseSchema = z.object({ user: userSchema, tokens: tokensSchema });
export type SessionResponse = z.infer<typeof sessionResponseSchema>;

export const refreshResponseSchema = z.object({ tokens: tokensSchema });

export const signInSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
});
export type SignInInput = z.infer<typeof signInSchema>;

export const signUpSchema = z.object({
  name: z.string().trim().max(80).optional(),
  email: z.string().trim().email('Enter a valid email address'),
  password: z
    .string()
    .min(10, 'Use at least 10 characters')
    .regex(/[A-Za-z]/, 'Include a letter')
    .regex(/\d/, 'Include a number'),
});
export type SignUpInput = z.infer<typeof signUpSchema>;

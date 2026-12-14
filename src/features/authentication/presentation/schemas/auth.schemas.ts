import { z } from 'zod'

export const loginSchema = z.object({
  email: z.email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
})

export const registrationSchema = z.object({
  firstName: z.string().trim().min(1, 'Enter your first name.'),
  lastName: z.string().trim().min(1, 'Enter your last name.'),
  email: z.email('Enter a valid email address.'),
  password: z.string().min(8, 'Use at least 8 characters.'),
})

export const signupSchema = z.object({
  firstName: z.string().trim().min(1, 'Enter your first name.'),
  lastName: z.string().trim().min(1, 'Enter your last name.'),
  email: z.email('Enter a valid email address.'),
  password: z.string().min(8, 'Use at least 8 characters.'),
  country: z.string().trim().length(2, 'Select your country or region.'),
  role: z.enum(['teacher', 'parent'], {
    error: 'Select how you will use Eduvia.',
  }),
})

export const verifyEmailSchema = z.object({
  code: z.string().trim().length(6, 'Enter the six-digit code.'),
})

export const forgotPasswordSchema = z.object({
  email: z.email('Enter a valid email address.'),
})

export const resetPasswordSchema = z.object({
  email: z.email('Enter a valid email address.'),
  code: z.string().trim().length(6, 'Enter the six-digit code.'),
  newPassword: z.string().min(8, 'Use at least 8 characters.'),
})

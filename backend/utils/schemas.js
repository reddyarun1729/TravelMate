import { z } from 'zod';

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
  email: z.string().trim().email('Please enter a valid email address').max(255),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

export const createTripSchema = z.object({
  name: z.string().trim().min(2, 'Trip name must be at least 2 characters').max(120),
  destination: z.string().trim().min(2, 'Destination must be at least 2 characters').max(160),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid start date (YYYY-MM-DD)'),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid end date (YYYY-MM-DD)'),
  total_budget: z.coerce.number().min(0).max(100000000).optional().default(0),
  description: z.string().max(2000).optional().default(''),
  cover_image: z.string().max(1000).optional().default(''),
  max_group_size: z.coerce.number().int().min(1).max(100).optional().default(10),
});

export const updateTripSchema = createTripSchema.partial();

export const createInvitationSchema = z.object({
  email: z.string().trim().email('Invalid invitee email').optional().or(z.literal('')),
  role: z.enum(['admin', 'member']).optional().default('member'),
});

export const updateRoleSchema = z.object({
  role: z.enum(['owner', 'admin', 'member']),
});

export const createItinerarySchema = z.object({
  day_number: z.coerce.number().int().min(1).max(365),
  activity_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid activity date'),
  start_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Invalid start time (HH:MM)'),
  end_time: z
    .string()
    .regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Invalid end time (HH:MM)')
    .optional()
    .nullable()
    .or(z.literal('')),
  title: z.string().trim().min(2, 'Activity title is required').max(150),
  description: z.string().max(1000).optional().default(''),
  location: z.string().max(200).optional().default(''),
  estimated_cost: z.coerce.number().min(0).max(10000000).optional().default(0),
});

export const updateItinerarySchema = createItinerarySchema.partial();

export const createExpenseSchema = z.object({
  title: z.string().trim().min(2, 'Expense title is required').max(150),
  amount: z.coerce.number().positive('Amount must be greater than zero').max(100000000),
  category: z.enum(['Transport', 'Food', 'Accommodation', 'Activities', 'Shopping', 'Miscellaneous']),
  paid_by: z.string().uuid('Invalid payer ID').optional(),
  expense_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid expense date'),
  description: z.string().max(1000).optional().default(''),
  split_type: z.enum(['equal', 'custom', 'selected']).default('equal'),
  participant_ids: z.array(z.string().uuid()).optional().default([]),
  custom_splits: z
    .array(
      z.object({
        user_id: z.string().uuid(),
        share_amount: z.coerce.number().min(0),
      })
    )
    .optional()
    .default([]),
});

export const createPollSchema = z.object({
  question: z.string().trim().min(3, 'Poll question must be at least 3 characters').max(250),
  category: z.enum(['destination', 'dates', 'hotel', 'activity', 'other']).optional().default('destination'),
  options: z.array(z.string().trim().min(1)).min(2, 'Provide at least 2 poll options').max(10),
});

export const votePollSchema = z.object({
  option_id: z.string().uuid('Invalid option ID'),
});

export const updateProfileSchema = z.object({
  full_name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100).optional(),
  avatar_url: z.string().max(1000).nullable().optional(),
  bio: z.string().max(500).optional(),
  home_city: z.string().max(100).optional(),
  preferred_currency: z.enum(['INR', 'USD', 'EUR', 'GBP', 'JPY']).optional(),
});

import { z } from 'zod';

export const createGoalSchema = z.object({
  goalType: z.enum(['focus', 'limit'], {
    message: 'Please select a goal type',
  }),
  targetApp: z.string().optional(),
  category: z.string().optional(),
  targetValue: z
    .number({ message: 'Please enter a numerical value' })
    .min(1, 'Target value must be at least 1 minute')
    .max(1440, 'Target value cannot exceed 24 hours'),
});

export type CreateGoalFormInput = z.infer<typeof createGoalSchema>;

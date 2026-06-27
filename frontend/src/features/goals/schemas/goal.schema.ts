import { z } from 'zod';

export const createGoalSchema = z.object({
  goalType: z.enum(['focus', 'limit'], {
    message: 'Hedef tipi seçiniz',
  }),
  targetApp: z.string().optional(),
  category: z.string().optional(),
  targetValue: z
    .number({ message: 'Sayısal bir değer giriniz' })
    .min(1, 'Hedef değer en az 1 dakika olmalıdır')
    .max(1440, 'Hedef değer 24 saati aşamaz'),
});

export type CreateGoalFormInput = z.infer<typeof createGoalSchema>;

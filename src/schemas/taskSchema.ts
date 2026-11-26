import { z } from 'zod'

export const taskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Назва завдання є обов\'язковою')
    .max(120, 'Назва не повинна перевищувати 120 символів'),
  description: z
    .string()
    .trim()
    .max(300, 'Опис не повинен перевищувати 300 символів'),
  category: z
    .string()
    .trim()
    .min(1, 'Вкажіть категорію завдання')
    .max(50, 'Назва категорії занадто довга'),
  priority: z.enum(['low', 'medium', 'high'], {
    message: 'Оберіть пріоритет (low, medium, high)',
  }),
})

export type TaskFormSchemaValues = z.infer<typeof taskSchema>

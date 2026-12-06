import { z } from 'zod';

export const userStatusSchema = z.object({
  isActive: z.boolean({ required_error: 'Indica si la cuenta queda activa', invalid_type_error: 'Valor no válido' }),
});

export type UserStatusInput = z.infer<typeof userStatusSchema>;

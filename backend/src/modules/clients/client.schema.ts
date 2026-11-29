import { z } from 'zod';

export const listClientsSchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    clientType: z.enum(['buyer', 'seller', 'both', 'inquiry']).optional(),
    archived: z.enum(['true', 'false', 'all']).optional(),
    search: z.string().max(120).optional(),
  }),
};

export const clientIdParamsSchema = {
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid client ID format'),
  }),
};

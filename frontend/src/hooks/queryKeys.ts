export const queryKeys = {
  properties: {
    all: ['properties'] as const,
    detail: (id: string) => ['properties', id] as const,
  },
  buyers: {
    all: ['buyers'] as const,
    detail: (id: string) => ['buyers', id] as const,
  },
  deals: {
    all: ['deals'] as const,
  },
  inquiries: {
    all: ['inquiries'] as const,
  },
  clients: {
    all: ['clients'] as const,
  },
  payments: {
    history: ['payments', 'history'] as const,
  },
} as const;

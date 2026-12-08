import { vi } from 'vitest'

export const prismaMock = {
  order: {
    create: vi.fn(),
    update: vi.fn(),
    findMany: vi.fn(),
    findUnique: vi.fn(),
    count: vi.fn(),
  },
  product: {
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    findMany: vi.fn(),
    findUnique: vi.fn(),
    count: vi.fn(),
  },
  category: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
  },
}

export const transactionMock = vi.fn()

export function resetPrismaMock() {
  transactionMock.mockReset()
  for (const model of Object.values(prismaMock)) {
    for (const method of Object.values(model)) {
      method.mockReset()
    }
  }
}

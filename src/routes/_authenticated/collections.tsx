import { createFileRoute } from '@tanstack/react-router'
import { CollectionsWorkspace } from '@/features/collections'

export const Route = createFileRoute('/_authenticated/collections')({
  validateSearch: (
    search: Record<string, unknown>
  ): {
    tab?: string
    storeId?: string
    orderId?: string
  } => ({
    ...(typeof search.tab === 'string' ? { tab: search.tab } : {}),
    ...(typeof search.storeId === 'string' ? { storeId: search.storeId } : {}),
    ...(typeof search.orderId === 'string' ? { orderId: search.orderId } : {}),
  }),
  component: CollectionsWorkspace,
})

import { useLocation, useNavigate } from '@tanstack/react-router'
import {
  BarChart3,
  History,
  Receipt,
  Scale,
  ShoppingBag,
  Store,
  Wallet,
} from 'lucide-react'
import { useAuthStore } from '@/stores/auth-store'
import { useMerchantIdentity } from '@/hooks/useMerchantRealtime'
import { Main } from '@/components/layout/main'
import {
  MerchantPageHeading,
  MerchantWorkspaceHeader,
} from '@/components/layout/merchant-workspace'
import { CashCollectionTab } from './CashCollectionTab'
import { CollectionsOrdersTab } from './CollectionsOrdersTab'
import { CollectionsReportsTab } from './CollectionsReportsTab'
import { AuditAndRefundsTab, ProductTermsTab } from './ProductTermsAndAuditTabs'
import { SettlementsTab } from './SettlementsTab'
import { StoreAccountsTab } from './StoreAccountsTab'
import type { CollectionTabId } from './collections-data'

const ALL_TABS: Array<{
  id: CollectionTabId
  label: string
  icon: typeof BarChart3
  roles: string[]
}> = [
  { id: 'reports', label: 'التقارير والتنبيهات', icon: BarChart3, roles: ['admin', 'accountant', 'merchant'] },
  { id: 'orders', label: 'الطلبات ودورة التحصيل', icon: ShoppingBag, roles: ['admin', 'accountant', 'merchant', 'delivery'] },
  { id: 'cash-collection', label: 'التحصيل النقدي', icon: Wallet, roles: ['admin', 'accountant', 'merchant', 'delivery'] },
  { id: 'store-accounts', label: 'الحساب المالي للمحلات', icon: Store, roles: ['admin', 'accountant', 'merchant'] },
  { id: 'settlements', label: 'التسويات المالية', icon: Receipt, roles: ['admin', 'accountant', 'merchant'] },
  { id: 'products-terms', label: 'أسعار وحقوق المنتجات', icon: Scale, roles: ['admin', 'accountant', 'merchant'] },
  { id: 'audit', label: 'المرتجعات وسجل التدقيق', icon: History, roles: ['admin', 'accountant', 'merchant'] },
]

export function CollectionsWorkspace() {
  const merchantId = useMerchantIdentity()
  const roles = useAuthStore((s) => s.auth.user?.role || ['merchant'])
  const primaryRole = roles.includes('admin')
    ? 'admin'
    : roles.includes('accountant')
      ? 'accountant'
      : roles.includes('delivery')
        ? 'delivery'
        : 'merchant'

  const visibleTabs = ALL_TABS.filter((tab) => tab.roles.includes(primaryRole))
  const defaultTab: CollectionTabId = primaryRole === 'delivery' ? 'orders' : 'reports'

  const locationHref = useLocation({ select: (loc) => loc.href })
  const navigate = useNavigate()

  const queryStart = locationHref.indexOf('?')
  const params = new URLSearchParams(queryStart >= 0 ? locationHref.slice(queryStart) : '')
  const rawTab = params.get('tab') as CollectionTabId | null
  const activeTab: CollectionTabId = rawTab && visibleTabs.some((t) => t.id === rawTab) ? rawTab : defaultTab
  const storeId = params.get('storeId') || undefined
  const orderId = params.get('orderId') || undefined

  const handleNavigate = (
    tab: CollectionTabId,
    extra?: { storeId?: string; orderId?: string }
  ) => {
    void navigate({
      to: '/collections',
      search: {
        ...(tab === defaultTab ? {} : { tab }),
        ...(extra?.storeId ? { storeId: extra.storeId } : {}),
        ...(extra?.orderId ? { orderId: extra.orderId } : {}),
      },
    })
  }

  const state = { tab: activeTab, storeId, orderId }
  const scope = merchantId || 'default'

  return (
    <>
      <MerchantWorkspaceHeader />
      <Main className='space-y-5 p-3 sm:p-5 lg:p-6'>
        <MerchantPageHeading
          section={{ title: 'الرئيسية', url: '/' }}
          title='نظام التحصيل النقدي والتسويات المالية'
          description='إدارة دورة الطلبات، تحصيل المبالغ عند التسليم، الحسابات المستقلة للمحلات، التسويات الجزئية والكلية، والتقارير والتنبيهات.'
        />

        <nav className='flex flex-wrap gap-2 border-b pb-3' aria-label='أقسام التحصيل والتسويات'>
          {visibleTabs.map((tab) => {
            const Icon = tab.icon
            const isActive = state.tab === tab.id
            return (
              <button
                key={tab.id}
                type='button'
                onClick={() => handleNavigate(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  isActive
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'bg-card text-muted-foreground hover:bg-accent hover:text-foreground'
                }`}
              >
                <Icon className='size-4' />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </nav>

        {state.tab === 'reports' && (
          <CollectionsReportsTab scope={scope} role={primaryRole} onNavigate={handleNavigate} />
        )}
        {state.tab === 'orders' && (
          <CollectionsOrdersTab scope={scope} role={primaryRole} initialOrderId={state.orderId} />
        )}
        {state.tab === 'cash-collection' && (
          <CashCollectionTab scope={scope} role={primaryRole} />
        )}
        {state.tab === 'store-accounts' && (
          <StoreAccountsTab scope={scope} role={primaryRole} initialStoreId={state.storeId} />
        )}
        {state.tab === 'settlements' && (
          <SettlementsTab scope={scope} role={primaryRole} />
        )}
        {state.tab === 'products-terms' && (
          <ProductTermsTab scope={scope} role={primaryRole} />
        )}
        {state.tab === 'audit' && <AuditAndRefundsTab scope={scope} />}
      </Main>
    </>
  )
}

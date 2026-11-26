import { type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Calculator } from 'lucide-react'
import { useMerchantIdentity } from '@/hooks/useMerchantRealtime'
import { Main } from '@/components/layout/main'
import {
  MerchantWorkspaceHeader,
} from '@/components/layout/merchant-workspace'
import {
  accountingQueryKeys,
  fetchAccountingSettings,
  fetchTrialBalance,
} from './accounting-data'
import { ACCOUNTING_NAV_TABS, type AccountingTabId } from './accounting-tabs'

export type { AccountingTabId } from './accounting-tabs'

export function AccountingLayout({
  children,
  activeTab,
  onTabChange,
}: {
  children: ReactNode
  activeTab?: AccountingTabId
  onTabChange?: (tab: AccountingTabId) => void
}) {
  const merchantId = useMerchantIdentity()

  const settingsQuery = useQuery({
    queryKey: [...accountingQueryKeys(merchantId || ''), 'settings'],
    queryFn: fetchAccountingSettings,
    enabled: Boolean(merchantId),
  })

  const trialBalanceQuery = useQuery({
    queryKey: [...accountingQueryKeys(merchantId || ''), 'trial-balance'],
    queryFn: () => fetchTrialBalance(),
    enabled: Boolean(merchantId),
    staleTime: 30_000,
  })

  const settings = settingsQuery.data
  const currency = settings?.functional_currency
  const isPolicyConfirmed = settings?.policy_confirmed
  const isBalanced = trialBalanceQuery.data?.is_balanced

  return (
    <>
      <MerchantWorkspaceHeader />
      <Main className='space-y-5 p-3 sm:p-5 lg:p-6'>
        <header className='accounting-page-header'>
          <div className='flex min-w-0 items-start gap-3'>
            <div className='hidden rounded-xl border border-primary/15 bg-primary/10 p-2.5 text-primary sm:block'>
              <Calculator className='size-5' />
            </div>
            <div className='min-w-0'>
              <p className='mb-1 text-xs font-semibold text-primary'>المحاسبة والمالية</p>
              <h1 className='text-xl font-bold tracking-tight sm:text-2xl'>
                النظام المحاسبي والمالي المتكامل
              </h1>
              <p className='mt-1 max-w-3xl text-sm leading-6 text-muted-foreground'>
                إدارة الحسابات والمبيعات والمشتريات والذمم والصناديق والمخزون والتقارير
              </p>
            </div>
          </div>

          <div className='accounting-status-grid'>
            <div className='accounting-status-item'>
              <span>العملة الوظيفية</span>
              <strong>{currency || 'غير محددة'}</strong>
            </div>
            <div className='accounting-status-item'>
              <span>السياسة المحاسبية</span>
              {settingsQuery.isPending ? (
                <strong className='text-muted-foreground'>جاري التحميل</strong>
              ) : settingsQuery.isError ? (
                <strong className='text-destructive'>تعذر التحميل</strong>
              ) : (
                <strong className={isPolicyConfirmed ? 'text-emerald-600' : 'text-amber-600'}>
                  {isPolicyConfirmed ? 'معتمدة' : 'تتطلب الاعتماد'}
                </strong>
              )}
            </div>
            <div className='accounting-status-item'>
              <span>ميزان المراجعة</span>
              {trialBalanceQuery.isPending ? (
                <strong className='text-muted-foreground'>جاري التحقق</strong>
              ) : trialBalanceQuery.isError ? (
                <strong className='text-destructive'>تعذر التحقق</strong>
              ) : (
                <strong className={isBalanced ? 'text-emerald-600' : 'text-destructive'}>
                  {isBalanced ? 'متوازن' : 'غير متوازن'}
                </strong>
              )}
            </div>
          </div>
        </header>

        <div className='accounting-navigation'>
          <label className='sr-only' htmlFor='accounting-section'>
            قسم المحاسبة
          </label>
          <select
            id='accounting-section'
            className='accounting-mobile-select'
            value={activeTab ?? 'dashboard'}
            onChange={(event) =>
              onTabChange?.(event.target.value as AccountingTabId)
            }
          >
            {ACCOUNTING_NAV_TABS.map((tab) => (
              <option key={tab.id} value={tab.id}>
                {tab.label}
              </option>
            ))}
          </select>
          <nav className='accounting-desktop-nav' aria-label='أقسام المحاسبة'>
            {ACCOUNTING_NAV_TABS.map((tab) => {
              const Icon = tab.icon
              const isActive =
                activeTab === tab.id || (!activeTab && tab.id === 'dashboard')

              return (
                <button
                  key={tab.id}
                  type='button'
                  onClick={() => {
                    if (onTabChange) {
                      onTabChange(tab.id)
                    }
                  }}
                  className={`accounting-nav-button ${
                    isActive
                      ? 'accounting-nav-active'
                      : ''
                  }`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <Icon className='size-4' />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </nav>
        </div>

        <div className='accounting-workspace' data-accounting-workspace>
          {children}
        </div>
      </Main>
    </>
  )
}

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Clock3,
  RefreshCw,
  ShoppingBag,
  Store,
  TrendingUp,
  Truck,
  Wallet,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { AccountingQueryError } from '@/features/accounting/AccountingQueryError'
import {
  COLLECTION_STATUS_META,
  SETTLEMENT_STATUS_LABELS,
  WORKFLOW_STATUS_META,
  collectionsQueryKey,
  fetchDeliveryAgents,
  fetchFinancialAlerts,
  fetchFinancialReports,
  fetchStoreFinancialAccounts,
  formatMoneyMinor,
  type CollectionTabId,
} from './collections-data'

export function CollectionsReportsTab({
  scope,
  role,
  onNavigate,
}: {
  scope: string
  role: string
  onNavigate: (tab: CollectionTabId, extra?: { storeId?: string; orderId?: string }) => void
}) {
  const isStaff = role === 'admin' || role === 'accountant'
  const [storeId, setStoreId] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [agentId, setAgentId] = useState('')
  const [workflowStatus, setWorkflowStatus] = useState('')
  const [collectionStatus, setCollectionStatus] = useState('')
  const [settlementStatus, setSettlementStatus] = useState('')

  const filters = {
    ...(storeId ? { store_id: storeId } : {}),
    ...(fromDate ? { from_date: fromDate } : {}),
    ...(toDate ? { to_date: toDate } : {}),
    ...(agentId ? { delivery_agent_id: agentId } : {}),
    ...(workflowStatus ? { workflow_status: workflowStatus } : {}),
    ...(collectionStatus ? { collection_status: collectionStatus } : {}),
    ...(settlementStatus ? { settlement_status: settlementStatus } : {}),
  }

  const reportsQuery = useQuery({
    queryKey: collectionsQueryKey(scope, 'reports', filters),
    queryFn: () => fetchFinancialReports(filters),
  })
  const alertsQuery = useQuery({
    queryKey: collectionsQueryKey(scope, 'alerts', storeId),
    queryFn: () => fetchFinancialAlerts(storeId || undefined),
  })
  const storesQuery = useQuery({
    queryKey: collectionsQueryKey(scope, 'stores-filter'),
    queryFn: () => fetchStoreFinancialAccounts(),
    enabled: isStaff,
  })
  const agentsQuery = useQuery({
    queryKey: collectionsQueryKey(scope, 'agents'),
    queryFn: fetchDeliveryAgents,
  })

  const r = reportsQuery.data
  const alerts = alertsQuery.data || []

  const kpis = r
    ? [
        {
          label: 'إجمالي المبيعات (بعد الخصم)',
          value: formatMoneyMinor(r.total_sales_minor, r.currency),
          icon: ShoppingBag,
          tone: 'text-primary',
        },
        {
          label: 'إجمالي المحصل من العملاء',
          value: formatMoneyMinor(r.total_collected_minor, r.currency),
          icon: Banknote,
          tone: 'text-emerald-600',
        },
        {
          label: 'إجمالي مستحقات المحلات',
          value: formatMoneyMinor(r.total_stores_entitlement_minor, r.currency),
          icon: Store,
          tone: 'text-sky-600',
        },
        {
          label: 'إجمالي أرباح نالش (المنتجات)',
          value: formatMoneyMinor(r.total_nalsh_product_profit_minor, r.currency),
          icon: TrendingUp,
          tone: 'text-emerald-700',
        },
        {
          label: 'رسوم التوصيل (منفصلة عن الربح)',
          value: formatMoneyMinor(r.total_delivery_fees_minor, r.currency),
          icon: Truck,
          tone: 'text-muted-foreground',
        },
        {
          label: 'مستحقات نالش غير المسددة',
          value: formatMoneyMinor(r.total_unpaid_nalsh_minor, r.currency),
          icon: Clock3,
          tone: 'text-amber-600',
        },
        {
          label: 'إجمالي التسويات المستلمة',
          value: formatMoneyMinor(r.total_settlements_minor, r.currency),
          icon: Wallet,
          tone: 'text-emerald-600',
        },
        {
          label: 'إجمالي الأرصدة المتأخرة',
          value: formatMoneyMinor(r.total_overdue_minor, r.currency),
          icon: AlertTriangle,
          tone: 'text-destructive',
        },
        {
          label: 'الطلبات المحصلة بالكامل',
          value: r.collected_orders_count.toLocaleString('ar-YE'),
          icon: CheckCircle2,
          tone: 'text-emerald-600',
        },
        {
          label: 'غير محصلة / فروقات تحصيل',
          value: `${r.uncollected_orders_count.toLocaleString('ar-YE')} / ${r.discrepancy_orders_count.toLocaleString('ar-YE')}`,
          icon: AlertTriangle,
          tone: 'text-orange-600',
        },
      ]
    : []

  return (
    <div className='space-y-5'>
      <Card>
        <CardHeader className='flex flex-row flex-wrap items-center justify-between gap-3'>
          <div>
            <CardTitle>فلاتر التقارير المالية</CardTitle>
            <CardDescription>
              لا تُحتسب أي أرباح أو مستحقات للطلبات قبل تأكيد التسليم والتحصيل النقدي بالكامل.
            </CardDescription>
          </div>
          <Button
            variant='outline'
            size='sm'
            onClick={() => {
              void reportsQuery.refetch()
              void alertsQuery.refetch()
            }}
          >
            <RefreshCw className='size-4' /> تحديث
          </Button>
        </CardHeader>
        <CardContent className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
          {isStaff && (
            <div className='grid gap-1.5'>
              <Label>المحل</Label>
              <Select value={storeId || '__all__'} onValueChange={(v) => setStoreId(v === '__all__' ? '' : v)}>
                <SelectTrigger className='w-full'><SelectValue placeholder='كل المحلات' /></SelectTrigger>
                <SelectContent>
                  <SelectItem value='__all__'>كل المحلات</SelectItem>
                  {(storesQuery.data || []).map((s) => (
                    <SelectItem key={s.store_id} value={s.store_id}>
                      {s.store_name || s.store_id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className='grid gap-1.5'>
            <Label>من تاريخ</Label>
            <Input type='date' value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div className='grid gap-1.5'>
            <Label>إلى تاريخ</Label>
            <Input type='date' value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
          <div className='grid gap-1.5'>
            <Label>المندوب</Label>
            <Select value={agentId || '__all__'} onValueChange={(v) => setAgentId(v === '__all__' ? '' : v)}>
              <SelectTrigger className='w-full'><SelectValue placeholder='كل المناديب' /></SelectTrigger>
              <SelectContent>
                <SelectItem value='__all__'>كل المناديب</SelectItem>
                {(agentsQuery.data || []).map((a) => (
                  <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className='grid gap-1.5'>
            <Label>حالة الطلب</Label>
            <Select value={workflowStatus || '__all__'} onValueChange={(v) => setWorkflowStatus(v === '__all__' ? '' : v)}>
              <SelectTrigger className='w-full'><SelectValue placeholder='الكل' /></SelectTrigger>
              <SelectContent>
                <SelectItem value='__all__'>الكل</SelectItem>
                {Object.entries(WORKFLOW_STATUS_META).map(([k, m]) => (
                  <SelectItem key={k} value={k}>{m.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className='grid gap-1.5'>
            <Label>حالة التحصيل</Label>
            <Select value={collectionStatus || '__all__'} onValueChange={(v) => setCollectionStatus(v === '__all__' ? '' : v)}>
              <SelectTrigger className='w-full'><SelectValue placeholder='الكل' /></SelectTrigger>
              <SelectContent>
                <SelectItem value='__all__'>الكل</SelectItem>
                {Object.entries(COLLECTION_STATUS_META).map(([k, m]) => (
                  <SelectItem key={k} value={k}>{m.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className='grid gap-1.5'>
            <Label>حالة التسوية</Label>
            <Select value={settlementStatus || '__all__'} onValueChange={(v) => setSettlementStatus(v === '__all__' ? '' : v)}>
              <SelectTrigger className='w-full'><SelectValue placeholder='الكل' /></SelectTrigger>
              <SelectContent>
                <SelectItem value='__all__'>الكل</SelectItem>
                {Object.entries(SETTLEMENT_STATUS_LABELS).map(([k, label]) => (
                  <SelectItem key={k} value={k}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className='flex items-end'>
            <Button
              variant='ghost'
              className='w-full'
              onClick={() => {
                setStoreId('')
                setFromDate('')
                setToDate('')
                setAgentId('')
                setWorkflowStatus('')
                setCollectionStatus('')
                setSettlementStatus('')
              }}
            >
              مسح الفلاتر
            </Button>
          </div>
        </CardContent>
      </Card>

      {reportsQuery.isError ? (
        <AccountingQueryError error={reportsQuery.error} onRetry={() => void reportsQuery.refetch()} />
      ) : reportsQuery.isPending ? (
        <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-5'>
          {Array.from({ length: 10 }).map((_, idx) => (
            <div key={idx} className='h-24 animate-pulse rounded-xl border bg-muted/40' />
          ))}
        </div>
      ) : (
        <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-5'>
          {kpis.map((item) => {
            const Icon = item.icon
            return (
              <Card key={item.label} className='gap-2 py-4'>
                <CardContent className='space-y-1.5 px-4'>
                  <div className='flex items-center justify-between gap-2 text-xs text-muted-foreground'>
                    <span>{item.label}</span>
                    <Icon className={`size-4 shrink-0 ${item.tone}`} />
                  </div>
                  <p className='text-lg font-bold tabular-nums'>{item.value}</p>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className='flex items-center gap-2'>
            <AlertTriangle className='size-5 text-amber-600' />
            التنبيهات المالية والتشغيلية ({alerts.length.toLocaleString('ar-YE')})
          </CardTitle>
          <CardDescription>
            مواعيد التسوية القريبة والمتجاوزة، تجاوز الحدود الائتمانية، فروقات التحصيل، والطلبات بانتظار تأكيد التحصيل.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {alertsQuery.isError ? (
            <AccountingQueryError error={alertsQuery.error} onRetry={() => void alertsQuery.refetch()} />
          ) : alerts.length === 0 ? (
            <p className='rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground'>
              لا توجد تنبيهات مالية معلقة حاليًا.
            </p>
          ) : (
            <ul className='grid gap-2.5'>
              {alerts.map((alert) => (
                <li
                  key={alert.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm ${
                    alert.severity === 'high'
                      ? 'border-destructive/40 bg-destructive/5'
                      : 'border-amber-500/40 bg-amber-500/5'
                  }`}
                >
                  <div className='space-y-0.5'>
                    <p className='font-semibold'>{alert.title}</p>
                    <p className='text-xs text-muted-foreground'>{alert.message}</p>
                  </div>
                  <div className='flex items-center gap-2'>
                    {alert.order_id && (
                      <Button
                        size='sm'
                        variant='outline'
                        onClick={() => onNavigate('orders', { orderId: alert.order_id })}
                      >
                        عرض الطلب
                      </Button>
                    )}
                    {alert.store_id && (
                      <Button
                        size='sm'
                        variant='outline'
                        onClick={() => onNavigate('store-accounts', { storeId: alert.store_id })}
                      >
                        حساب المحل
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

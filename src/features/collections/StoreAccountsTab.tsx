import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  Download,
  FileSpreadsheet,
  ShieldAlert,
  Store,
} from 'lucide-react'
import { toast } from 'sonner'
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
import { Switch } from '@/components/ui/switch'
import { AccountingQueryError } from '@/features/accounting/AccountingQueryError'
import {
  SETTLEMENT_CYCLE_LABELS,
  SETTLEMENT_STATUS_LABELS,
  WORKFLOW_STATUS_META,
  collectionsQueryKey,
  exportStatementToExcel,
  exportStatementToPdf,
  fetchStoreFinancialAccount,
  fetchStoreFinancialAccounts,
  fetchStoreStatement,
  formatDateTime,
  formatMoneyMinor,
  parseMoneyInputToMinor,
  saveSettlementScheduleApi,
  saveStoreCreditLimitApi,
} from './collections-data'

function StoreScheduleForm({
  storeId,
  initialCycle,
  initialCustomDays,
  initialNextDueDate,
}: {
  storeId: string
  initialCycle: string
  initialCustomDays: number
  initialNextDueDate: string
}) {
  const queryClient = useQueryClient()
  const [cycle, setCycle] = useState(initialCycle)
  const [customDays, setCustomDays] = useState(String(initialCustomDays))
  const [nextDueDate, setNextDueDate] = useState(initialNextDueDate)

  const scheduleMutation = useMutation({
    mutationFn: saveSettlementScheduleApi,
    onSuccess: (res) => {
      toast.success(res.message || 'تم تحديث دورة التسوية.')
      void queryClient.invalidateQueries({ queryKey: ['nalsh-collections'] })
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'تعذر الحفظ.'),
  })

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    scheduleMutation.mutate({
      store_id: storeId,
      cycle,
      custom_interval_days: cycle === 'custom' ? Number(customDays) || 7 : undefined,
      next_due_date: nextDueDate || undefined,
    })
  }

  return (
    <form onSubmit={handleSubmit} className='grid gap-3'>
      <div className='grid gap-1.5'>
        <Label>دورة التسوية (الافتراضي: أسبوعيًا)</Label>
        <Select value={cycle} onValueChange={setCycle}>
          <SelectTrigger className='w-full'><SelectValue /></SelectTrigger>
          <SelectContent>
            {Object.entries(SETTLEMENT_CYCLE_LABELS).map(([k, label]) => (
              <SelectItem key={k} value={k}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {cycle === 'custom' && (
        <div className='grid gap-1.5'>
          <Label>الفاصل بالأيام</Label>
          <Input type='number' min='1' max='365' value={customDays} onChange={(e) => setCustomDays(e.target.value)} />
        </div>
      )}
      <div className='grid gap-1.5'>
        <Label>موعد التسوية القادم</Label>
        <Input type='date' value={nextDueDate} onChange={(e) => setNextDueDate(e.target.value)} />
      </div>
      <Button type='submit' size='sm' disabled={scheduleMutation.isPending}>حفظ دورة التسوية</Button>
    </form>
  )
}

function StoreCreditForm({
  storeId,
  currency,
  initialLimit,
  initialAutoSuspend,
  initialSuspended,
  initialReason,
}: {
  storeId: string
  currency: string
  initialLimit: number
  initialAutoSuspend: boolean
  initialSuspended: boolean
  initialReason: string
}) {
  const queryClient = useQueryClient()
  const [creditLimitInput, setCreditLimitInput] = useState(String(initialLimit))
  const [autoSuspend, setAutoSuspend] = useState(initialAutoSuspend)
  const [isSuspended, setIsSuspended] = useState(initialSuspended)
  const [suspendReason, setSuspendReason] = useState(initialReason)

  const creditMutation = useMutation({
    mutationFn: saveStoreCreditLimitApi,
    onSuccess: (res) => {
      toast.success(res.message || 'تم تحديث الحد الائتماني وحالة المحل.')
      void queryClient.invalidateQueries({ queryKey: ['nalsh-collections'] })
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'تعذر الحفظ.'),
  })

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    try {
      creditMutation.mutate({
        store_id: storeId,
        credit_limit_minor: parseMoneyInputToMinor(creditLimitInput || '0', currency),
        auto_suspend_on_exceed: autoSuspend,
        is_suspended: isSuspended,
        suspension_reason: suspendReason || undefined,
      })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'القيمة غير صالحة.')
    }
  }

  return (
    <form onSubmit={handleSubmit} className='grid gap-3'>
      <div className='grid gap-1.5'>
        <Label>الحد الائتماني ({currency}) — 0 بدون حد</Label>
        <Input type='number' min='0' value={creditLimitInput} onChange={(e) => setCreditLimitInput(e.target.value)} />
      </div>
      <div className='flex items-center justify-between gap-2 text-sm'>
        <span>إيقاف تلقائي عند تجاوز الحد</span>
        <Switch checked={autoSuspend} onCheckedChange={setAutoSuspend} />
      </div>
      <div className='flex items-center justify-between gap-2 text-sm'>
        <span>إيقاف استقبال طلبات جديدة يدويًا</span>
        <Switch checked={isSuspended} onCheckedChange={setIsSuspended} />
      </div>
      <Input
        value={suspendReason}
        onChange={(e) => setSuspendReason(e.target.value)}
        placeholder='سبب الإيقاف إن وجد'
      />
      <Button type='submit' size='sm' disabled={creditMutation.isPending}>حفظ الحد الائتماني</Button>
    </form>
  )
}

export function StoreAccountsTab({
  scope,
  role,
  initialStoreId,
}: {
  scope: string
  role: string
  initialStoreId?: string
}) {
  const isAdmin = role === 'admin'
  const isStaff = role === 'admin' || role === 'accountant'

  const accountsQuery = useQuery({
    queryKey: collectionsQueryKey(scope, 'store-accounts'),
    queryFn: () => fetchStoreFinancialAccounts(),
  })

  const accounts = accountsQuery.data ?? []
  const [manualStoreId, setManualStoreId] = useState('')
  const selectedStoreId = manualStoreId || initialStoreId || accounts[0]?.store_id || ''

  const detailQuery = useQuery({
    queryKey: collectionsQueryKey(scope, 'store-account-detail', selectedStoreId),
    queryFn: () => fetchStoreFinancialAccount(selectedStoreId),
    enabled: Boolean(selectedStoreId),
  })

  const [fromDate, setFromDate] = useState('2026-01-01')
  const [toDate, setToDate] = useState(() => new Date().toISOString().slice(0, 10))
  const detail = detailQuery.data

  const handleExport = async (format: 'pdf' | 'excel') => {
    if (!selectedStoreId) return
    try {
      const statement = await fetchStoreStatement(selectedStoreId, fromDate, toDate)
      if (format === 'excel') exportStatementToExcel(statement)
      else exportStatementToPdf(statement)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'تعذر تصدير كشف الحساب.')
    }
  }

  if (accountsQuery.isError) {
    return <AccountingQueryError error={accountsQuery.error} onRetry={() => void accountsQuery.refetch()} />
  }

  const acc = detail?.account
  const metrics = acc
    ? [
        { label: 'إجمالي قيمة الطلبات المكتملة', value: formatMoneyMinor(acc.completed_orders_total_minor, acc.currency) },
        { label: 'إجمالي المحصل من العملاء', value: formatMoneyMinor(acc.collected_from_customers_minor, acc.currency) },
        { label: 'إجمالي مستحقات المحل', value: formatMoneyMinor(acc.total_store_entitlement_minor, acc.currency) },
        { label: 'إجمالي مستحقات نالش', value: formatMoneyMinor(acc.total_nalsh_entitlement_minor, acc.currency) },
        { label: 'المبالغ المسددة لنالش', value: formatMoneyMinor(acc.total_settlements_received_minor, acc.currency) },
        { label: 'الرصيد المتبقي على المحل', value: formatMoneyMinor(acc.balance_due_to_nalsh_minor, acc.currency), highlight: acc.balance_due_to_nalsh_minor > 0 },
        { label: 'الرصيد المدفوع مقدمًا', value: formatMoneyMinor(acc.prepaid_credit_minor, acc.currency) },
        { label: 'المبالغ المتأخرة', value: formatMoneyMinor(acc.overdue_amount_minor, acc.currency), danger: acc.overdue_amount_minor > 0 },
        { label: 'آخر تاريخ تسوية', value: acc.last_settlement_at ? formatDateTime(acc.last_settlement_at) : 'لا توجد تسويات بعد' },
        { label: 'حالة استقبال الطلبات', value: detail?.credit_limit?.is_suspended ? 'موقوف مؤقتًا' : 'نشط' },
      ]
    : []

  return (
    <div className='grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]'>
      <Card className='h-fit'>
        <CardHeader className='pb-3'>
          <CardTitle className='flex items-center gap-2 text-base'>
            <Store className='size-4 text-primary' /> المحلات (حسابات معزولة)
          </CardTitle>
          <CardDescription>لكل محل حساب مالي مستقل تمامًا لا يُدمج مع غيره.</CardDescription>
        </CardHeader>
        <CardContent className='grid gap-2'>
          {accounts.length === 0 ? (
            <p className='text-xs text-muted-foreground'>لا توجد حسابات محلات بعد.</p>
          ) : (
            accounts.map((item) => (
              <button
                key={item.store_id}
                type='button'
                onClick={() => setManualStoreId(item.store_id)}
                className={`grid gap-1 rounded-lg border p-3 text-start text-sm transition-colors ${
                  selectedStoreId === item.store_id
                    ? 'border-primary bg-primary/5'
                    : 'hover:bg-accent/50'
                }`}
              >
                <span className='flex items-center justify-between gap-2 font-semibold'>
                  <span className='truncate'>{item.store_name || item.store_id}</span>
                  {(item.is_overdue || item.credit_limit_exceeded) && (
                    <AlertTriangle className='size-3.5 shrink-0 text-destructive' />
                  )}
                </span>
                <span className='text-xs text-muted-foreground'>
                  المتبقي لنالش: {formatMoneyMinor(item.balance_due_to_nalsh_minor, item.currency)}
                </span>
              </button>
            ))
          )}
        </CardContent>
      </Card>

      <div className='space-y-5'>
        {detailQuery.isError ? (
          <AccountingQueryError error={detailQuery.error} onRetry={() => void detailQuery.refetch()} />
        ) : !acc ? (
          <Card><CardContent className='p-8 text-center text-sm text-muted-foreground'>اختر محلًا لعرض حسابه المالي.</CardContent></Card>
        ) : (
          <>
            <Card>
              <CardHeader className='flex flex-row flex-wrap items-center justify-between gap-3'>
                <div>
                  <CardTitle className='flex items-center gap-2'>
                    الحساب المالي — {acc.store_name || acc.store_id}
                    {detail.credit_limit?.is_suspended ? (
                      <span className='inline-flex items-center gap-1 rounded-full bg-destructive/15 px-2.5 py-0.5 text-xs text-destructive'>
                        <ShieldAlert className='size-3.5' /> موقوف عن الطلبات الجديدة
                      </span>
                    ) : null}
                  </CardTitle>
                  <CardDescription>
                    دورة التسوية: {SETTLEMENT_CYCLE_LABELS[detail.schedule?.cycle || 'weekly']} — الموعد القادم: {detail.schedule?.next_due_date || 'غير محدد'}
                  </CardDescription>
                </div>
                <div className='flex flex-wrap items-center gap-2'>
                  <Input type='date' className='w-36' value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
                  <Input type='date' className='w-36' value={toDate} onChange={(e) => setToDate(e.target.value)} />
                  <Button size='sm' variant='outline' onClick={() => void handleExport('pdf')}>
                    <Download className='size-4' /> PDF
                  </Button>
                  <Button size='sm' variant='outline' onClick={() => void handleExport('excel')}>
                    <FileSpreadsheet className='size-4' /> Excel
                  </Button>
                </div>
              </CardHeader>
              <CardContent className='grid gap-3 sm:grid-cols-2 lg:grid-cols-5'>
                {metrics.map((m) => (
                  <div
                    key={m.label}
                    className={`rounded-lg border p-3 ${
                      m.danger
                        ? 'border-destructive/40 bg-destructive/5'
                        : m.highlight
                          ? 'border-amber-500/40 bg-amber-500/5'
                          : 'bg-muted/20'
                    }`}
                  >
                    <p className='text-[11px] text-muted-foreground'>{m.label}</p>
                    <p className='mt-1 text-sm font-bold tabular-nums'>{m.value}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className='text-base'>تفاصيل الطلبات داخل حساب المحل</CardTitle>
              </CardHeader>
              <CardContent>
                {detail.orders.length === 0 ? (
                  <p className='text-sm text-muted-foreground'>لا توجد طلبات لهذا المحل بعد.</p>
                ) : (
                  <div className='overflow-x-auto'>
                    <table className='w-full text-sm'>
                      <thead className='border-b bg-muted/40 text-xs text-muted-foreground'>
                        <tr>
                          <th className='p-2 text-start'>الطلب</th>
                          <th className='p-2 text-start'>الحالة</th>
                          <th className='p-2 text-start'>المطلوب</th>
                          <th className='p-2 text-start'>مستحق المحل</th>
                          <th className='p-2 text-start'>مستحق نالش</th>
                          <th className='p-2 text-start'>التسوية</th>
                        </tr>
                      </thead>
                      <tbody className='divide-y'>
                        {detail.orders.map((ord) => (
                          <tr key={ord.order_id}>
                            <td className='p-2 font-medium' dir='ltr'>{ord.order_id}</td>
                            <td className='p-2 text-xs'>{WORKFLOW_STATUS_META[ord.workflow_status]?.label || ord.workflow_status}</td>
                            <td className='p-2 tabular-nums'>{formatMoneyMinor(ord.customer_payable_minor, ord.currency)}</td>
                            <td className='p-2 tabular-nums'>{formatMoneyMinor(ord.store_entitlement_minor, ord.currency)}</td>
                            <td className='p-2 font-semibold tabular-nums'>{formatMoneyMinor(ord.nalsh_entitlement_minor, ord.currency)}</td>
                            <td className='p-2 text-xs'>{SETTLEMENT_STATUS_LABELS[ord.settlement_status || 'unsettled']}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            {isStaff && (
              <div className='grid gap-4 md:grid-cols-2'>
                <Card>
                  <CardHeader>
                    <CardTitle className='text-base'>إعدادات دورة وموعد التسوية</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <StoreScheduleForm
                      key={`${acc.store_id}-${detail.schedule?.cycle}-${detail.schedule?.next_due_date}`}
                      storeId={acc.store_id}
                      initialCycle={detail.schedule?.cycle || 'weekly'}
                      initialCustomDays={detail.schedule?.custom_interval_days || 7}
                      initialNextDueDate={detail.schedule?.next_due_date || ''}
                    />
                  </CardContent>
                </Card>

                {isAdmin && (
                  <Card>
                    <CardHeader>
                      <CardTitle className='text-base'>الحد الائتماني وإيقاف الطلبات (مدير المنصة)</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <StoreCreditForm
                        key={`${acc.store_id}-${detail.credit_limit?.credit_limit_minor}-${detail.credit_limit?.is_suspended}-${detail.credit_limit?.auto_suspend_on_exceed}`}
                        storeId={acc.store_id}
                        currency={acc.currency}
                        initialLimit={detail.credit_limit?.credit_limit_minor || 0}
                        initialAutoSuspend={Boolean(detail.credit_limit?.auto_suspend_on_exceed)}
                        initialSuspended={Boolean(detail.credit_limit?.is_suspended)}
                        initialReason={detail.credit_limit?.suspension_reason || ''}
                      />
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

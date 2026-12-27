import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, CheckCircle2, Flag } from 'lucide-react'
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
import { AccountingQueryError } from '@/features/accounting/AccountingQueryError'
import {
  COLLECTION_STATUS_META,
  PAYMENT_METHOD_LABELS,
  collectionsQueryKey,
  fetchCashCollections,
  fetchFinancialOrders,
  formatDateTime,
  formatMoneyMinor,
  makeIdempotencyKey,
  parseMoneyInputToMinor,
  recordCashCollectionApi,
  verifyCashCollectionApi,
} from './collections-data'

export function CashCollectionTab({ scope, role }: { scope: string; role: string }) {
  const queryClient = useQueryClient()
  const isStaff = role === 'admin' || role === 'accountant'
  const [discrepancyOnly, setDiscrepancyOnly] = useState(false)
  const [orderId, setOrderId] = useState('')
  const [collectedAmount, setCollectedAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [collectionStatus, setCollectionStatus] = useState('collected_full')
  const [courierNotes, setCourierNotes] = useState('')
  const [proofUrl, setProofUrl] = useState('')

  const collectionsQuery = useQuery({
    queryKey: collectionsQueryKey(scope, 'cash-collections', discrepancyOnly),
    queryFn: () => fetchCashCollections({ ...(discrepancyOnly ? { discrepancy_only: true } : {}) }),
  })
  const ordersQuery = useQuery({
    queryKey: collectionsQueryKey(scope, 'orders-for-collection'),
    queryFn: () => fetchFinancialOrders({ limit: 100 }),
  })

  const selectedOrder = (ordersQuery.data || []).find((o) => o.order_id === orderId)

  const recordMutation = useMutation({
    mutationFn: recordCashCollectionApi,
    onSuccess: (res) => {
      toast.success(res.message || 'تم تسجيل التحصيل النقدي.')
      setCollectedAmount('')
      setCourierNotes('')
      setProofUrl('')
      void queryClient.invalidateQueries({ queryKey: ['nalsh-collections'] })
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'تعذر تسجيل التحصيل.'),
  })
  const verifyMutation = useMutation({
    mutationFn: ({ id, decision, reason }: { id: string; decision: 'approve' | 'flag'; reason?: string }) =>
      verifyCashCollectionApi(id, decision, reason),
    onSuccess: (res) => {
      toast.success(res.message || 'تم تحديث حالة المراجعة.')
      void queryClient.invalidateQueries({ queryKey: ['nalsh-collections'] })
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'تعذر تأكيد التحصيل.'),
  })

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!orderId) return toast.error('اختر الطلب أولًا.')
    try {
      const currency = selectedOrder?.currency || 'YER'
      const amountMinor = collectedAmount
        ? parseMoneyInputToMinor(collectedAmount, currency)
        : collectionStatus === 'collected_full'
          ? selectedOrder?.customer_payable_minor || 0
          : 0
      recordMutation.mutate({
        order_id: orderId,
        collected_amount_minor: amountMinor,
        payment_method: paymentMethod,
        collection_status: collectionStatus,
        courier_notes: courierNotes || undefined,
        proof_url: proofUrl || undefined,
        idempotency_key: makeIdempotencyKey(`quick-col-${orderId}`),
      })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'المبلغ غير صالح.')
    }
  }

  const records = collectionsQuery.data || []

  return (
    <div className='space-y-5'>
      <Card>
        <CardHeader>
          <CardTitle>التحصيل النقدي — تسجيل عملية تسليم وتحصيل</CardTitle>
          <CardDescription>
            يُطابق المبلغ المحصل مع المطلوب تلقائيًا، ويُنشأ تنبيه فوري عند وجود أي فرق ولا يُعتمد ربح نالش قبل التأكيد.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
            <div className='grid gap-1.5'>
              <Label>رقم الطلب</Label>
              <Select
                value={orderId}
                onValueChange={(v) => {
                  setOrderId(v)
                  const found = (ordersQuery.data || []).find((o) => o.order_id === v)
                  if (found) setCollectedAmount(String(found.customer_payable_minor))
                }}
              >
                <SelectTrigger className='w-full'><SelectValue placeholder='اختر الطلب' /></SelectTrigger>
                <SelectContent>
                  {(ordersQuery.data || [])
                    .filter((o) => o.workflow_status !== 'cancelled' && o.workflow_status !== 'rejected_by_store')
                    .map((o) => (
                      <SelectItem key={o.order_id} value={o.order_id}>
                        {o.order_id} — {o.customer_name || 'عميل'} ({formatMoneyMinor(o.customer_payable_minor, o.currency)})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className='grid gap-1.5'>
              <Label>المبلغ المحصل فعليًا {selectedOrder ? `(المطلوب: ${formatMoneyMinor(selectedOrder.customer_payable_minor, selectedOrder.currency)})` : ''}</Label>
              <Input type='number' min='0' step='any' value={collectedAmount} onChange={(e) => setCollectedAmount(e.target.value)} />
            </div>
            <div className='grid gap-1.5'>
              <Label>طريقة الدفع</Label>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger className='w-full'><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(PAYMENT_METHOD_LABELS).slice(0, 5).map(([k, label]) => (
                    <SelectItem key={k} value={k}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className='grid gap-1.5'>
              <Label>حالة التحصيل</Label>
              <Select value={collectionStatus} onValueChange={setCollectionStatus}>
                <SelectTrigger className='w-full'><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(COLLECTION_STATUS_META).map(([k, m]) => (
                    <SelectItem key={k} value={k}>{m.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className='grid gap-1.5'>
              <Label>ملاحظات المندوب</Label>
              <Input value={courierNotes} onChange={(e) => setCourierNotes(e.target.value)} placeholder='تفاصيل التسليم' />
            </div>
            <div className='grid gap-1.5'>
              <Label>رابط إثبات التسليم (اختياري)</Label>
              <Input value={proofUrl} onChange={(e) => setProofUrl(e.target.value)} placeholder='https://...' />
            </div>
            <div className='sm:col-span-2 lg:col-span-3'>
              <Button type='submit' disabled={recordMutation.isPending}>تسجيل التحصيل النقدي</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className='flex flex-row flex-wrap items-center justify-between gap-2'>
          <div>
            <CardTitle>سجلات التحصيل النقدي والمطابقة</CardTitle>
            <CardDescription>راجع الفروقات وأكّد التحصيل لإدراج المستحقات في الحساب المالي للمحل.</CardDescription>
          </div>
          <Button
            size='sm'
            variant={discrepancyOnly ? 'default' : 'outline'}
            onClick={() => setDiscrepancyOnly((prev) => !prev)}
          >
            <AlertTriangle className='size-4' /> الفروقات فقط
          </Button>
        </CardHeader>
        <CardContent>
          {collectionsQuery.isError ? (
            <AccountingQueryError error={collectionsQuery.error} onRetry={() => void collectionsQuery.refetch()} />
          ) : records.length === 0 ? (
            <p className='p-6 text-center text-sm text-muted-foreground'>لا توجد سجلات تحصيل مطابقة حاليًا.</p>
          ) : (
            <div className='overflow-x-auto'>
              <table className='w-full text-sm'>
                <thead className='border-b bg-muted/40 text-xs text-muted-foreground'>
                  <tr>
                    <th className='p-2.5 text-start'>الطلب / المحل</th>
                    <th className='p-2.5 text-start'>المندوب</th>
                    <th className='p-2.5 text-start'>المطلوب</th>
                    <th className='p-2.5 text-start'>المحصّل</th>
                    <th className='p-2.5 text-start'>الفرق</th>
                    <th className='p-2.5 text-start'>الحالة</th>
                    <th className='p-2.5 text-start'>التاريخ</th>
                    {isStaff && <th className='p-2.5 text-end'>المراجعة</th>}
                  </tr>
                </thead>
                <tbody className='divide-y'>
                  {records.map((rec) => {
                    const meta = COLLECTION_STATUS_META[rec.collection_status] || { label: rec.collection_status, className: 'bg-muted' }
                    return (
                      <tr key={rec.id}>
                        <td className='p-2.5'>
                          <div className='font-medium' dir='ltr'>{rec.order_id}</div>
                          <div className='text-xs text-muted-foreground'>{rec.store_name || rec.store_id}</div>
                        </td>
                        <td className='p-2.5 text-xs'>{rec.delivery_agent_name || '—'}</td>
                        <td className='p-2.5 tabular-nums'>{formatMoneyMinor(rec.required_amount_minor, rec.currency)}</td>
                        <td className='p-2.5 font-semibold tabular-nums'>{formatMoneyMinor(rec.collected_amount_minor, rec.currency)}</td>
                        <td className={`p-2.5 font-semibold tabular-nums ${rec.discrepancy_minor !== 0 ? 'text-destructive' : 'text-emerald-600'}`}>
                          {rec.discrepancy_minor === 0 ? 'مطابق' : formatMoneyMinor(rec.discrepancy_minor, rec.currency)}
                        </td>
                        <td className='p-2.5'>
                          <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${meta.className}`}>{meta.label}</span>
                          {rec.flag_reason && <div className='mt-1 text-[11px] text-destructive'>{rec.flag_reason}</div>}
                        </td>
                        <td className='p-2.5 text-xs'>{formatDateTime(rec.collected_at || rec.created_at)}</td>
                        {isStaff && (
                          <td className='p-2.5 text-end'>
                            {rec.verification_status === 'verified' ? (
                              <span className='inline-flex items-center gap-1 text-xs font-semibold text-emerald-600'>
                                <CheckCircle2 className='size-3.5' /> مؤكد
                              </span>
                            ) : (
                              <div className='inline-flex gap-1.5'>
                                <Button
                                  size='sm'
                                  onClick={() => verifyMutation.mutate({ id: rec.id, decision: 'approve' })}
                                  disabled={verifyMutation.isPending}
                                >
                                  اعتماد
                                </Button>
                                <Button
                                  size='sm'
                                  variant='outline'
                                  onClick={() => verifyMutation.mutate({ id: rec.id, decision: 'flag', reason: 'تحويل للمراجعة المالية' })}
                                  disabled={verifyMutation.isPending}
                                >
                                  <Flag className='size-3.5' />
                                </Button>
                              </div>
                            )}
                          </td>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

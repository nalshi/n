import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Receipt, SlidersHorizontal } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { AccountingQueryError } from '@/features/accounting/AccountingQueryError'
import {
  PAYMENT_METHOD_LABELS,
  collectionsQueryKey,
  fetchFinancialAdjustments,
  fetchFinancialOrders,
  fetchStoreFinancialAccounts,
  fetchStoreSettlements,
  formatDateTime,
  formatMoneyMinor,
  makeIdempotencyKey,
  parseMoneyInputToMinor,
  recordFinancialAdjustmentApi,
  recordStoreSettlementApi,
} from './collections-data'

export function SettlementsTab({ scope, role }: { scope: string; role: string }) {
  const queryClient = useQueryClient()
  const isAdmin = role === 'admin'
  const isStaff = role === 'admin' || role === 'accountant'

  const [storeId, setStoreId] = useState('')
  const [amountInput, setAmountInput] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('bank_transfer')
  const [transferRef, setTransferRef] = useState('')
  const [receiptUrl, setReceiptUrl] = useState('')
  const [notes, setNotes] = useState('')
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([])

  // Adjustment state (admin only)
  const [adjType, setAdjType] = useState('increase_nalsh_due')
  const [adjAmount, setAdjAmount] = useState('')
  const [adjReason, setAdjReason] = useState('')

  const accountsQuery = useQuery({
    queryKey: collectionsQueryKey(scope, 'store-accounts'),
    queryFn: () => fetchStoreFinancialAccounts(),
  })
  const settlementsQuery = useQuery({
    queryKey: collectionsQueryKey(scope, 'settlements', storeId),
    queryFn: () => fetchStoreSettlements(storeId ? { store_id: storeId } : {}),
  })
  const adjustmentsQuery = useQuery({
    queryKey: collectionsQueryKey(scope, 'adjustments', storeId),
    queryFn: () => fetchFinancialAdjustments(storeId || undefined),
  })
  const eligibleOrdersQuery = useQuery({
    queryKey: collectionsQueryKey(scope, 'eligible-orders', storeId),
    queryFn: () => fetchFinancialOrders({ store_id: storeId }),
    enabled: Boolean(storeId && isStaff),
  })

  const activeAccount = (accountsQuery.data || []).find((a) => a.store_id === storeId)
  const eligibleOrders = (eligibleOrdersQuery.data || []).filter(
    (o) =>
      Number(o.revenue_recognized) === 1 &&
      o.settlement_status !== 'settled' &&
      o.settlement_status !== 'reversed' &&
      Number(o.nalsh_entitlement_minor || 0) > Number(o.settled_minor || 0)
  )

  const settlementMutation = useMutation({
    mutationFn: recordStoreSettlementApi,
    onSuccess: (res) => {
      toast.success(res.message || 'تم تسجيل التسوية المالية.')
      setAmountInput('')
      setTransferRef('')
      setReceiptUrl('')
      setNotes('')
      setSelectedOrderIds([])
      void queryClient.invalidateQueries({ queryKey: ['nalsh-collections'] })
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'تعذر تسجيل التسوية.'),
  })
  const adjMutation = useMutation({
    mutationFn: recordFinancialAdjustmentApi,
    onSuccess: (res) => {
      toast.success(res.message || 'تم اعتماد التعديل المالي.')
      setAdjAmount('')
      setAdjReason('')
      void queryClient.invalidateQueries({ queryKey: ['nalsh-collections'] })
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'تعذر تسجيل التعديل.'),
  })

  const toggleOrder = (orderId: string) => {
    setSelectedOrderIds((prev) =>
      prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId]
    )
  }

  const handleSettlementSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!storeId) return toast.error('اختر المحل أولًا.')
    try {
      settlementMutation.mutate({
        store_id: storeId,
        amount_minor: parseMoneyInputToMinor(amountInput, activeAccount?.currency || 'YER'),
        payment_method: paymentMethod,
        transfer_reference: transferRef || undefined,
        receipt_url: receiptUrl || undefined,
        notes: notes || undefined,
        ...(selectedOrderIds.length > 0 ? { order_ids: selectedOrderIds } : {}),
        idempotency_key: makeIdempotencyKey(`stl-${storeId}`),
      })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'تحقق من المبلغ المستلم.')
    }
  }

  const handleAdjustmentSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!storeId) return toast.error('اختر المحل أولًا.')
    try {
      adjMutation.mutate({
        store_id: storeId,
        adjustment_type: adjType,
        amount_minor: parseMoneyInputToMinor(adjAmount, activeAccount?.currency || 'YER'),
        reason: adjReason,
        idempotency_key: makeIdempotencyKey(`adj-${storeId}`),
      })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'تحقق من قيمة التعديل.')
    }
  }

  const settlements = settlementsQuery.data || []

  return (
    <div className='space-y-5'>
      {isStaff && (
        <div className='grid gap-4 lg:grid-cols-2'>
          <Card>
            <CardHeader>
              <CardTitle className='flex items-center gap-2'>
                <Receipt className='size-5 text-primary' /> تسجيل تسوية مالية مستلمة
              </CardTitle>
              <CardDescription>
                يدعم التسوية الكاملة، التسوية الجزئية، تسوية مجموعة طلبات دفعة واحدة، والرصيد المرحل. لا يُغلق الحساب عند الدفع الجزئي.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSettlementSubmit} className='grid gap-3'>
                <div className='grid gap-1.5'>
                  <Label>المحل</Label>
                  <Select value={storeId} onValueChange={(v) => { setStoreId(v); setSelectedOrderIds([]) }}>
                    <SelectTrigger className='w-full'><SelectValue placeholder='اختر المحل' /></SelectTrigger>
                    <SelectContent>
                      {(accountsQuery.data || []).map((a) => (
                        <SelectItem key={a.store_id} value={a.store_id}>
                          {a.store_name || a.store_id} (المستحق: {formatMoneyMinor(a.balance_due_to_nalsh_minor, a.currency)})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {activeAccount && (
                  <p className='rounded-lg bg-muted/40 p-2.5 text-xs'>
                    الرصيد الحالي المستحق لنالش: <strong>{formatMoneyMinor(activeAccount.balance_due_to_nalsh_minor, activeAccount.currency)}</strong>
                    {activeAccount.prepaid_credit_minor > 0 && ` | مدفوع مقدمًا: ${formatMoneyMinor(activeAccount.prepaid_credit_minor, activeAccount.currency)}`}
                  </p>
                )}
                <div className='grid gap-3 sm:grid-cols-2'>
                  <div className='grid gap-1.5'>
                    <Label>المبلغ المستلم</Label>
                    <Input required type='number' min='1' value={amountInput} onChange={(e) => setAmountInput(e.target.value)} />
                  </div>
                  <div className='grid gap-1.5'>
                    <Label>طريقة السداد</Label>
                    <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                      <SelectTrigger className='w-full'><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(PAYMENT_METHOD_LABELS).filter(([k]) => k !== 'mixed').map(([k, label]) => (
                          <SelectItem key={k} value={k}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className='grid gap-3 sm:grid-cols-2'>
                  <Input value={transferRef} onChange={(e) => setTransferRef(e.target.value)} placeholder='رقم التحويل أو الحوالة' />
                  <Input value={receiptUrl} onChange={(e) => setReceiptUrl(e.target.value)} placeholder='رابط صورة الإيصال (اختياري)' />
                </div>
                {eligibleOrders.length > 0 && (
                  <div className='space-y-2 rounded-lg border p-3'>
                    <p className='text-xs font-semibold'>تخصيص لطلبات محددة (اختياري — افتراضيًا الأقدم أولًا)</p>
                    <div className='grid max-h-40 gap-2 overflow-y-auto'>
                      {eligibleOrders.map((ord) => {
                        const due = Number(ord.nalsh_entitlement_minor || 0) - Number(ord.settled_minor || 0)
                        return (
                          <label key={ord.order_id} className='flex cursor-pointer items-center justify-between gap-2 text-xs'>
                            <span className='flex items-center gap-2'>
                              <Checkbox
                                checked={selectedOrderIds.includes(ord.order_id)}
                                onCheckedChange={() => toggleOrder(ord.order_id)}
                              />
                              <span dir='ltr'>{ord.order_id}</span>
                            </span>
                            <span className='tabular-nums'>المتبقي: {formatMoneyMinor(due, ord.currency)}</span>
                          </label>
                        )
                      })}
                    </div>
                  </div>
                )}
                <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder='ملاحظات التسوية' />
                <Button type='submit' disabled={settlementMutation.isPending}>اعتماد وحفظ التسوية</Button>
              </form>
            </CardContent>
          </Card>

          {isAdmin && (
            <Card>
              <CardHeader>
                <CardTitle className='flex items-center gap-2'>
                  <SlidersHorizontal className='size-5 text-amber-600' /> تعديلات مالية معتمدة (مدير المنصة)
                </CardTitle>
                <CardDescription>
                  لا يُسمح بتعديل أو حذف السجل المالي التاريخي؛ أي تصحيح يتم عبر قيد تعديل أو حركة عكسية موثقة.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAdjustmentSubmit} className='grid gap-3'>
                  <div className='grid gap-1.5'>
                    <Label>نوع التعديل</Label>
                    <Select value={adjType} onValueChange={setAdjType}>
                      <SelectTrigger className='w-full'><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value='increase_nalsh_due'>زيادة مستحق نالش على المحل</SelectItem>
                        <SelectItem value='decrease_nalsh_due'>تخفيض مستحق نالش</SelectItem>
                        <SelectItem value='opening_balance'>رصيد سابق مرحل</SelectItem>
                        <SelectItem value='correction_reversal'>تصحيح / قيد عكسي</SelectItem>
                        <SelectItem value='penalty'>غرامة متفق عليها</SelectItem>
                        <SelectItem value='waiver'>إعفاء معتمد</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className='grid gap-1.5'>
                    <Label>القيمة</Label>
                    <Input required type='number' min='1' value={adjAmount} onChange={(e) => setAdjAmount(e.target.value)} />
                  </div>
                  <Textarea required value={adjReason} onChange={(e) => setAdjReason(e.target.value)} placeholder='السبب الموثق للتعديل المالي (إلزامي)' />
                  <Button type='submit' variant='outline' disabled={adjMutation.isPending}>
                    اعتماد قيد التعديل
                  </Button>
                </form>
                {(adjustmentsQuery.data || []).length > 0 && (
                  <div className='mt-4 border-t pt-3 text-xs'>
                    <p className='mb-2 font-semibold'>آخر التعديلات المعتمدة:</p>
                    <ul className='grid gap-1.5'>
                      {(adjustmentsQuery.data || []).slice(0, 5).map((a) => (
                        <li key={a.id} className='flex justify-between gap-2'>
                          <span className='truncate'>{a.reason}</span>
                          <span className='font-semibold tabular-nums'>
                            {a.signed_delta_minor > 0 ? '+' : ''}
                            {formatMoneyMinor(a.signed_delta_minor, a.currency)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>سجل التسويات المالية المستلمة (غير قابل للحذف)</CardTitle>
        </CardHeader>
        <CardContent>
          {settlementsQuery.isError ? (
            <AccountingQueryError error={settlementsQuery.error} onRetry={() => void settlementsQuery.refetch()} />
          ) : settlements.length === 0 ? (
            <p className='p-6 text-center text-sm text-muted-foreground'>لا توجد تسويات مسجلة حاليًا.</p>
          ) : (
            <div className='overflow-x-auto'>
              <table className='w-full text-sm'>
                <thead className='border-b bg-muted/40 text-xs text-muted-foreground'>
                  <tr>
                    <th className='p-2.5 text-start'>رقم التسوية</th>
                    <th className='p-2.5 text-start'>المحل</th>
                    <th className='p-2.5 text-start'>المبلغ المستلم</th>
                    <th className='p-2.5 text-start'>الطريقة / المرجع</th>
                    <th className='p-2.5 text-start'>الرصيد قبل ← بعد</th>
                    <th className='p-2.5 text-start'>المسؤول</th>
                    <th className='p-2.5 text-start'>التاريخ</th>
                  </tr>
                </thead>
                <tbody className='divide-y'>
                  {settlements.map((s) => (
                    <tr key={s.id}>
                      <td className='p-2.5 font-medium' dir='ltr'>{s.settlement_number}</td>
                      <td className='p-2.5'>{s.store_name || s.store_id}</td>
                      <td className='p-2.5 font-bold text-emerald-700 tabular-nums dark:text-emerald-300'>
                        {formatMoneyMinor(s.amount_minor, s.currency)}
                      </td>
                      <td className='p-2.5 text-xs'>
                        <div>{PAYMENT_METHOD_LABELS[s.payment_method] || s.payment_method}</div>
                        {s.transfer_reference && <div className='text-muted-foreground'>{s.transfer_reference}</div>}
                        {s.receipt_url && (
                          <a href={s.receipt_url} target='_blank' rel='noreferrer' className='text-primary underline'>
                            عرض الإيصال
                          </a>
                        )}
                      </td>
                      <td className='p-2.5 text-xs tabular-nums'>
                        {formatMoneyMinor(s.balance_before_minor, s.currency)} ← <strong>{formatMoneyMinor(s.balance_after_minor, s.currency)}</strong>
                      </td>
                      <td className='p-2.5 text-xs'>{s.recorded_by}</td>
                      <td className='p-2.5 text-xs'>{formatDateTime(s.settled_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

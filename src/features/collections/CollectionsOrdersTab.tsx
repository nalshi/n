import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  CheckCircle2,
  Copy,
  MessageSquare,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Truck,
  Wallet,
  XCircle,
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
  BENEFICIARY_LABELS,
  COLLECTION_STATUS_META,
  DISCOUNT_BEARER_LABELS,
  PAYMENT_METHOD_LABELS,
  SETTLEMENT_STATUS_LABELS,
  WORKFLOW_STATUS_META,
  assignOrderCourierApi,
  cancelFinancialOrderApi,
  collectionsQueryKey,
  createManualFinancialOrderApi,
  fetchDeliveryAgents,
  fetchFinancialOrderDetail,
  fetchFinancialOrders,
  fetchProductsFinancialTerms,
  fetchStoreFinancialAccounts,
  formatDateTime,
  formatMoneyMinor,
  logOrderDispatchApi,
  parseMoneyInputToMinor,
  recordCashCollectionApi,
  recordOrderRefundApi,
  syncExistingOrdersApi,
  updateOrderWorkflowApi,
  type FinancialOrder,
} from './collections-data'

function StatusPill({ status, map }: { status: string; map: Record<string, { label: string; className: string }> }) {
  const meta = map[status] || { label: status, className: 'bg-muted text-muted-foreground' }
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.className}`}>
      {meta.label}
    </span>
  )
}

export function CollectionsOrdersTab({
  scope,
  role,
  initialOrderId,
}: {
  scope: string
  role: string
  initialOrderId?: string
}) {
  const queryClient = useQueryClient()
  const isAdmin = role === 'admin'
  const isStaff = role === 'admin' || role === 'accountant'
  const isCourier = role === 'delivery'

  const [workflowFilter, setWorkflowFilter] = useState('')
  const [collectionFilter, setCollectionFilter] = useState('')
  const [search, setSearch] = useState('')
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(initialOrderId || null)
  const [createOpen, setCreateOpen] = useState(false)

  const ordersQuery = useQuery({
    queryKey: collectionsQueryKey(scope, 'orders', { workflowFilter, collectionFilter, search }),
    queryFn: () =>
      fetchFinancialOrders({
        ...(workflowFilter ? { workflow_status: workflowFilter } : {}),
        ...(collectionFilter ? { collection_status: collectionFilter } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
      }),
  })
  const agentsQuery = useQuery({
    queryKey: collectionsQueryKey(scope, 'agents'),
    queryFn: fetchDeliveryAgents,
    enabled: !isCourier,
  })
  const storesQuery = useQuery({
    queryKey: collectionsQueryKey(scope, 'stores-filter'),
    queryFn: () => fetchStoreFinancialAccounts(),
    enabled: isStaff,
  })
  const productsQuery = useQuery({
    queryKey: collectionsQueryKey(scope, 'products-terms'),
    queryFn: () => fetchProductsFinancialTerms(),
    enabled: createOpen && !isCourier,
  })

  const syncMutation = useMutation({
    mutationFn: syncExistingOrdersApi,
    onSuccess: (res) => {
      toast.success(res.message || 'تمت مزامنة الطلبات بنجاح.')
      void queryClient.invalidateQueries({ queryKey: ['nalsh-collections'] })
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'تعذر المزامنة.'),
  })

  const orders = ordersQuery.data || []

  return (
    <div className='space-y-4'>
      <Card>
        <CardHeader className='flex flex-row flex-wrap items-center justify-between gap-3'>
          <div>
            <CardTitle>الطلبات ودورة التحصيل النقدي (16 حالة)</CardTitle>
            <CardDescription>
              {isCourier
                ? 'عرض الطلبات المسندة إليك لتأكيد التسليم وتسجيل المبلغ المحصل فقط.'
                : 'إرسال الطلب للمحل عبر الرسائل النصية أو الاتصال، متابعة القبول والتجهيز والإسناد للمندوب، ثم تأكيد التحصيل.'}
            </CardDescription>
          </div>
          {!isCourier && (
            <div className='flex flex-wrap gap-2'>
              <Button variant='outline' size='sm' onClick={() => syncMutation.mutate()} disabled={syncMutation.isPending}>
                <RefreshCw className={`size-4 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
                مزامنة الطلبات الحالية
              </Button>
              <Button size='sm' onClick={() => setCreateOpen(true)}>
                <Plus className='size-4' /> إنشاء طلب مالي جديد
              </Button>
            </div>
          )}
        </CardHeader>
        <CardContent className='grid gap-3 sm:grid-cols-3'>
          <Input
            placeholder='بحث برقم الطلب أو العميل أو المحل...'
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select value={workflowFilter || '__all__'} onValueChange={(v) => setWorkflowFilter(v === '__all__' ? '' : v)}>
            <SelectTrigger className='w-full'><SelectValue placeholder='كل حالات الطلب' /></SelectTrigger>
            <SelectContent>
              <SelectItem value='__all__'>كل حالات الطلب</SelectItem>
              {Object.entries(WORKFLOW_STATUS_META).map(([k, m]) => (
                <SelectItem key={k} value={k}>{m.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={collectionFilter || '__all__'} onValueChange={(v) => setCollectionFilter(v === '__all__' ? '' : v)}>
            <SelectTrigger className='w-full'><SelectValue placeholder='كل حالات التحصيل' /></SelectTrigger>
            <SelectContent>
              <SelectItem value='__all__'>كل حالات التحصيل</SelectItem>
              {Object.entries(COLLECTION_STATUS_META).map(([k, m]) => (
                <SelectItem key={k} value={k}>{m.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {ordersQuery.isError ? (
        <AccountingQueryError error={ordersQuery.error} onRetry={() => void ordersQuery.refetch()} />
      ) : orders.length === 0 ? (
        <Card>
          <CardContent className='p-8 text-center text-sm text-muted-foreground'>
            {ordersQuery.isPending
              ? 'جاري تحميل الطلبات...'
              : 'لا توجد طلبات مسجلة في نظام التحصيل حاليًا. استخدم "مزامنة الطلبات الحالية" أو "إنشاء طلب مالي جديد".'}
          </CardContent>
        </Card>
      ) : (
        <div className='overflow-x-auto rounded-xl border bg-card'>
          <table className='w-full text-sm'>
            <thead className='border-b bg-muted/40 text-xs text-muted-foreground'>
              <tr>
                <th className='p-3 text-start'>رقم الطلب</th>
                <th className='p-3 text-start'>المحل / العميل</th>
                <th className='p-3 text-start'>المندوب</th>
                <th className='p-3 text-start'>المطلوب من العميل</th>
                {!isCourier && <th className='p-3 text-start'>مستحق المحل</th>}
                {!isCourier && <th className='p-3 text-start'>مستحق نالش</th>}
                <th className='p-3 text-start'>حالة الطلب</th>
                <th className='p-3 text-start'>التحصيل</th>
                <th className='p-3 text-end'>إدارة</th>
              </tr>
            </thead>
            <tbody className='divide-y'>
              {orders.map((order) => (
                <tr key={order.order_id} className='hover:bg-accent/30'>
                  <td className='p-3 font-medium' dir='ltr'>{order.order_id}</td>
                  <td className='p-3'>
                    <div className='font-medium'>{order.store_name || order.store_id}</div>
                    <div className='text-xs text-muted-foreground'>{order.customer_name || 'عميل'}</div>
                  </td>
                  <td className='p-3 text-xs'>{order.delivery_agent_name || 'غير مسند'}</td>
                  <td className='p-3 font-semibold tabular-nums'>
                    {formatMoneyMinor(order.customer_payable_minor, order.currency)}
                  </td>
                  {!isCourier && (
                    <td className='p-3 tabular-nums'>
                      {formatMoneyMinor(order.store_entitlement_minor, order.currency)}
                    </td>
                  )}
                  {!isCourier && (
                    <td className='p-3 font-semibold text-emerald-700 tabular-nums dark:text-emerald-300'>
                      {formatMoneyMinor(order.nalsh_entitlement_minor, order.currency)}
                    </td>
                  )}
                  <td className='p-3'><StatusPill status={order.workflow_status} map={WORKFLOW_STATUS_META} /></td>
                  <td className='p-3'><StatusPill status={order.collection_status} map={COLLECTION_STATUS_META} /></td>
                  <td className='p-3 text-end'>
                    <Button size='sm' variant='outline' onClick={() => setSelectedOrderId(order.order_id)}>
                      التفاصيل والإجراءات
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedOrderId && (
        <FinancialOrderDetailDialog
          orderId={selectedOrderId}
          scope={scope}
          role={role}
          isAdmin={isAdmin}
          isStaff={isStaff}
          isCourier={isCourier}
          agents={agentsQuery.data || []}
          onClose={() => setSelectedOrderId(null)}
        />
      )}

      {createOpen && (
        <CreateManualOrderDialog
          stores={storesQuery.data || []}
          products={productsQuery.data || []}
          isStaff={isStaff}
          onClose={() => setCreateOpen(false)}
          onCreated={(order) => {
            setCreateOpen(false)
            setSelectedOrderId(order.order_id)
            void queryClient.invalidateQueries({ queryKey: ['nalsh-collections'] })
          }}
        />
      )}
    </div>
  )
}

function FinancialOrderDetailDialog({
  orderId,
  scope,
  role,
  isAdmin,
  isStaff,
  isCourier,
  agents,
  onClose,
}: {
  orderId: string
  scope: string
  role: string
  isAdmin: boolean
  isStaff: boolean
  isCourier: boolean
  agents: Array<{ id: string; name: string; phone: string }>
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const detailQuery = useQuery({
    queryKey: collectionsQueryKey(scope, 'order-detail', orderId),
    queryFn: () => fetchFinancialOrderDetail(orderId),
  })

  const [rejectReason, setRejectReason] = useState('')
  const [courierId, setCourierId] = useState('')
  const [nextStatus, setNextStatus] = useState('')
  const [collectedInput, setCollectedInput] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [colStatus, setColStatus] = useState('collected_full')
  const [courierNotes, setCourierNotes] = useState('')
  const [proofUrl, setProofUrl] = useState('')
  const [refundAmount, setRefundAmount] = useState('')
  const [refundReason, setRefundReason] = useState('')
  const [refundBearer, setRefundBearer] = useState('store')

  const refreshAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['nalsh-collections'] })
  }

  const dispatchMutation = useMutation({
    mutationFn: logOrderDispatchApi,
    onSuccess: (res) => {
      toast.success(res.message || 'تم تسجيل الإجراء.')
      refreshAll()
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'تعذر تسجيل الإجراء.'),
  })
  const assignMutation = useMutation({
    mutationFn: ({ agentId, name }: { agentId: string; name?: string }) =>
      assignOrderCourierApi(orderId, agentId, name),
    onSuccess: (res) => {
      toast.success(res.message || 'تم إسناد المندوب.')
      refreshAll()
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'تعذر الإسناد.'),
  })
  const statusMutation = useMutation({
    mutationFn: ({ status, reason }: { status: string; reason?: string }) =>
      updateOrderWorkflowApi(orderId, status, reason),
    onSuccess: (res) => {
      toast.success(res.message || 'تم تحديث الحالة.')
      refreshAll()
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'تعذر تحديث الحالة.'),
  })
  const collectionMutation = useMutation({
    mutationFn: recordCashCollectionApi,
    onSuccess: (res) => {
      toast.success(res.message || 'تم تسجيل التحصيل النقدي.')
      refreshAll()
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'تعذر تسجيل التحصيل.'),
  })
  const cancelMutation = useMutation({
    mutationFn: (reason: string) => cancelFinancialOrderApi(orderId, reason),
    onSuccess: (res) => {
      toast.success(res.message || 'تم إلغاء الطلب.')
      refreshAll()
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'تعذر إلغاء الطلب.'),
  })
  const refundMutation = useMutation({
    mutationFn: recordOrderRefundApi,
    onSuccess: (res) => {
      toast.success(res.message || 'تم تسجيل المرتجع.')
      setRefundAmount('')
      setRefundReason('')
      refreshAll()
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'تعذر تسجيل المرتجع.'),
  })

  const order = detailQuery.data?.order
  const collections = detailQuery.data?.collections || []
  const cleanStorePhone = (order?.store_phone || '').replace(/[^\d+]/g, '')

  const handleCopyDispatch = async () => {
    if (!order?.dispatch_message) return
    try {
      await navigator.clipboard.writeText(order.dispatch_message)
      toast.success('تم نسخ تفاصيل الطلب لإرسالها للمحل.')
      dispatchMutation.mutate({ order_id: orderId, event_type: 'details_copied', channel: 'clipboard' })
    } catch {
      toast.error('تعذر النسخ التلقائي. يمكنك تحديد النص ونسخه يدويًا.')
    }
  }

  const handleOpenSms = () => {
    if (!order?.dispatch_message) return
    const smsHref = `sms:${cleanStorePhone}?body=${encodeURIComponent(order.dispatch_message)}`
    window.open(smsHref, '_self')
    dispatchMutation.mutate({ order_id: orderId, event_type: 'sms_opened', channel: 'sms' })
  }

  const handleCallStore = () => {
    if (!cleanStorePhone) {
      toast.error('رقم هاتف المحل غير مسجل بعد.')
      return
    }
    window.open(`tel:${cleanStorePhone}`, '_self')
    dispatchMutation.mutate({ order_id: orderId, event_type: 'call_initiated', channel: 'phone' })
  }

  const submitCollection = (e: FormEvent) => {
    e.preventDefault()
    if (!order) return
    try {
      const amountMinor = collectedInput
        ? parseMoneyInputToMinor(collectedInput, order.currency)
        : colStatus === 'collected_full'
          ? order.customer_payable_minor
          : 0
      collectionMutation.mutate({
        order_id: orderId,
        collected_amount_minor: amountMinor,
        payment_method: paymentMethod,
        collection_status: colStatus,
        courier_notes: courierNotes || undefined,
        proof_url: proofUrl || undefined,
        confirm_now: isStaff && colStatus === 'collected_full' && amountMinor === order.customer_payable_minor,
        idempotency_key: `col-${orderId}-${Date.now()}`,
      })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'تحقق من المبلغ المدخل.')
    }
  }

  const submitRefund = (e: FormEvent) => {
    e.preventDefault()
    if (!order) return
    try {
      refundMutation.mutate({
        order_id: orderId,
        refund_amount_minor: parseMoneyInputToMinor(refundAmount, order.currency),
        cost_bearer: refundBearer,
        reason: refundReason,
        restock: true,
        idempotency_key: `rfd-${orderId}-${Date.now()}`,
      })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'تحقق من بيانات المرتجع.')
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='max-h-[92svh] overflow-y-auto font-ibm-plex-sans-arabic sm:max-w-3xl'>
        <DialogHeader>
          <DialogTitle className='flex flex-wrap items-center gap-2'>
            <span>تفاصيل الطلب</span>
            <bdi dir='ltr' className='text-sm text-muted-foreground'>{orderId}</bdi>
            {order && <StatusPill status={order.workflow_status} map={WORKFLOW_STATUS_META} />}
          </DialogTitle>
          <DialogDescription>
            {order ? `${order.store_name || order.store_id} — ${formatDateTime(order.created_at)}` : 'جاري التحميل...'}
          </DialogDescription>
        </DialogHeader>

        {detailQuery.isError ? (
          <AccountingQueryError error={detailQuery.error} onRetry={() => void detailQuery.refetch()} />
        ) : !order ? (
          <div className='p-6 text-center text-sm text-muted-foreground'>جاري تحميل البيانات...</div>
        ) : (
          <div className='space-y-4'>
            <section className='grid gap-2 rounded-xl border p-4 text-sm sm:grid-cols-2'>
              <div><strong>العميل:</strong> {order.customer_name || 'عميل'}</div>
              <div><strong>هاتف العميل:</strong> <bdi dir='ltr'>{order.customer_phone || 'غير متوفر'}</bdi></div>
              <div className='sm:col-span-2'><strong>العنوان:</strong> {order.delivery_address || 'غير محدد'}</div>
              {order.notes && <div className='sm:col-span-2'><strong>ملاحظات:</strong> {order.notes}</div>}
              <div><strong>المبلغ المطلوب من العميل:</strong> {formatMoneyMinor(order.customer_payable_minor, order.currency)}</div>
              <div><strong>رسوم التوصيل:</strong> {formatMoneyMinor(order.delivery_fee_minor, order.currency)} ({BENEFICIARY_LABELS[order.delivery_fee_beneficiary] || order.delivery_fee_beneficiary})</div>
              {!isCourier && (
                <>
                  <div><strong>مستحق المحل:</strong> {formatMoneyMinor(order.store_entitlement_minor, order.currency)}</div>
                  <div className='text-emerald-700 dark:text-emerald-300'>
                    <strong>مستحق نالش:</strong> {formatMoneyMinor(order.nalsh_entitlement_minor, order.currency)}
                    {order.revenue_recognized ? ' (محقق ومقيد)' : ' (غير محقق قبل تأكيد التحصيل)'}
                  </div>
                  <div><strong>حالة التسوية:</strong> {SETTLEMENT_STATUS_LABELS[order.settlement_status || 'unsettled']}</div>
                  <div><strong>الرصيد المسوّى:</strong> {formatMoneyMinor(order.settled_minor, order.currency)}</div>
                </>
              )}
            </section>

            {/* إرسال الطلب للمحل */}
            {!isCourier && order.dispatch_message && (
              <section className='space-y-3 rounded-xl border p-4'>
                <h3 className='font-semibold'>إرسال الطلب للمحل والتأكيدات</h3>
                <Textarea readOnly rows={7} value={order.dispatch_message} className='text-xs leading-6' />
                <div className='flex flex-wrap gap-2'>
                  <Button size='sm' onClick={handleOpenSms}>
                    <MessageSquare className='size-4' /> إرسال رسالة نصية للمحل
                  </Button>
                  <Button size='sm' variant='outline' onClick={handleCallStore}>
                    <Phone className='size-4' /> الاتصال بالمحل
                  </Button>
                  <Button size='sm' variant='outline' onClick={() => void handleCopyDispatch()}>
                    <Copy className='size-4' /> نسخ تفاصيل الطلب
                  </Button>
                  <Button
                    size='sm'
                    variant='secondary'
                    onClick={() => dispatchMutation.mutate({ order_id: orderId, event_type: 'receipt_confirmed' })}
                  >
                    <CheckCircle2 className='size-4' /> تأكيد استلام المحل
                  </Button>
                  <Button
                    size='sm'
                    variant='secondary'
                    onClick={() => dispatchMutation.mutate({ order_id: orderId, event_type: 'availability_confirmed' })}
                  >
                    <CheckCircle2 className='size-4' /> تأكيد توفر المنتج
                  </Button>
                </div>
                <div className='flex flex-wrap items-end gap-2 border-t pt-3'>
                  <div className='min-w-48 flex-1'>
                    <Label className='text-xs'>سبب رفض المحل</Label>
                    <Input value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder='مثال: المنتج نفد من المخزن' />
                  </div>
                  <Button
                    size='sm'
                    variant='destructive'
                    onClick={() => {
                      if (!rejectReason.trim()) return toast.error('اكتب سبب رفض المحل أولًا.')
                      dispatchMutation.mutate({ order_id: orderId, event_type: 'store_rejected', reason: rejectReason.trim() })
                    }}
                  >
                    <XCircle className='size-4' /> تسجيل رفض المحل
                  </Button>
                </div>
                <p className='text-xs text-muted-foreground'>
                  ملاحظة: يتم الإرسال عبر تطبيق الرسائل النصية أو الاتصال اليدوي دون افتراض بوابة SMS تلقائية.
                </p>
              </section>
            )}

            {/* إسناد المندوب وتحديث حالة الطلب */}
            <section className='grid gap-3 rounded-xl border p-4 sm:grid-cols-2'>
              {!isCourier && (
                <div className='space-y-2'>
                  <Label>إسناد إلى مندوب</Label>
                  <div className='flex gap-2'>
                    <Select value={courierId} onValueChange={setCourierId}>
                      <SelectTrigger className='w-full'><SelectValue placeholder={order.delivery_agent_name || 'اختر المندوب'} /></SelectTrigger>
                      <SelectContent>
                        {agents.map((a) => (
                          <SelectItem key={a.id} value={a.id}>{a.name} ({a.phone || a.id})</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      size='sm'
                      onClick={() => {
                        if (!courierId) return
                        const found = agents.find((a) => a.id === courierId)
                        assignMutation.mutate({ agentId: courierId, name: found?.name })
                      }}
                    >
                      <Truck className='size-4' /> إسناد
                    </Button>
                  </div>
                </div>
              )}
              <div className='space-y-2'>
                <Label>تحديث حالة دورة الطلب</Label>
                <div className='flex gap-2'>
                  <Select value={nextStatus} onValueChange={setNextStatus}>
                    <SelectTrigger className='w-full'><SelectValue placeholder='اختر الحالة التالية' /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(WORKFLOW_STATUS_META).map(([k, m]) => (
                        <SelectItem key={k} value={k}>{m.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    size='sm'
                    variant='outline'
                    onClick={() => nextStatus && statusMutation.mutate({ status: nextStatus })}
                  >
                    تحديث
                  </Button>
                </div>
              </div>
            </section>

            {/* تسجيل التحصيل النقدي */}
            <form onSubmit={submitCollection} className='space-y-3 rounded-xl border p-4'>
              <h3 className='flex items-center gap-2 font-semibold'>
                <Wallet className='size-4 text-primary' />
                تسجيل التحصيل النقدي (المطلوب: {formatMoneyMinor(order.customer_payable_minor, order.currency)})
              </h3>
              <div className='grid gap-3 sm:grid-cols-3'>
                <div className='grid gap-1.5'>
                  <Label>المبلغ المحصل فعليًا</Label>
                  <Input
                    type='number'
                    min='0'
                    step='any'
                    value={collectedInput}
                    onChange={(e) => setCollectedInput(e.target.value)}
                    placeholder={String(order.customer_payable_minor)}
                  />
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
                  <Select value={colStatus} onValueChange={setColStatus}>
                    <SelectTrigger className='w-full'><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(COLLECTION_STATUS_META).map(([k, m]) => (
                        <SelectItem key={k} value={k}>{m.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className='grid gap-3 sm:grid-cols-2'>
                <Input value={courierNotes} onChange={(e) => setCourierNotes(e.target.value)} placeholder='ملاحظات المندوب عند التسليم' />
                <Input value={proofUrl} onChange={(e) => setProofUrl(e.target.value)} placeholder='رابط إثبات التسليم/الصورة (اختياري)' />
              </div>
              <Button type='submit' size='sm' disabled={collectionMutation.isPending}>
                تسجيل عملية التحصيل النقدي
              </Button>
              {collections.length > 0 && (
                <div className='border-t pt-2 text-xs text-muted-foreground'>
                  آخر سجل تحصيل: {formatMoneyMinor(collections[0].collected_amount_minor, collections[0].currency)} — {COLLECTION_STATUS_META[collections[0].collection_status]?.label}
                  {collections[0].discrepancy_minor !== 0 && ` (فرق: ${formatMoneyMinor(collections[0].discrepancy_minor, collections[0].currency)})`}
                </div>
              )}
            </form>

            {/* الإلغاء قبل التسليم أو المرتجع بعد التسليم */}
            {!isCourier && !order.revenue_recognized && order.workflow_status !== 'cancelled' && (
              <div className='flex items-center justify-between gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3'>
                <span className='text-xs text-destructive'>إلغاء قبل التسليم (لا يُحتسب أي ربح وتحرر الكميات المحجوزة)</span>
                <Button
                  size='sm'
                  variant='destructive'
                  onClick={() => cancelMutation.mutate('تم إلغاء الطلب قبل التسليم')}
                >
                  إلغاء الطلب
                </Button>
              </div>
            )}
            {isAdmin && Number(order.revenue_recognized) === 1 && (
              <form onSubmit={submitRefund} className='space-y-3 rounded-xl border border-rose-500/30 bg-rose-500/5 p-4'>
                <h3 className='flex items-center gap-2 font-semibold text-rose-700 dark:text-rose-300'>
                  <RotateCcw className='size-4' /> تسجيل معاملة مرتجع بعد التسليم (حركة عكسية موثقة)
                </h3>
                <div className='grid gap-3 sm:grid-cols-3'>
                  <Input required type='number' min='1' value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} placeholder='المبلغ المسترد' />
                  <Select value={refundBearer} onValueChange={setRefundBearer}>
                    <SelectTrigger className='w-full'><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value='store'>يتحمله المحل</SelectItem>
                      <SelectItem value='nalsh'>تتحمله نالش</SelectItem>
                      <SelectItem value='shared'>مشترك</SelectItem>
                      <SelectItem value='courier'>المندوب</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input required value={refundReason} onChange={(e) => setRefundReason(e.target.value)} placeholder='سبب الإرجاع' />
                </div>
                <Button type='submit' size='sm' variant='destructive' disabled={refundMutation.isPending}>
                  اعتماد المرتجع وعكس المستحقات ({role})
                </Button>
              </form>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant='outline' onClick={onClose}>إغلاق</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function CreateManualOrderDialog({
  stores,
  products,
  isStaff,
  onClose,
  onCreated,
}: {
  stores: Array<{ store_id: string; store_name?: string | null }>
  products: Array<{ product_id: string; store_id: string; product_name: string; customer_price_minor: number; store_payout_minor: number; currency: string }>
  isStaff: boolean
  onClose: () => void
  onCreated: (order: FinancialOrder) => void
}) {
  const [storeId, setStoreId] = useState(stores[0]?.store_id || '')
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [address, setAddress] = useState('')
  const [notes, setNotes] = useState('')
  const [productId, setProductId] = useState('')
  const [qty, setQty] = useState('1')
  const [customerPrice, setCustomerPrice] = useState('12000')
  const [storePayout, setStorePayout] = useState('10000')
  const [deliveryFee, setDeliveryFee] = useState('500')
  const [beneficiary, setBeneficiary] = useState('courier')
  const [discount, setDiscount] = useState('0')
  const [discountBearer, setDiscountBearer] = useState('store')

  const createMutation = useMutation({
    mutationFn: createManualFinancialOrderApi,
    onSuccess: (res) => {
      toast.success(res.message || 'تم إنشاء الطلب وحفظ الأسعار التاريخية.')
      onCreated(res.data)
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'تعذر إنشاء الطلب.'),
  })

  const handleSelectProduct = (pid: string) => {
    setProductId(pid)
    const found = products.find((p) => p.product_id === pid)
    if (found) {
      setStoreId(found.store_id)
      setCustomerPrice(String(found.customer_price_minor))
      setStorePayout(String(found.store_payout_minor))
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const selectedProduct = products.find((p) => p.product_id === productId)
    createMutation.mutate({
      ...(storeId ? { store_id: storeId } : {}),
      customer_name: customerName,
      customer_phone: customerPhone,
      delivery_address: address,
      notes,
      delivery_fee_minor: parseMoneyInputToMinor(deliveryFee || '0', 'YER'),
      delivery_fee_beneficiary: beneficiary,
      order_discount_minor: parseMoneyInputToMinor(discount || '0', 'YER'),
      order_discount_bearer: discountBearer,
      idempotency_key: `ui-ord-${Date.now()}`,
      items: [
        {
          product_id: productId || undefined,
          product_name: selectedProduct?.product_name || 'منتج',
          quantity: Math.max(1, Number.parseInt(qty, 10) || 1),
          unit_customer_price_minor: parseMoneyInputToMinor(customerPrice || '0', 'YER'),
          unit_store_payout_minor: parseMoneyInputToMinor(storePayout || '0', 'YER'),
        },
      ],
    })
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='max-h-[90svh] overflow-y-auto font-ibm-plex-sans-arabic sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>إنشاء طلب جديد (حفظ الأسعار كنسخة ثابتة)</DialogTitle>
          <DialogDescription>
            تُحفظ أسعار البيع ومستحق المحل ونالش وقت إنشاء الطلب ولا تتأثر بأي تعديل لاحق للسعر.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className='grid gap-3'>
          {isStaff && (
            <div className='grid gap-1.5'>
              <Label>المحل</Label>
              <Select value={storeId} onValueChange={setStoreId}>
                <SelectTrigger className='w-full'><SelectValue placeholder='اختر المحل' /></SelectTrigger>
                <SelectContent>
                  {stores.map((s) => (
                    <SelectItem key={s.store_id} value={s.store_id}>{s.store_name || s.store_id}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className='grid gap-1.5'>
            <Label>اختيار منتج مرتبط (اختياري)</Label>
            <Select value={productId} onValueChange={handleSelectProduct}>
              <SelectTrigger className='w-full'><SelectValue placeholder='اختر منتجًا من القائمة' /></SelectTrigger>
              <SelectContent>
                {products
                  .filter((p) => !storeId || p.store_id === storeId)
                  .map((p) => (
                    <SelectItem key={p.product_id} value={p.product_id}>
                      {p.product_name} ({formatMoneyMinor(p.customer_price_minor, p.currency)})
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
          <div className='grid gap-3 sm:grid-cols-2'>
            <div className='grid gap-1.5'>
              <Label>اسم العميل</Label>
              <Input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
            </div>
            <div className='grid gap-1.5'>
              <Label>هاتف العميل</Label>
              <Input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} />
            </div>
          </div>
          <div className='grid gap-1.5'>
            <Label>عنوان التوصيل</Label>
            <Input value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>
          <div className='grid gap-3 sm:grid-cols-3'>
            <div className='grid gap-1.5'>
              <Label>الكمية</Label>
              <Input type='number' min='1' value={qty} onChange={(e) => setQty(e.target.value)} />
            </div>
            <div className='grid gap-1.5'>
              <Label>سعر البيع للعميل</Label>
              <Input type='number' min='0' value={customerPrice} onChange={(e) => setCustomerPrice(e.target.value)} />
            </div>
            <div className='grid gap-1.5'>
              <Label>مستحق المحل/وحدة</Label>
              <Input type='number' min='0' value={storePayout} onChange={(e) => setStorePayout(e.target.value)} />
            </div>
          </div>
          <div className='grid gap-3 sm:grid-cols-2'>
            <div className='grid gap-1.5'>
              <Label>رسوم التوصيل</Label>
              <Input type='number' min='0' value={deliveryFee} onChange={(e) => setDeliveryFee(e.target.value)} />
            </div>
            <div className='grid gap-1.5'>
              <Label>الجهة المستحقة للتوصيل</Label>
              <Select value={beneficiary} onValueChange={setBeneficiary}>
                <SelectTrigger className='w-full'><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(BENEFICIARY_LABELS).map(([k, label]) => (
                    <SelectItem key={k} value={k}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className='grid gap-3 sm:grid-cols-2'>
            <div className='grid gap-1.5'>
              <Label>قيمة الخصم</Label>
              <Input type='number' min='0' value={discount} onChange={(e) => setDiscount(e.target.value)} />
            </div>
            <div className='grid gap-1.5'>
              <Label>الجهة المتحملة للخصم</Label>
              <Select value={discountBearer} onValueChange={setDiscountBearer}>
                <SelectTrigger className='w-full'><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(DISCOUNT_BEARER_LABELS).map(([k, label]) => (
                    <SelectItem key={k} value={k}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder='ملاحظات إضافية للطلب' />
          <DialogFooter>
            <Button type='button' variant='outline' onClick={onClose}>إلغاء</Button>
            <Button type='submit' disabled={createMutation.isPending}>حفظ الطلب</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

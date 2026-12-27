import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  MapPin,
  MessageSquare,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Store,
  Truck,
  UserRound,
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
import { CollectionQueryError } from './CollectionQueryError'
import { LocationPicker, type LocationValue } from './LocationPicker'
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
  makeIdempotencyKey,
  parseMoneyInputToMinor,
  recordCashCollectionApi,
  recordOrderRefundApi,
  syncExistingOrdersApi,
  updateOrderWorkflowApi,
  type FinancialOrder,
} from './collections-data'

const EASY_STEPS = [
  { key: 1, label: '1. إرسال للمحل' },
  { key: 2, label: '2. موافقة المحل' },
  { key: 3, label: '3. مندوب وتوصيل' },
  { key: 4, label: '4. تحصيل وتأكيد' },
]

function orderStageNumber(status: string): number {
  if (['new_order', 'awaiting_store_dispatch'].includes(status)) return 1
  if (['dispatched_to_store', 'awaiting_store_confirmation'].includes(status)) return 2
  if (['accepted_by_store', 'preparing', 'assigned_to_courier', 'out_for_delivery'].includes(status)) return 3
  if (['delivered_and_collected', 'awaiting_collection_confirmation', 'financially_completed', 'settled_with_nalsh', 'under_financial_review'].includes(status)) return 4
  return 0
}

function StatusPill({ status, map }: { status: string; map: Record<string, { label: string; className: string }> }) {
  const meta = map[status] || { label: status, className: 'bg-muted text-muted-foreground' }
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.className}`}>
      {meta.label}
    </span>
  )
}

function OrderStepsBar({ status }: { status: string }) {
  const stage = orderStageNumber(status)
  if (stage === 0) return null
  return (
    <div className='grid grid-cols-4 gap-1.5'>
      {EASY_STEPS.map((step) => {
        const done =
          status === 'financially_completed' ||
          status === 'settled_with_nalsh' ||
          step.key < stage
        const current =
          status !== 'financially_completed' &&
          status !== 'settled_with_nalsh' &&
          step.key === stage
        return (
          <div
            key={step.key}
            className={`rounded-md px-2 py-1 text-center text-[11px] font-medium ${
              done
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : current
                  ? 'bg-primary/15 text-primary ring-1 ring-primary/30'
                  : 'bg-muted/60 text-muted-foreground'
            }`}
          >
            {step.label}
          </div>
        )
      })}
    </div>
  )
}

export function CollectionsOrdersTab({
  scope,
  role,
  initialOrderId,
  initialStoreId,
}: {
  scope: string
  role: string
  initialOrderId?: string
  initialStoreId?: string
}) {
  const queryClient = useQueryClient()
  const isAdmin = role === 'admin'
  const isStaff = role === 'admin' || role === 'accountant'
  const isCourier = role === 'delivery'

  const [storeFilter, setStoreFilter] = useState(initialStoreId || '')
  const [quickFilter, setQuickFilter] = useState<'all' | 'active' | 'uncollected' | 'done'>('active')
  const [search, setSearch] = useState('')
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(initialOrderId || null)
  const [createOpen, setCreateOpen] = useState(false)

  const ordersQuery = useQuery({
    queryKey: collectionsQueryKey(scope, 'orders', { storeFilter, search }),
    queryFn: () =>
      fetchFinancialOrders({
        ...(storeFilter ? { store_id: storeFilter } : {}),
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
  const quickDispatchMutation = useMutation({
    mutationFn: logOrderDispatchApi,
    onSuccess: (res) => {
      toast.success(res.message || 'تم تحديث الطلب.')
      void queryClient.invalidateQueries({ queryKey: ['nalsh-collections'] })
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'تعذر التنفيذ.'),
  })
  const quickStatusMutation = useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: string }) =>
      updateOrderWorkflowApi(orderId, status),
    onSuccess: (res) => {
      toast.success(res.message || 'تم تحديث حالة الطلب.')
      void queryClient.invalidateQueries({ queryKey: ['nalsh-collections'] })
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'تعذر تحديث الحالة.'),
  })

  const allOrders = ordersQuery.data ?? []
  const orders = allOrders.filter((o) => {
    if (quickFilter === 'active') {
      return !['financially_completed', 'settled_with_nalsh', 'cancelled', 'rejected_by_store', 'returned'].includes(o.workflow_status)
    }
    if (quickFilter === 'uncollected') {
      return !o.revenue_recognized && !['cancelled', 'rejected_by_store'].includes(o.workflow_status)
    }
    if (quickFilter === 'done') {
      return ['financially_completed', 'settled_with_nalsh', 'returned', 'cancelled'].includes(o.workflow_status)
    }
    return true
  })

  const handleQuickSms = (order: FinancialOrder) => {
    const cleanPhone = (order.store_phone || '').replace(/[^\d+]/g, '')
    const text = order.dispatch_message || `طلب ${order.order_id} للعميل ${order.customer_name || ''}`
    window.open(`sms:${cleanPhone}?body=${encodeURIComponent(text)}`, '_self')
    quickDispatchMutation.mutate({ order_id: order.order_id, event_type: 'sms_opened', channel: 'sms' })
  }

  return (
    <div className='space-y-4'>
      <Card>
        <CardHeader className='flex flex-row flex-wrap items-center justify-between gap-3'>
          <div>
            <CardTitle>الطلبات السهلة ودورة التحصيل</CardTitle>
            <CardDescription>
              {isCourier
                ? 'طلباتك المسندة فقط — سجّل حالة التسليم والمبلغ المحصل بخطوة واحدة.'
                : 'أنشئ الطلب بسهولة مع تحديد موقع العميل، ثم نفّذ كل خطوة بزر واحد: إرسال ← تأكيد ← مندوب ← تحصيل.'}
            </CardDescription>
          </div>
          {!isCourier && (
            <div className='flex flex-wrap gap-2'>
              <Button variant='outline' size='sm' onClick={() => syncMutation.mutate()} disabled={syncMutation.isPending}>
                <RefreshCw className={`size-4 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
                مزامنة الطلبات
              </Button>
              <Button size='sm' onClick={() => setCreateOpen(true)}>
                <Plus className='size-4' /> طلب جديد سهل
              </Button>
            </div>
          )}
        </CardHeader>
        <CardContent className='grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center'>
          <div className='flex flex-wrap gap-2'>
            <Input
              className='min-w-48 flex-1'
              placeholder='بحث برقم الطلب أو العميل أو المحل...'
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {isStaff && (
              <Select value={storeFilter || '__all__'} onValueChange={(v) => setStoreFilter(v === '__all__' ? '' : v)}>
                <SelectTrigger className='w-44'><SelectValue placeholder='كل المحلات' /></SelectTrigger>
                <SelectContent>
                  <SelectItem value='__all__'>كل المحلات</SelectItem>
                  {(storesQuery.data || []).map((s) => (
                    <SelectItem key={s.store_id} value={s.store_id}>{s.store_name || s.store_id}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          <div className='flex flex-wrap gap-1.5'>
            {([
              ['active', 'النشطة'],
              ['uncollected', 'غير المحصلة'],
              ['done', 'المكتملة/الملغاة'],
              ['all', `الكل (${allOrders.length})`],
            ] as const).map(([key, label]) => (
              <Button
                key={key}
                size='sm'
                variant={quickFilter === key ? 'default' : 'outline'}
                onClick={() => setQuickFilter(key)}
              >
                {label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {ordersQuery.isError ? (
        <CollectionQueryError error={ordersQuery.error} onRetry={() => void ordersQuery.refetch()} />
      ) : orders.length === 0 ? (
        <Card>
          <CardContent className='p-8 text-center text-sm text-muted-foreground'>
            {ordersQuery.isPending
              ? 'جاري تحميل الطلبات...'
              : 'لا توجد طلبات ضمن هذا الفلتر حاليًا.'}
          </CardContent>
        </Card>
      ) : (
        <div className='grid gap-3'>
          {orders.map((order) => {
            const isStage1 = ['new_order', 'awaiting_store_dispatch'].includes(order.workflow_status)
            const isStage2 = ['dispatched_to_store', 'awaiting_store_confirmation'].includes(order.workflow_status)
            const isAssigned = order.workflow_status === 'assigned_to_courier'

            return (
              <Card key={order.order_id} className='gap-3 py-4 transition-colors hover:border-primary/40'>
                <CardContent className='space-y-3 px-4'>
                  <div className='flex flex-wrap items-start justify-between gap-3'>
                    <div className='space-y-1'>
                      <div className='flex flex-wrap items-center gap-2'>
                        <bdi dir='ltr' className='font-bold'>{order.order_id}</bdi>
                        <StatusPill status={order.workflow_status} map={WORKFLOW_STATUS_META} />
                        <StatusPill status={order.collection_status} map={COLLECTION_STATUS_META} />
                      </div>
                      <div className='flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground'>
                        <span className='inline-flex items-center gap-1'>
                          <Store className='size-3.5' /> {order.store_name || order.store_id}
                        </span>
                        <span className='inline-flex items-center gap-1'>
                          <UserRound className='size-3.5' /> {order.customer_name || 'عميل'}
                        </span>
                        {order.delivery_address && (
                          <span className='inline-flex max-w-64 items-center gap-1 truncate'>
                            <MapPin className='size-3.5 shrink-0' /> {order.delivery_address}
                          </span>
                        )}
                        {order.delivery_agent_name && (
                          <span className='inline-flex items-center gap-1'>
                            <Truck className='size-3.5' /> {order.delivery_agent_name}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className='text-end'>
                      <p className='text-base font-bold tabular-nums'>
                        {formatMoneyMinor(order.customer_payable_minor, order.currency)}
                      </p>
                      {!isCourier && (
                        <p className='text-[11px] text-muted-foreground tabular-nums'>
                          للمحل: {formatMoneyMinor(order.store_entitlement_minor, order.currency)} | لنالش:{' '}
                          <span className='font-semibold text-emerald-700 dark:text-emerald-300'>
                            {formatMoneyMinor(order.nalsh_entitlement_minor, order.currency)}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>

                  <OrderStepsBar status={order.workflow_status} />

                  <div className='flex flex-wrap items-center justify-between gap-2 pt-1'>
                    <div className='flex flex-wrap gap-2'>
                      {!isCourier && isStage1 && (
                        <Button size='sm' onClick={() => handleQuickSms(order)}>
                          <MessageSquare className='size-3.5' /> الخطوة التالية: إرسال رسالة للمحل
                        </Button>
                      )}
                      {!isCourier && isStage2 && (
                        <Button
                          size='sm'
                          onClick={() =>
                            quickDispatchMutation.mutate({
                              order_id: order.order_id,
                              event_type: 'availability_confirmed',
                            })
                          }
                        >
                          <CheckCircle2 className='size-3.5' /> تأكيد قبول المحل
                        </Button>
                      )}
                      {isAssigned && (
                        <Button
                          size='sm'
                          onClick={() =>
                            quickStatusMutation.mutate({
                              orderId: order.order_id,
                              status: 'out_for_delivery',
                            })
                          }
                        >
                          <Truck className='size-3.5' /> خرج للتوصيل
                        </Button>
                      )}
                      {order.workflow_status === 'out_for_delivery' && (
                        <Button size='sm' onClick={() => setSelectedOrderId(order.order_id)}>
                          <Wallet className='size-3.5' /> تسجيل التحصيل النقدي
                        </Button>
                      )}
                    </div>

                    <Button size='sm' variant='outline' onClick={() => setSelectedOrderId(order.order_id)}>
                      التفاصيل <ArrowLeft className='size-3.5' />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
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
          initialStoreId={storeFilter}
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
        idempotency_key: makeIdempotencyKey(`col-${orderId}`),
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
        idempotency_key: makeIdempotencyKey(`rfd-${orderId}`),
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
          <CollectionQueryError error={detailQuery.error} onRetry={() => void detailQuery.refetch()} />
        ) : !order ? (
          <div className='p-6 text-center text-sm text-muted-foreground'>جاري تحميل البيانات...</div>
        ) : (
          <div className='space-y-4'>
            <OrderStepsBar status={order.workflow_status} />

            <section className='grid gap-2 rounded-xl border p-4 text-sm sm:grid-cols-2'>
              <div><strong>العميل:</strong> {order.customer_name || 'عميل'}</div>
              <div><strong>هاتف العميل:</strong> <bdi dir='ltr'>{order.customer_phone || 'غير متوفر'}</bdi></div>
              <div className='sm:col-span-2'><strong>العنوان:</strong> {order.delivery_address || 'غير محدد'}</div>
              {order.notes && <div className='sm:col-span-2'><strong>ملاحظات:</strong> {order.notes}</div>}
              <div><strong>المطلوب من العميل:</strong> {formatMoneyMinor(order.customer_payable_minor, order.currency)}</div>
              <div><strong>رسوم التوصيل:</strong> {formatMoneyMinor(order.delivery_fee_minor, order.currency)} ({BENEFICIARY_LABELS[order.delivery_fee_beneficiary] || order.delivery_fee_beneficiary})</div>
              {!isCourier && (
                <>
                  <div><strong>مستحق المحل:</strong> {formatMoneyMinor(order.store_entitlement_minor, order.currency)}</div>
                  <div className='text-emerald-700 dark:text-emerald-300'>
                    <strong>مستحق نالش:</strong> {formatMoneyMinor(order.nalsh_entitlement_minor, order.currency)}
                    {order.revenue_recognized ? ' (محقق ومقيد)' : ' (غير محقق قبل تأكيد التحصيل)'}
                  </div>
                  <div><strong>حالة التسوية:</strong> {SETTLEMENT_STATUS_LABELS[order.settlement_status || 'unsettled']}</div>
                  <div><strong>المسوّى:</strong> {formatMoneyMinor(order.settled_minor, order.currency)}</div>
                </>
              )}
            </section>

            {!isCourier && order.dispatch_message && (
              <section className='space-y-3 rounded-xl border p-4'>
                <h3 className='font-semibold'>1. إرسال الطلب للمحل وتأكيده</h3>
                <div className='flex flex-wrap gap-2'>
                  <Button size='sm' onClick={handleOpenSms}>
                    <MessageSquare className='size-4' /> رسالة نصية SMS للمحل
                  </Button>
                  <Button size='sm' variant='outline' onClick={handleCallStore}>
                    <Phone className='size-4' /> الاتصال بالمحل
                  </Button>
                  <Button size='sm' variant='outline' onClick={() => void handleCopyDispatch()}>
                    <Copy className='size-4' /> نسخ التفاصيل
                  </Button>
                  <Button
                    size='sm'
                    variant='secondary'
                    onClick={() => dispatchMutation.mutate({ order_id: orderId, event_type: 'receipt_confirmed' })}
                  >
                    <CheckCircle2 className='size-4' /> تأكيد الاستلام
                  </Button>
                  <Button
                    size='sm'
                    variant='secondary'
                    onClick={() => dispatchMutation.mutate({ order_id: orderId, event_type: 'availability_confirmed' })}
                  >
                    <CheckCircle2 className='size-4' /> تأكيد توفر المنتج
                  </Button>
                </div>
                <Textarea readOnly rows={5} value={order.dispatch_message} className='text-xs leading-6' />
                <div className='flex flex-wrap items-end gap-2 border-t pt-3'>
                  <div className='min-w-48 flex-1'>
                    <Label className='text-xs'>سبب رفض المحل (عند الرفض فقط)</Label>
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
              </section>
            )}

            {!isCourier && (
              <section className='space-y-2 rounded-xl border p-4'>
                <h3 className='font-semibold'>2. إسناد المندوب</h3>
                <div className='flex flex-wrap gap-2'>
                  <Select value={courierId} onValueChange={setCourierId}>
                    <SelectTrigger className='min-w-56 flex-1'><SelectValue placeholder={order.delivery_agent_name || 'اختر المندوب'} /></SelectTrigger>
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
                    <Truck className='size-4' /> إسناد للمندوب
                  </Button>
                </div>
              </section>
            )}

            <form onSubmit={submitCollection} className='space-y-3 rounded-xl border p-4'>
              <h3 className='flex items-center gap-2 font-semibold'>
                <Wallet className='size-4 text-primary' />
                3. تسجيل التحصيل النقدي (المطلوب: {formatMoneyMinor(order.customer_payable_minor, order.currency)})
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
                تسجيل وتأكيد عملية التحصيل
              </Button>
              {collections.length > 0 && (
                <div className='border-t pt-2 text-xs text-muted-foreground'>
                  آخر تحصيل: {formatMoneyMinor(collections[0].collected_amount_minor, collections[0].currency)} — {COLLECTION_STATUS_META[collections[0].collection_status]?.label}
                  {collections[0].discrepancy_minor !== 0 && ` (فرق: ${formatMoneyMinor(collections[0].discrepancy_minor, collections[0].currency)})`}
                </div>
              )}
            </form>

            <details className='rounded-xl border p-3 text-sm'>
              <summary className='cursor-pointer font-medium text-muted-foreground'>
                تغيير متقدم لحالة الطلب (جميع الـ 16 حالة)
              </summary>
              <div className='mt-3 flex flex-wrap gap-2'>
                <Select value={nextStatus} onValueChange={setNextStatus}>
                  <SelectTrigger className='min-w-56 flex-1'><SelectValue placeholder='اختر الحالة' /></SelectTrigger>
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
                  تحديث الحالة
                </Button>
              </div>
            </details>

            {!isCourier && !order.revenue_recognized && order.workflow_status !== 'cancelled' && (
              <div className='flex items-center justify-between gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3'>
                <span className='text-xs text-destructive'>إلغاء قبل التسليم (بدون ربح وتحرير المخزون)</span>
                <Button size='sm' variant='destructive' onClick={() => cancelMutation.mutate('تم إلغاء الطلب قبل التسليم')}>
                  إلغاء الطلب
                </Button>
              </div>
            )}
            {isAdmin && Number(order.revenue_recognized) === 1 && (
              <form onSubmit={submitRefund} className='space-y-3 rounded-xl border border-rose-500/30 bg-rose-500/5 p-4'>
                <h3 className='flex items-center gap-2 font-semibold text-rose-700 dark:text-rose-300'>
                  <RotateCcw className='size-4' /> تسجيل مرتجع بعد التسليم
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
                  اعتماد المرتجع ({role})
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
  initialStoreId,
  onClose,
  onCreated,
}: {
  stores: Array<{ store_id: string; store_name?: string | null }>
  products: Array<{ product_id: string; store_id: string; product_name: string; customer_price_minor: number; store_payout_minor: number; currency: string }>
  isStaff: boolean
  initialStoreId?: string
  onClose: () => void
  onCreated: (order: FinancialOrder) => void
}) {
  const [storeId, setStoreId] = useState(initialStoreId || stores[0]?.store_id || '')
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [notes, setNotes] = useState('')
  const [location, setLocation] = useState<LocationValue>({
    address: '',
    locationUrl: '',
    lat: null,
    lng: null,
  })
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

  const parsedQty = Math.max(1, Number.parseInt(qty, 10) || 1)
  const previewProductsTotal = (Number(customerPrice) || 0) * parsedQty
  const previewPayout = (Number(storePayout) || 0) * parsedQty
  const previewDiscount = Number(discount) || 0
  const previewDelivery = Number(deliveryFee) || 0
  const previewNalsh =
    previewProductsTotal -
    previewPayout -
    (discountBearer === 'nalsh' ? previewDiscount : 0)
  const previewCustomerDue = Math.max(0, previewProductsTotal - previewDiscount) + previewDelivery

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const selectedProduct = products.find((p) => p.product_id === productId)
    const addressCombined = [
      location.address.trim(),
      location.locationUrl.trim() ? `الخريطة: ${location.locationUrl.trim()}` : '',
    ]
      .filter(Boolean)
      .join(' | ')

    createMutation.mutate({
      ...(storeId ? { store_id: storeId } : {}),
      customer_name: customerName,
      customer_phone: customerPhone,
      delivery_address: addressCombined,
      notes,
      delivery_fee_minor: parseMoneyInputToMinor(deliveryFee || '0', 'YER'),
      delivery_fee_beneficiary: beneficiary,
      order_discount_minor: parseMoneyInputToMinor(discount || '0', 'YER'),
      order_discount_bearer: discountBearer,
      idempotency_key: makeIdempotencyKey('ui-ord'),
      items: [
        {
          product_id: productId || undefined,
          product_name: selectedProduct?.product_name || 'منتج',
          quantity: parsedQty,
          unit_customer_price_minor: parseMoneyInputToMinor(customerPrice || '0', 'YER'),
          unit_store_payout_minor: parseMoneyInputToMinor(storePayout || '0', 'YER'),
        },
      ],
    })
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='max-h-[92svh] overflow-y-auto font-ibm-plex-sans-arabic sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>طلب جديد سهل</DialogTitle>
          <DialogDescription>
            اختر المحل والمنتج، حدّد موقع العميل على الخريطة، وشاهد ملخص الحقوق فورًا قبل الحفظ.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className='grid gap-3'>
          <div className='space-y-3 rounded-xl border p-3'>
            <p className='text-xs font-bold text-primary'>1. المحل والمنتج</p>
            {isStaff && (
              <Select value={storeId} onValueChange={setStoreId}>
                <SelectTrigger className='w-full'><SelectValue placeholder='اختر المحل' /></SelectTrigger>
                <SelectContent>
                  {stores.map((s) => (
                    <SelectItem key={s.store_id} value={s.store_id}>{s.store_name || s.store_id}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Select value={productId} onValueChange={handleSelectProduct}>
              <SelectTrigger className='w-full'><SelectValue placeholder='اختر منتجًا من المحل (اختياري)' /></SelectTrigger>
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
            <div className='grid gap-2 sm:grid-cols-3'>
              <div className='grid gap-1'>
                <Label className='text-xs'>الكمية</Label>
                <Input type='number' min='1' value={qty} onChange={(e) => setQty(e.target.value)} />
              </div>
              <div className='grid gap-1'>
                <Label className='text-xs'>سعر البيع</Label>
                <Input type='number' min='0' value={customerPrice} onChange={(e) => setCustomerPrice(e.target.value)} />
              </div>
              <div className='grid gap-1'>
                <Label className='text-xs'>مستحق المحل</Label>
                <Input type='number' min='0' value={storePayout} onChange={(e) => setStorePayout(e.target.value)} />
              </div>
            </div>
          </div>

          <div className='space-y-3 rounded-xl border p-3'>
            <p className='text-xs font-bold text-primary'>2. العميل وموقع التوصيل</p>
            <div className='grid gap-2 sm:grid-cols-2'>
              <Input required placeholder='اسم العميل *' value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
              <Input dir='ltr' placeholder='رقم هاتف العميل' value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} />
            </div>
            <LocationPicker value={location} onChange={setLocation} label='موقع العميل على الخريطة' />
          </div>

          <div className='space-y-2 rounded-xl border p-3'>
            <p className='text-xs font-bold text-primary'>3. التوصيل والخصم والملخص الفوري</p>
            <div className='grid gap-2 sm:grid-cols-2'>
              <div className='grid gap-1'>
                <Label className='text-xs'>رسوم التوصيل</Label>
                <Input type='number' min='0' value={deliveryFee} onChange={(e) => setDeliveryFee(e.target.value)} />
              </div>
              <div className='grid gap-1'>
                <Label className='text-xs'>الجهة المستحقة للتوصيل</Label>
                <Select value={beneficiary} onValueChange={setBeneficiary}>
                  <SelectTrigger className='w-full'><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(BENEFICIARY_LABELS).map(([k, label]) => (
                      <SelectItem key={k} value={k}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className='grid gap-1'>
                <Label className='text-xs'>الخصم (اختياري)</Label>
                <Input type='number' min='0' value={discount} onChange={(e) => setDiscount(e.target.value)} />
              </div>
              <div className='grid gap-1'>
                <Label className='text-xs'>يتحمل الخصم</Label>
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
            <div className='grid grid-cols-2 gap-2 rounded-lg bg-muted/40 p-3 text-xs sm:grid-cols-4'>
              <div><span className='block text-muted-foreground'>يدفع العميل</span><strong className='tabular-nums'>{previewCustomerDue.toLocaleString('ar-YE')}</strong></div>
              <div><span className='block text-muted-foreground'>للمحل</span><strong className='tabular-nums'>{previewPayout.toLocaleString('ar-YE')}</strong></div>
              <div><span className='block text-muted-foreground'>التوصيل</span><strong className='tabular-nums'>{previewDelivery.toLocaleString('ar-YE')}</strong></div>
              <div><span className='block text-muted-foreground'>حصة نالش</span><strong className='text-emerald-700 tabular-nums dark:text-emerald-300'>{previewNalsh.toLocaleString('ar-YE')}</strong></div>
            </div>
            <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder='ملاحظات إضافية للطلب' />
          </div>

          <DialogFooter>
            <Button type='button' variant='outline' onClick={onClose}>إلغاء</Button>
            <Button type='submit' disabled={createMutation.isPending}>حفظ الطلب</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

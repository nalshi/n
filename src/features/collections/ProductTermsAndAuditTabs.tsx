import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { History, RotateCcw, Scale } from 'lucide-react'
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
import { Switch } from '@/components/ui/switch'
import { CollectionQueryError } from './CollectionQueryError'
import {
  BENEFICIARY_LABELS,
  DISCOUNT_BEARER_LABELS,
  collectionsQueryKey,
  fetchCollectionAuditLogs,
  fetchFinancialRefunds,
  fetchProductsFinancialTerms,
  formatDateTime,
  formatMoneyMinor,
  parseMoneyInputToMinor,
  saveProductFinancialTermsApi,
  type ProductFinancialTermRow,
} from './collections-data'

export function ProductTermsTab({ scope, role }: { scope: string; role: string }) {
  const queryClient = useQueryClient()
  const canEdit = role === 'admin' || role === 'merchant'
  const termsQuery = useQuery({
    queryKey: collectionsQueryKey(scope, 'products-terms'),
    queryFn: () => fetchProductsFinancialTerms(),
  })

  const [editing, setEditing] = useState<ProductFinancialTermRow | null>(null)
  const [customerPrice, setCustomerPrice] = useState('')
  const [storePayout, setStorePayout] = useState('')
  const [deliveryFee, setDeliveryFee] = useState('0')
  const [beneficiary, setBeneficiary] = useState('courier')
  const [deliveryIsProfit, setDeliveryIsProfit] = useState(false)
  const [discount, setDiscount] = useState('0')
  const [discountBearer, setDiscountBearer] = useState('store')
  const [shareBps, setShareBps] = useState('5000')

  const saveMutation = useMutation({
    mutationFn: saveProductFinancialTermsApi,
    onSuccess: (res) => {
      toast.success(res.message || 'تم حفظ الشروط المالية للمنتج.')
      setEditing(null)
      void queryClient.invalidateQueries({ queryKey: ['nalsh-collections'] })
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'تعذر الحفظ.'),
  })

  const openEditor = (row: ProductFinancialTermRow) => {
    setEditing(row)
    setCustomerPrice(String(row.customer_price_minor))
    setStorePayout(String(row.store_payout_minor))
    setDeliveryFee(String(row.delivery_fee_minor))
    setBeneficiary(row.delivery_fee_beneficiary)
    setDeliveryIsProfit(Boolean(row.delivery_is_nalsh_profit))
    setDiscount(String(row.default_discount_minor))
    setDiscountBearer(row.discount_bearer)
    setShareBps(String(row.nalsh_discount_share_bps || 5000))
  }

  const handleSave = (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return
    saveMutation.mutate({
      store_id: editing.store_id,
      product_id: editing.product_id,
      currency: editing.currency,
      customer_price_minor: parseMoneyInputToMinor(customerPrice, editing.currency),
      store_payout_minor: parseMoneyInputToMinor(storePayout, editing.currency),
      delivery_fee_minor: parseMoneyInputToMinor(deliveryFee || '0', editing.currency),
      delivery_fee_beneficiary: beneficiary,
      delivery_is_nalsh_profit: beneficiary === 'nalsh' ? deliveryIsProfit : false,
      default_discount_minor: parseMoneyInputToMinor(discount || '0', editing.currency),
      discount_bearer: discountBearer,
      nalsh_discount_share_bps: Number(shareBps) || 0,
    })
  }

  const rows = termsQuery.data || []

  return (
    <Card>
      <CardHeader className='flex flex-row flex-wrap items-center justify-between gap-3'>
        <div>
          <CardTitle className='flex items-center gap-2'>
            <Scale className='size-5 text-primary' /> أسعار المنتجات والحقوق المالية
          </CardTitle>
          <CardDescription>
            يمكنك إضافة ونشر المنتجات وتحديد حقوقها المالية مباشرة من صفحة «إضافة منتج»، وتظهر هنا تلقائيًا لمتابعة الأسعار التاريخية.
          </CardDescription>
        </div>
        <Button asChild size='sm'>
          <a href='/products?create=true'>إضافة ونشر منتج في المتجر</a>
        </Button>
      </CardHeader>
      <CardContent>
        {termsQuery.isError ? (
          <CollectionQueryError error={termsQuery.error} onRetry={() => void termsQuery.refetch()} />
        ) : rows.length === 0 ? (
          <p className='p-6 text-center text-sm text-muted-foreground'>لا توجد منتجات مرتبطة بالمحل بعد.</p>
        ) : (
          <div className='overflow-x-auto'>
            <table className='w-full text-sm'>
              <thead className='border-b bg-muted/40 text-xs text-muted-foreground'>
                <tr>
                  <th className='p-2.5 text-start'>المنتج / المحل</th>
                  <th className='p-2.5 text-start'>سعر العميل</th>
                  <th className='p-2.5 text-start'>مستحق المحل</th>
                  <th className='p-2.5 text-start'>الفرق لنالش</th>
                  <th className='p-2.5 text-start'>التوصيل / الجهة</th>
                  <th className='p-2.5 text-start'>تحمّل الخصم</th>
                  <th className='p-2.5 text-start'>الربح المتوقع</th>
                  {canEdit && <th className='p-2.5 text-end'>إجراء</th>}
                </tr>
              </thead>
              <tbody className='divide-y'>
                {rows.map((row) => (
                  <tr key={`${row.store_id}-${row.product_id}`}>
                    <td className='p-2.5'>
                      <div className='font-medium'>{row.product_name}</div>
                      <div className='text-xs text-muted-foreground'>{row.store_name || row.store_id}</div>
                    </td>
                    <td className='p-2.5 tabular-nums'>{formatMoneyMinor(row.customer_price_minor, row.currency)}</td>
                    <td className='p-2.5 tabular-nums'>{formatMoneyMinor(row.store_payout_minor, row.currency)}</td>
                    <td className='p-2.5 font-semibold tabular-nums'>{formatMoneyMinor(row.nalsh_margin_minor, row.currency)}</td>
                    <td className='p-2.5 text-xs'>
                      <div>{formatMoneyMinor(row.delivery_fee_minor, row.currency)}</div>
                      <div className='text-muted-foreground'>{BENEFICIARY_LABELS[row.delivery_fee_beneficiary]}</div>
                    </td>
                    <td className='p-2.5 text-xs'>{DISCOUNT_BEARER_LABELS[row.discount_bearer]}</td>
                    <td className='p-2.5 font-bold text-emerald-700 tabular-nums dark:text-emerald-300'>
                      {formatMoneyMinor(row.expected_profit_minor, row.currency)}
                    </td>
                    {canEdit && (
                      <td className='p-2.5 text-end'>
                        <Button size='sm' variant='outline' onClick={() => openEditor(row)}>تعديل الشروط</Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>

      {editing && (
        <Dialog open onOpenChange={(open) => !open && setEditing(null)}>
          <DialogContent className='font-ibm-plex-sans-arabic sm:max-w-lg'>
            <DialogHeader>
              <DialogTitle>الشروط المالية — {editing.product_name}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSave} className='grid gap-3'>
              <div className='grid gap-3 sm:grid-cols-2'>
                <div className='grid gap-1.5'>
                  <Label>سعر المنتج للعميل</Label>
                  <Input type='number' min='0' value={customerPrice} onChange={(e) => setCustomerPrice(e.target.value)} />
                </div>
                <div className='grid gap-1.5'>
                  <Label>المبلغ المتفق عليه للمحل</Label>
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
              {beneficiary === 'nalsh' && (
                <div className='flex items-center justify-between text-sm'>
                  <span>احتساب رسوم التوصيل كربح لنالش (باتفاق)</span>
                  <Switch checked={deliveryIsProfit} onCheckedChange={setDeliveryIsProfit} />
                </div>
              )}
              <div className='grid gap-3 sm:grid-cols-2'>
                <div className='grid gap-1.5'>
                  <Label>الخصم الافتراضي</Label>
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
              {discountBearer === 'shared' && (
                <div className='grid gap-1.5'>
                  <Label>نسبة تحمل نالش (basis points — 5000 = 50%)</Label>
                  <Input type='number' min='0' max='10000' value={shareBps} onChange={(e) => setShareBps(e.target.value)} />
                </div>
              )}
              <div className='rounded-lg bg-muted/40 p-3 text-sm'>
                صافي الفرق المتوقع لنالش: <strong>{Number(customerPrice || 0) - Number(storePayout || 0)} {editing.currency}</strong>
              </div>
              <DialogFooter>
                <Button type='button' variant='outline' onClick={() => setEditing(null)}>إلغاء</Button>
                <Button type='submit' disabled={saveMutation.isPending}>حفظ</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </Card>
  )
}

export function AuditAndRefundsTab({ scope }: { scope: string }) {
  const refundsQuery = useQuery({
    queryKey: collectionsQueryKey(scope, 'refunds'),
    queryFn: () => fetchFinancialRefunds(),
  })
  const auditsQuery = useQuery({
    queryKey: collectionsQueryKey(scope, 'audit-logs'),
    queryFn: () => fetchCollectionAuditLogs(),
  })

  return (
    <div className='space-y-5'>
      <Card>
        <CardHeader>
          <CardTitle className='flex items-center gap-2'>
            <RotateCcw className='size-5 text-rose-600' /> معاملات المرتجعات بعد التسليم
          </CardTitle>
          <CardDescription>تُسجل كل عملية مرتجع كحركة مالية عكسية مستقلة مع الاحتفاظ بالطلب الأصلي.</CardDescription>
        </CardHeader>
        <CardContent>
          {refundsQuery.isError ? (
            <CollectionQueryError error={refundsQuery.error} onRetry={() => void refundsQuery.refetch()} />
          ) : (refundsQuery.data || []).length === 0 ? (
            <p className='p-4 text-center text-sm text-muted-foreground'>لا توجد مرتجعات مسجلة.</p>
          ) : (
            <div className='overflow-x-auto'>
              <table className='w-full text-sm'>
                <thead className='border-b bg-muted/40 text-xs text-muted-foreground'>
                  <tr>
                    <th className='p-2 text-start'>رقم المرتجع</th>
                    <th className='p-2 text-start'>الطلب / المحل</th>
                    <th className='p-2 text-start'>المبلغ المسترد</th>
                    <th className='p-2 text-start'>تعديل نالش</th>
                    <th className='p-2 text-start'>الطرف المتحمل</th>
                    <th className='p-2 text-start'>السبب</th>
                    <th className='p-2 text-start'>التاريخ</th>
                  </tr>
                </thead>
                <tbody className='divide-y'>
                  {(refundsQuery.data || []).map((r) => (
                    <tr key={r.id}>
                      <td className='p-2 font-medium' dir='ltr'>{r.refund_number}</td>
                      <td className='p-2 text-xs'><div dir='ltr'>{r.order_id}</div><div className='text-muted-foreground'>{r.store_name || r.store_id}</div></td>
                      <td className='p-2 tabular-nums'>{formatMoneyMinor(r.refund_amount_minor, r.currency)}</td>
                      <td className='p-2 font-semibold tabular-nums'>{formatMoneyMinor(r.nalsh_adjustment_minor, r.currency)}</td>
                      <td className='p-2 text-xs'>{r.cost_bearer}</td>
                      <td className='p-2 text-xs'>{r.reason}</td>
                      <td className='p-2 text-xs'>{formatDateTime(r.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className='flex items-center gap-2'>
            <History className='size-5 text-primary' /> سجل التدقيق المالي (غير قابل للتعديل أو الحذف)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {auditsQuery.isError ? (
            <CollectionQueryError error={auditsQuery.error} onRetry={() => void auditsQuery.refetch()} />
          ) : (auditsQuery.data || []).length === 0 ? (
            <p className='p-4 text-center text-sm text-muted-foreground'>لا توجد أحداث تدقيق بعد.</p>
          ) : (
            <div className='overflow-x-auto'>
              <table className='w-full text-sm'>
                <thead className='border-b bg-muted/40 text-xs text-muted-foreground'>
                  <tr>
                    <th className='p-2 text-start'>الكيان</th>
                    <th className='p-2 text-start'>الإجراء</th>
                    <th className='p-2 text-start'>الطلب / المحل</th>
                    <th className='p-2 text-start'>المستخدم / الدور</th>
                    <th className='p-2 text-start'>السبب</th>
                    <th className='p-2 text-start'>الوقت</th>
                  </tr>
                </thead>
                <tbody className='divide-y'>
                  {(auditsQuery.data || []).map((a) => (
                    <tr key={a.id}>
                      <td className='p-2 text-xs'>{a.entity_type}</td>
                      <td className='p-2 font-medium text-xs'>{a.action}</td>
                      <td className='p-2 text-xs' dir='ltr'>{a.order_id || a.store_id || '-'}</td>
                      <td className='p-2 text-xs'>{a.actor_user_id} ({a.actor_role})</td>
                      <td className='p-2 text-xs'>{a.reason || '—'}</td>
                      <td className='p-2 text-xs'>{formatDateTime(a.created_at)}</td>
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

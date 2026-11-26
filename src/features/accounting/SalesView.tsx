import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  CheckCircle2,
  LoaderCircle,
  Plus,
  RotateCcw,
  Search,
  ShoppingBag,
} from 'lucide-react'
import { toast } from 'sonner'
import { useMerchantIdentity } from '@/hooks/useMerchantRealtime'
import { Badge } from '@/components/ui/badge'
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
import { AccountingQueryError } from './AccountingQueryError'
import {
  accountingQueryKeys,
  amountToMinorUnits,
  fetchAccountingSettings,
  fetchContacts,
  fetchSalesInvoices,
  formatMinorUnits,
  postSalesOrder,
  reverseSalesOrder,
  type SalesInvoiceItem,
} from './accounting-data'

export function SalesView() {
  const merchantId = useMerchantIdentity()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [selectedInvoice, setSelectedInvoice] =
    useState<SalesInvoiceItem | null>(null)
  const [isReverseOpen, setIsReverseOpen] = useState(false)
  const [reverseReason, setReverseReason] = useState('')

  // Form State
  const [orderNumber, setOrderNumber] = useState(
    () => `ORD-${Date.now().toString().slice(-6)}`
  )
  const [customerName, setCustomerName] = useState('')
  const [customerId, setCustomerId] = useState('none')
  const [orderDate, setOrderDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  )
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'credit' | 'bank'>(
    'cash'
  )
  const [totalAmount, setTotalAmount] = useState('')
  const [taxAmount, setTaxAmount] = useState('0')
  const [cogsAmount, setCogsAmount] = useState('')

  const settingsQuery = useQuery({
    queryKey: [...accountingQueryKeys(merchantId || ''), 'settings'],
    queryFn: fetchAccountingSettings,
    enabled: Boolean(merchantId),
  })

  const salesQuery = useQuery({
    queryKey: [...accountingQueryKeys(merchantId || ''), 'sales-invoices'],
    queryFn: () => fetchSalesInvoices(),
    enabled: Boolean(merchantId),
  })

  const contactsQuery = useQuery({
    queryKey: [
      ...accountingQueryKeys(merchantId || ''),
      'contacts',
      'customer',
    ],
    queryFn: () => fetchContacts('customer'),
    enabled: Boolean(merchantId),
  })

  const invoices = salesQuery.data?.invoices || []
  const unpostedOrders = salesQuery.data?.unposted_orders || []
  const customers = contactsQuery.data || []
  const currency = settingsQuery.data?.functional_currency
  const formatAmount = (amount: number) =>
    currency ? formatMinorUnits(amount, currency) : '—'

  const postMutation = useMutation({
    mutationFn: postSalesOrder,
    onSuccess: () => {
      toast.success('تم تسجيل وترحيل فاتورة المبيعات بنجاح في المحاسبة')
      queryClient.invalidateQueries({
        queryKey: accountingQueryKeys(merchantId || ''),
      })
      setIsCreateOpen(false)
      setOrderNumber(`ORD-${Date.now().toString().slice(-6)}`)
      setCustomerId('none')
      setCustomerName('')
      setTotalAmount('')
      setTaxAmount('0')
      setCogsAmount('')
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : 'فشل تسجيل فاتورة المبيعات.'
      )
    },
  })

  const reverseMutation = useMutation({
    mutationFn: reverseSalesOrder,
    onSuccess: () => {
      toast.success('تم عكس فاتورة المبيعات وإنشاء القيد العكسي بنجاح')
      queryClient.invalidateQueries({
        queryKey: accountingQueryKeys(merchantId || ''),
      })
      setIsReverseOpen(false)
      setSelectedInvoice(null)
      setReverseReason('')
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : 'فشل عكس فاتورة المبيعات.'
      )
    },
  })

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!currency) {
      toast.error('حدد العملة الوظيفية في إعدادات المحاسبة قبل تسجيل الفاتورة.')
      return
    }
    if (!orderNumber.trim() || !totalAmount.trim()) {
      toast.error('رقم الفاتورة وإجمالي المبلغ حقول مطلوبة.')
      return
    }

    try {
      const totalMinor = amountToMinorUnits(totalAmount, currency)
      const taxMinor =
        taxAmount && Number(taxAmount) !== 0
          ? amountToMinorUnits(taxAmount, currency)
          : 0
      const cogsMinor =
        cogsAmount && Number(cogsAmount) !== 0
          ? amountToMinorUnits(cogsAmount, currency)
          : 0

      postMutation.mutate({
        order_number: orderNumber.trim(),
        customer_name: customerName.trim() || undefined,
        customer_id: customerId && customerId !== 'none' ? customerId : undefined,
        order_date: orderDate,
        payment_method: paymentMethod,
        total_amount_minor_units: totalMinor,
        tax_minor_units: taxMinor,
        cogs_amount_minor_units: cogsMinor,
      })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'المبالغ غير صالحة.')
    }
  }

  const filtered = invoices.filter(
    (inv) =>
      inv.journal_number.toLowerCase().includes(search.toLowerCase()) ||
      inv.order_number.toLowerCase().includes(search.toLowerCase()) ||
      inv.description.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className='space-y-6'>
      <div className='flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center'>
        <div>
          <h2 className='text-lg font-bold'>
            المبيعات والفواتير (Sales & Invoicing)
          </h2>
          <p className='text-sm text-muted-foreground'>
            تسجيل فواتير المبيعات النقدية والآجلة والربط الآلي مع المخزون
            والضرائب
          </p>
        </div>

        <Button
          onClick={() => setIsCreateOpen(true)}
          disabled={
            !currency || settingsQuery.isPending || settingsQuery.isError
          }
          className='gap-2 bg-emerald-600 hover:bg-emerald-700'
        >
          <Plus className='size-4' />
          <span>تسجيل فاتورة مبيعات جديدة</span>
        </Button>
      </div>

      {settingsQuery.isError && (
        <AccountingQueryError
          error={settingsQuery.error}
          onRetry={() => void settingsQuery.refetch()}
        />
      )}
      {!settingsQuery.isPending && !settingsQuery.isError && !currency && (
        <p
          role='alert'
          className='rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-amber-800 dark:text-amber-200'
        >
          حدد العملة الوظيفية من إعدادات المحاسبة قبل تسجيل الفواتير.
        </p>
      )}
      {contactsQuery.isError && (
        <AccountingQueryError
          error={contactsQuery.error}
          onRetry={() => void contactsQuery.refetch()}
        />
      )}

      {/* الطلبات المكتملة من المتجر بانتظار الترحيل المحاسبي */}
      {unpostedOrders.length > 0 && (
        <Card className='border-amber-500/30 bg-amber-500/5 shadow-xs'>
          <CardHeader className='pb-3'>
            <CardTitle className='text-sm font-semibold text-amber-800 dark:text-amber-200'>
              طلبات مكتملة من المتجر لم تُرحّل للمحاسبة ({unpostedOrders.length})
            </CardTitle>
            <CardDescription className='text-xs'>
              يمكنك ترحيل الطلبات المطابقة للعملة الوظيفية مباشرة إلى دفتر الأستاذ
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className='space-y-2'>
              {unpostedOrders.slice(0, 5).map((ord) => (
                <div
                  key={ord.ticket_id}
                  className='flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card px-3 py-2 text-xs'
                >
                  <div>
                    <span className='font-mono font-bold text-primary'>
                      #{ord.ticket_id}
                    </span>{' '}
                    — <span>{ord.customer_name}</span>{' '}
                    <span className='text-muted-foreground'>
                      ({ord.order_date})
                    </span>
                  </div>
                  <div className='flex items-center gap-3'>
                    <span className='font-mono font-bold'>
                      {ord.matches_functional_currency
                        ? formatAmount(ord.total_minor_units)
                        : `${ord.total_major} ${ord.currency}`}
                    </span>
                    <Button
                      size='sm'
                      variant='outline'
                      className='h-7 text-xs text-emerald-600'
                      disabled={
                        !ord.matches_functional_currency ||
                        ord.total_minor_units <= 0 ||
                        postMutation.isPending
                      }
                      onClick={() =>
                        postMutation.mutate({
                          order_number: ord.ticket_id,
                          customer_name: ord.customer_name,
                          order_date: ord.order_date,
                          payment_method: 'cash',
                          total_amount_minor_units: ord.total_minor_units,
                          cogs_amount_minor_units: ord.cogs_minor_units,
                        })
                      }
                    >
                      ترحيل للمحاسبة
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* شريط البحث */}
      <div className='relative'>
        <Search className='absolute top-2.5 right-3 size-4 text-muted-foreground' />
        <Input
          placeholder='البحث برقم الفاتورة أو القيد أو العميل...'
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className='pr-9'
        />
      </div>

      {/* جدول فواتير المبيعات المرحّلة */}
      <Card className='shadow-xs'>
        <CardContent className='p-0'>
          {salesQuery.isLoading ? (
            <div className='flex justify-center gap-2 py-8 text-muted-foreground'>
              <LoaderCircle className='size-4 animate-spin' />
              جاري تحميل فواتير المبيعات...
            </div>
          ) : salesQuery.isError ? (
            <AccountingQueryError
              error={salesQuery.error}
              onRetry={() => void salesQuery.refetch()}
            />
          ) : (
            <div className='overflow-x-auto'>
              <table className='w-full text-right text-sm'>
                <thead className='border-b bg-muted/50 text-xs text-muted-foreground'>
                  <tr>
                    <th className='px-4 py-3'>رقم الفاتورة</th>
                    <th className='px-4 py-3'>رقم القيد</th>
                    <th className='px-4 py-3'>التاريخ</th>
                    <th className='px-4 py-3'>البيان والتفاصيل</th>
                    <th className='px-4 py-3'>الدفع</th>
                    <th className='px-4 py-3 text-left'>الإجمالي</th>
                    <th className='px-4 py-3 text-left'>التكلفة</th>
                    <th className='px-4 py-3'>الحالة</th>
                    <th className='px-4 py-3 text-center'>الإجراءات</th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-border/60'>
                  {filtered.length === 0 ? (
                    <tr>
                      <td
                        colSpan={9}
                        className='py-12 text-center text-muted-foreground'
                      >
                        <ShoppingBag className='mx-auto mb-2 size-8 opacity-40' />
                        <p>لا توجد فواتير مبيعات مسجلة في المحاسبة حتى الآن.</p>
                      </td>
                    </tr>
                  ) : (
                    filtered.map((sale) => (
                      <tr key={sale.id} className='hover:bg-muted/30'>
                        <td className='px-4 py-3 font-mono font-bold text-primary'>
                          {sale.order_number}
                        </td>
                        <td className='px-4 py-3 font-mono text-xs text-muted-foreground'>
                          {sale.journal_number}
                        </td>
                        <td className='px-4 py-3 font-mono text-xs text-muted-foreground'>
                          {sale.entry_date}
                        </td>
                        <td className='max-w-xs truncate px-4 py-3 font-medium'>
                          {sale.description}
                        </td>
                        <td className='px-4 py-3 text-xs'>
                          {sale.payment_method === 'cash'
                            ? 'نقدي'
                            : sale.payment_method === 'bank'
                              ? 'بنكي'
                              : 'آجل'}
                        </td>
                        <td className='px-4 py-3 text-left font-mono font-bold'>
                          {formatMinorUnits(sale.total_minor_units, sale.currency)}
                        </td>
                        <td className='px-4 py-3 text-left font-mono text-xs text-muted-foreground'>
                          {sale.cogs_minor_units > 0
                            ? formatMinorUnits(sale.cogs_minor_units, sale.currency)
                            : '—'}
                        </td>
                        <td className='px-4 py-3'>
                          {sale.status === 'reversed' ? (
                            <Badge variant='destructive' className='gap-1 text-xs'>
                              <RotateCcw className='size-3' /> معكوسة
                            </Badge>
                          ) : (
                            <Badge
                              variant='default'
                              className='gap-1 bg-emerald-600 text-xs'
                            >
                              <CheckCircle2 className='size-3' /> مرحّل
                            </Badge>
                          )}
                        </td>
                        <td className='px-4 py-3 text-center'>
                          {sale.status === 'posted' && (
                            <Button
                              variant='ghost'
                              size='sm'
                              className='gap-1 text-xs text-destructive hover:bg-destructive/10'
                              onClick={() => {
                                setSelectedInvoice(sale)
                                setIsReverseOpen(true)
                              }}
                            >
                              <RotateCcw className='size-3.5' />
                              <span>عكس</span>
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* نافذة تسجيل فاتورة مبيعات جديدة */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className='sm:max-w-lg'>
          <DialogHeader>
            <DialogTitle>تسجيل فاتورة مبيعات جديدة</DialogTitle>
            <DialogDescription>
              يولد النظام قيداً مزدوجاً متوازناً يربط الصندوق/العملاء بالمبيعات
              والضرائب وتكلفة المخزون
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className='space-y-4'>
            <div className='grid grid-cols-2 gap-3'>
              <div className='space-y-1.5'>
                <Label>رقم الفاتورة / الطلب</Label>
                <Input
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  required
                />
              </div>

              <div className='space-y-1.5'>
                <Label>تاريخ الفاتورة</Label>
                <Input
                  type='date'
                  value={orderDate}
                  onChange={(e) => setOrderDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className='space-y-1.5'>
              <Label>طريقة البيع والتحصيل</Label>
              <Select
                value={paymentMethod}
                onValueChange={(val) =>
                  setPaymentMethod(val as 'cash' | 'credit' | 'bank')
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='cash'>
                    بيع نقدي (مدين: الصندوق 1110)
                  </SelectItem>
                  <SelectItem value='bank'>
                    دفع بنكي / إلكتروني (مدين: البنك 1120)
                  </SelectItem>
                  <SelectItem value='credit'>
                    بيع آجل (مدين: العملاء والذمم 1130)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className='space-y-2'>
              <Label>العميل</Label>
              {customers.length > 0 && (
                <Select
                  value={customerId}
                  onValueChange={(val) => {
                    setCustomerId(val)
                    if (val === 'none') {
                      setCustomerName('')
                      return
                    }
                    const found = customers.find((c) => c.id === val)
                    if (found) setCustomerName(found.name)
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder='اختر عميلاً مسجلاً أو أدخل اسماً' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='none'>عميل نقدي / كتابة اسم مخصص</SelectItem>
                    {customers.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name} ({c.phone || 'بدون هاتف'})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {(customers.length === 0 || customerId === 'none') && (
                <Input
                  placeholder='اسم العميل (مثال: عميل نقدي)'
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
              )}
            </div>

            <div className='grid grid-cols-2 gap-3'>
              <div className='space-y-1.5'>
                <Label>إجمالي قيمة الفاتورة ({currency || '—'})</Label>
                <Input
                  type='number'
                  step='any'
                  placeholder='1000'
                  value={totalAmount}
                  onChange={(e) => setTotalAmount(e.target.value)}
                  required
                  className='font-bold'
                />
              </div>

              <div className='space-y-1.5'>
                <Label>ضريبة المبيعات المستحقة ({currency || '—'})</Label>
                <Input
                  type='number'
                  step='any'
                  placeholder='0'
                  value={taxAmount}
                  onChange={(e) => setTaxAmount(e.target.value)}
                />
              </div>
            </div>

            <div className='space-y-1.5 rounded-lg border bg-muted/40 p-3'>
              <Label>تكلفة البضاعة المباعة ({currency || '—'}) - اختياري</Label>
              <Input
                type='number'
                step='any'
                placeholder='مثال: 600'
                value={cogsAmount}
                onChange={(e) => setCogsAmount(e.target.value)}
              />
              <p className='mt-1 text-xs text-muted-foreground'>
                إذا حُددت، يُخصم المخزون (1140) ويثبت قيد تكلفة البضاعة المباعة
                (5100) آلياً.
              </p>
            </div>

            <DialogFooter className='gap-2 pt-2 sm:gap-0'>
              <Button
                type='button'
                variant='outline'
                onClick={() => setIsCreateOpen(false)}
              >
                إلغاء
              </Button>
              <Button
                type='submit'
                disabled={postMutation.isPending || !currency}
                className='bg-emerald-600 hover:bg-emerald-700'
              >
                {postMutation.isPending
                  ? 'جاري الترحيل...'
                  : 'ترحيل الفاتورة إلى المحاسبة'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* نافذة عكس فاتورة مبيعات */}
      <Dialog open={isReverseOpen} onOpenChange={setIsReverseOpen}>
        <DialogContent className='sm:max-w-md'>
          <DialogHeader>
            <DialogTitle>عكس فاتورة مبيعات</DialogTitle>
            <DialogDescription>
              سيتم إنشاء قيد عكسي يلغي أثر الفاتورة {selectedInvoice?.order_number}
              في المبيعات والضريبة وتكلفة المخزون.
            </DialogDescription>
          </DialogHeader>
          <div className='space-y-3 py-2'>
            <Label>سبب العكس / المرتجع</Label>
            <Input
              placeholder='مثال: مرتجع مبيعات بالكامل / إلغاء طلب'
              value={reverseReason}
              onChange={(e) => setReverseReason(e.target.value)}
              required
            />
          </div>
          <DialogFooter className='gap-2 sm:gap-0'>
            <Button variant='outline' onClick={() => setIsReverseOpen(false)}>
              تراجع
            </Button>
            <Button
              variant='destructive'
              disabled={!reverseReason.trim() || reverseMutation.isPending}
              onClick={() => {
                if (selectedInvoice) {
                  reverseMutation.mutate({
                    journal_id: selectedInvoice.id,
                    reason: reverseReason.trim(),
                  })
                }
              }}
            >
              {reverseMutation.isPending ? 'جاري العكس...' : 'تأكيد عكس الفاتورة'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

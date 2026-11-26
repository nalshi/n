import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  ArrowDownUp,
  Boxes,
  Coins,
  Layers,
  LoaderCircle,
  Package,
  RefreshCw,
  Search,
  Sliders,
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
  fetchInventoryMovements,
  fetchInventoryValuation,
  formatMinorUnits,
  recordInventoryAdjustment,
} from './accounting-data'

const movementTypeLabels: Record<string, string> = {
  in: 'وارد مخزني',
  out: 'منصرف مخزني',
  adjustment: 'تسوية جردية',
  return_in: 'مرتجع وارد',
  return_out: 'مرتجع صادر',
}

export function InventoryView() {
  const merchantId = useMerchantIdentity()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [activeSubTab, setActiveSubTab] = useState<'valuation' | 'movements'>(
    'valuation'
  )

  // Modals
  const [isAdjOpen, setIsAdjOpen] = useState(false)

  // Form states - Inventory Adjustment
  const [adjType, setAdjType] = useState<'increase' | 'decrease'>('decrease')
  const [adjProductId, setAdjProductId] = useState('general')
  const [adjAmount, setAdjAmount] = useState('')
  const [adjReason, setAdjReason] = useState('')
  const [adjDate, setAdjDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  )
  const [adjNumber, setAdjNumber] = useState('')

  const settingsQuery = useQuery({
    queryKey: [...accountingQueryKeys(merchantId || ''), 'settings'],
    queryFn: fetchAccountingSettings,
    enabled: Boolean(merchantId),
  })

  // Queries
  const {
    data: valuation,
    isLoading,
    isRefetching,
    refetch,
    error,
  } = useQuery({
    queryKey: [...accountingQueryKeys(merchantId || ''), 'inventory-valuation'],
    queryFn: fetchInventoryValuation,
    enabled: Boolean(merchantId),
  })

  const movementsQuery = useQuery({
    queryKey: [...accountingQueryKeys(merchantId || ''), 'inventory-movements'],
    queryFn: () => fetchInventoryMovements(),
    enabled: Boolean(merchantId),
  })

  const currency = settingsQuery.data?.functional_currency
  const formatAmount = (val: number) =>
    currency ? formatMinorUnits(val, currency) : '—'

  // Mutations
  const adjMutation = useMutation({
    mutationFn: recordInventoryAdjustment,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: accountingQueryKeys(merchantId || ''),
      })
      toast.success('تم تسجيل التسوية المخزنية وترحيل القيد المحاسبي بنجاح.')
      setIsAdjOpen(false)
      setAdjAmount('')
      setAdjReason('')
      setAdjNumber('')
      setAdjProductId('general')
    },
    onError: (err) => {
      toast.error(err.message || 'فشل تسجيل التسوية المخزنية.')
    },
  })

  function handleAdjustment(e: FormEvent) {
    e.preventDefault()
    if (!currency) {
      toast.error('حدد العملة الوظيفية في إعدادات المحاسبة قبل تسجيل التسوية.')
      return
    }
    if (!adjReason.trim()) {
      toast.error('يرجى توضيح سبب التسوية الجردية.')
      return
    }
    try {
      const minorUnits = amountToMinorUnits(adjAmount, currency)
      const selectedItem =
        adjProductId !== 'general'
          ? items.find((i) => i.product_id === adjProductId)
          : undefined
      adjMutation.mutate({
        adjustment_number:
          adjNumber.trim() || `ADJ-${Date.now().toString().slice(-6)}`,
        adjustment_type: adjType,
        amount_minor_units: minorUnits,
        reason: adjReason.trim(),
        adjustment_date: adjDate,
        product_id: selectedItem?.product_id,
        product_name: selectedItem?.name,
      })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'مبلغ التسوية غير صالح.')
    }
  }

  const items = valuation?.items || []
  const movements = movementsQuery.data || []
  const filteredItems = items.filter((item) => {
    if (!search.trim()) return true
    return item.name.toLowerCase().includes(search.toLowerCase())
  })
  const filteredMovements = movements.filter((m) => {
    if (!search.trim()) return true
    const term = search.toLowerCase()
    return (
      m.movement_number.toLowerCase().includes(term) ||
      m.product_name.toLowerCase().includes(term) ||
      (m.notes && m.notes.toLowerCase().includes(term))
    )
  })

  return (
    <div className='space-y-6'>
      {/* رأس الصفحة */}
      <div className='flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center'>
        <div>
          <h2 className='text-2xl font-bold tracking-tight'>
            المخزون وتكلفة البضاعة المباعة (COGS)
          </h2>
          <p className='text-sm text-muted-foreground'>
            تقييم المخزون، مطابقة الرصيد الدفتري، والتسويات الجردية المباشرة مع
            الحسابات (1140)
          </p>
        </div>
        <div className='flex flex-wrap items-center gap-2'>
          <Button
            variant='outline'
            size='sm'
            onClick={() => {
              void refetch()
              void movementsQuery.refetch()
            }}
            disabled={isRefetching}
            className='gap-1.5'
          >
            <RefreshCw
              className={`size-4 ${isRefetching ? 'animate-spin' : ''}`}
            />
            <span>تحديث البيانات</span>
          </Button>

          <Button
            className='gap-1.5'
            disabled={!currency || settingsQuery.isPending || settingsQuery.isError}
            onClick={() => {
              setAdjNumber(`ADJ-${Date.now().toString().slice(-6)}`)
              setIsAdjOpen(true)
            }}
          >
            <Sliders className='size-4' />
            <span>تسوية جردية (عجز / زيادة)</span>
          </Button>
        </div>
      </div>

      {settingsQuery.isError && (
        <AccountingQueryError
          error={settingsQuery.error}
          onRetry={() => void settingsQuery.refetch()}
        />
      )}

      {Boolean(valuation?.uncosted_products_count) && (
        <div className='flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200'>
          <AlertTriangle className='size-4 shrink-0 text-amber-600' />
          <span>
            يوجد {valuation?.uncosted_products_count} منتجات متوفرة بالمخزن دون
            سعر تكلفة محدد؛ قد يختلف تقييم المخزون الفعلي عن رصيد الدفتر العام.
          </span>
        </div>
      )}

      {/* بطاقات الإحصائيات العامة للمخزون */}
      <div className='grid gap-4 md:grid-cols-4'>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between pb-2'>
            <CardTitle className='text-sm font-medium'>
              تقييم المخزون الحالي
            </CardTitle>
            <Coins className='size-4 text-primary' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-primary'>
              {valuation
                ? formatAmount(valuation.grand_total_valuation_minor_units)
                : '—'}
            </div>
            <p className='mt-1 text-xs text-muted-foreground'>
              بحسب كميات المنتجات وأسعار التكلفة
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className='flex flex-row items-center justify-between pb-2'>
            <CardTitle className='text-sm font-medium'>
              رصيد حساب المخزون (GL)
            </CardTitle>
            <Boxes className='size-4 text-blue-600' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-blue-600'>
              {valuation?.gl_inventory_balance_minor_units !== undefined
                ? formatAmount(valuation.gl_inventory_balance_minor_units)
                : '—'}
            </div>
            <p className='mt-1 text-xs text-muted-foreground'>
              الرصيد الدفتري في حساب المخزون (1140)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className='flex flex-row items-center justify-between pb-2'>
            <CardTitle className='text-sm font-medium'>
              إجمالي المنتجات
            </CardTitle>
            <Layers className='size-4 text-muted-foreground' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold'>
              {valuation?.total_products ?? '—'}
            </div>
            <p className='mt-1 text-xs text-muted-foreground'>
              صنف مسجل بالنظام
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className='flex flex-row items-center justify-between pb-2'>
            <CardTitle className='text-sm font-medium'>
              إجمالي الوحدات المتوفرة
            </CardTitle>
            <Package className='size-4 text-muted-foreground' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold'>
              {valuation?.total_stock_count ?? '—'}
            </div>
            <p className='mt-1 text-xs text-muted-foreground'>
              قطعة متوفرة بالمستودع
            </p>
          </CardContent>
        </Card>
      </div>

      {/* التبويبات الفرعية للمخزون */}
      <div className='flex items-center gap-2 border-b pb-3'>
        <Button
          size='sm'
          variant={activeSubTab === 'valuation' ? 'default' : 'outline'}
          onClick={() => setActiveSubTab('valuation')}
          className='gap-1.5'
        >
          <Boxes className='size-4' />
          <span>تقييم الأصناف</span>
        </Button>
        <Button
          size='sm'
          variant={activeSubTab === 'movements' ? 'default' : 'outline'}
          onClick={() => setActiveSubTab('movements')}
          className='gap-1.5'
        >
          <ArrowDownUp className='size-4' />
          <span>سجل حركات المخزون ({movements.length})</span>
        </Button>
      </div>

      {activeSubTab === 'valuation' ? (
        /* جدول تقييم المخزون */
        <Card>
          <CardHeader>
            <div className='flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center'>
              <div>
                <CardTitle className='text-base'>
                  جدول تقييم أصناف المخزون
                </CardTitle>
                <CardDescription>
                  تكلفة الوحدة المحتسبة وإجمالي التقييم المخزني لكل منتج
                </CardDescription>
              </div>
              <div className='relative w-full sm:w-64'>
                <Search className='absolute top-2.5 right-2.5 size-4 text-muted-foreground' />
                <Input
                  placeholder='بحث باسم المنتج...'
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className='h-9 pr-9 text-xs'
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className='flex items-center justify-center gap-2 py-8 text-muted-foreground'>
                <LoaderCircle className='size-4 animate-spin' />
                <span>جاري تحميل تقييم المخزون...</span>
              </div>
            ) : error ? (
              <AccountingQueryError
                error={error}
                onRetry={() => void refetch()}
              />
            ) : filteredItems.length === 0 ? (
              <div className='py-8 text-center text-muted-foreground'>
                لا توجد منتجات مسجلة في المخزون حالياً.
              </div>
            ) : (
              <div className='overflow-x-auto'>
                <table className='w-full text-right text-sm'>
                  <thead className='bg-muted/50 text-xs text-muted-foreground'>
                    <tr>
                      <th className='p-3'>اسم المنتج</th>
                      <th className='p-3'>الكمية بالمخزن</th>
                      <th className='p-3'>متوسط تكلفة الوحدة</th>
                      <th className='p-3'>إجمالي التقييم الدفتري</th>
                      <th className='p-3'>طريقة التقييم</th>
                    </tr>
                  </thead>
                  <tbody className='divide-y'>
                    {filteredItems.map((item) => (
                      <tr key={item.product_id} className='hover:bg-muted/30'>
                        <td className='flex items-center gap-2 p-3 font-medium'>
                          <Package className='size-4 text-muted-foreground' />
                          <span>{item.name}</span>
                        </td>
                        <td className='p-3 font-mono text-xs'>
                          {item.quantity_type === 'unlimited' ? (
                            <Badge variant='secondary'>غير محدود</Badge>
                          ) : (
                            <Badge
                              variant={
                                item.stock_quantity > 0 ? 'outline' : 'destructive'
                              }
                            >
                              {item.stock_quantity} وحدة
                            </Badge>
                          )}
                        </td>
                        <td className='p-3 font-mono text-xs font-semibold'>
                          {item.has_cost_price === false
                            ? 'غير مسعّر'
                            : formatAmount(item.unit_cost_minor_units)}
                        </td>
                        <td className='p-3 font-mono text-xs font-bold text-primary'>
                          {formatAmount(item.total_cost_minor_units)}
                        </td>
                        <td className='p-3 text-xs'>
                          <Badge variant='secondary' className='text-xs'>
                            {item.costing_method === 'weighted_average'
                              ? 'متوسط مرجح WAC'
                              : item.costing_method}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        /* جدول حركات المخزون */
        <Card>
          <CardHeader>
            <div className='flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center'>
              <div>
                <CardTitle className='text-base'>
                  سجل حركات المخزون والتسويات
                </CardTitle>
                <CardDescription>
                  حركات الشراء والبيع والمرتجعات والتسويات الجردية المرتبطة
                  بالقيود
                </CardDescription>
              </div>
              <div className='relative w-full sm:w-64'>
                <Search className='absolute top-2.5 right-2.5 size-4 text-muted-foreground' />
                <Input
                  placeholder='بحث برقم الحركة أو المنتج...'
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className='h-9 pr-9 text-xs'
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {movementsQuery.isLoading ? (
              <div className='flex items-center justify-center gap-2 py-8 text-muted-foreground'>
                <LoaderCircle className='size-4 animate-spin' />
                <span>جاري تحميل حركات المخزون...</span>
              </div>
            ) : movementsQuery.isError ? (
              <AccountingQueryError
                error={movementsQuery.error}
                onRetry={() => void movementsQuery.refetch()}
              />
            ) : filteredMovements.length === 0 ? (
              <div className='py-8 text-center text-muted-foreground'>
                لا توجد حركات مخزنية مسجلة حتى الآن.
              </div>
            ) : (
              <div className='overflow-x-auto'>
                <table className='w-full text-right text-sm'>
                  <thead className='bg-muted/50 text-xs text-muted-foreground'>
                    <tr>
                      <th className='p-3'>رقم الحركة</th>
                      <th className='p-3'>التاريخ</th>
                      <th className='p-3'>النوع</th>
                      <th className='p-3'>الصنف / البيان</th>
                      <th className='p-3'>الكمية</th>
                      <th className='p-3'>التكلفة الإجمالية</th>
                      <th className='p-3'>القيد المرتبط</th>
                    </tr>
                  </thead>
                  <tbody className='divide-y'>
                    {filteredMovements.map((mov) => (
                      <tr key={mov.id} className='hover:bg-muted/30'>
                        <td className='p-3 font-mono text-xs font-semibold text-primary'>
                          {mov.movement_number}
                        </td>
                        <td className='p-3 font-mono text-xs text-muted-foreground'>
                          {mov.movement_date}
                        </td>
                        <td className='p-3'>
                          <Badge variant='outline' className='text-xs'>
                            {movementTypeLabels[mov.movement_type] ||
                              mov.movement_type}
                          </Badge>
                        </td>
                        <td className='p-3 text-xs'>
                          <div className='font-medium'>{mov.product_name}</div>
                          {mov.notes && (
                            <div className='text-muted-foreground'>
                              {mov.notes}
                            </div>
                          )}
                        </td>
                        <td className='p-3 font-mono text-xs'>
                          {mov.quantity}
                        </td>
                        <td className='p-3 font-mono text-xs font-bold'>
                          {formatAmount(mov.total_cost_minor_units)}
                        </td>
                        <td className='p-3 font-mono text-xs text-muted-foreground'>
                          {mov.journal_number || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* مودال تسوية جردية */}
      <Dialog open={isAdjOpen} onOpenChange={setIsAdjOpen}>
        <DialogContent className='sm:max-w-md'>
          <DialogHeader>
            <DialogTitle>تسجيل تسوية جردية للمخزون</DialogTitle>
            <DialogDescription>
              تسجيل فروقات الجرد الفعلي للمخزون (عجز، تلف، أو زيادة جردية) مع
              ترحيل القيد المحاسبي المزدوج.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAdjustment} className='space-y-4'>
            <div className='space-y-2'>
              <Label htmlFor='adj-type'>نوع التسوية الجردية</Label>
              <Select
                value={adjType}
                onValueChange={(val: 'increase' | 'decrease') =>
                  setAdjType(val)
                }
              >
                <SelectTrigger id='adj-type'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='decrease'>
                    عجز أو تلف مخزني (مدين: تكلفة بضاعة / دائن: مخزون)
                  </SelectItem>
                  <SelectItem value='increase'>
                    زيادة جردية (مدين: مخزون / دائن: أرباح تسوية مخزون)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {items.length > 0 && (
              <div className='space-y-2'>
                <Label htmlFor='adj-prod'>المنتج (اختياري)</Label>
                <Select value={adjProductId} onValueChange={setAdjProductId}>
                  <SelectTrigger id='adj-prod'>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='general'>تسوية مخزنية عامة</SelectItem>
                    {items.map((item) => (
                      <SelectItem key={item.product_id} value={item.product_id}>
                        {item.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className='grid grid-cols-2 gap-3'>
              <div className='space-y-2'>
                <Label htmlFor='adj-num'>رقم الإذن</Label>
                <Input
                  id='adj-num'
                  value={adjNumber}
                  onChange={(e) => setAdjNumber(e.target.value)}
                  required
                />
              </div>
              <div className='space-y-2'>
                <Label htmlFor='adj-date'>تاريخ التسوية</Label>
                <Input
                  id='adj-date'
                  type='date'
                  value={adjDate}
                  onChange={(e) => setAdjDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className='space-y-2'>
              <Label htmlFor='adj-amt'>
                مبلغ التسوية المالية ({currency || '—'})
              </Label>
              <Input
                id='adj-amt'
                type='number'
                step='any'
                placeholder='0'
                value={adjAmount}
                onChange={(e) => setAdjAmount(e.target.value)}
                required
              />
            </div>

            <div className='space-y-2'>
              <Label htmlFor='adj-reason'>السبب / الملاحظات الجردية</Label>
              <Input
                id='adj-reason'
                placeholder='مثال: فرق جرد نهاية الشهر، تلف أثناء النقل، هدايا ترويجية'
                value={adjReason}
                onChange={(e) => setAdjReason(e.target.value)}
                required
              />
            </div>

            <div className='space-y-1 rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground'>
              <div className='font-semibold text-foreground'>
                الأثر المحاسبي للتسوية:
              </div>
              {adjType === 'decrease' ? (
                <div>
                  • مدين: 5100 تكلفة البضاعة المباعة / مصروف الفاقد | دائن: 1140
                  المخزون
                </div>
              ) : (
                <div>
                  • مدين: 1140 المخزون | دائن: 4200 إيرادات وأرباح تسوية أخرى
                </div>
              )}
            </div>

            <DialogFooter className='gap-2 sm:gap-0'>
              <Button
                type='button'
                variant='outline'
                onClick={() => setIsAdjOpen(false)}
              >
                إلغاء
              </Button>
              <Button
                type='submit'
                disabled={adjMutation.isPending || !currency}
              >
                {adjMutation.isPending && (
                  <LoaderCircle className='ml-2 size-4 animate-spin' />
                )}
                ترحيل التسوية
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

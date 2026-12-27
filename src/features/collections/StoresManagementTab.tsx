import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  Building2,
  ExternalLink,
  MapPin,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  ShoppingBag,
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
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { CollectionQueryError } from './CollectionQueryError'
import { LocationPicker, type LocationValue } from './LocationPicker'
import {
  SETTLEMENT_CYCLE_LABELS,
  collectionsQueryKey,
  fetchManagedStores,
  formatMoneyMinor,
  saveManagedStoreApi,
  type CollectionTabId,
  type ManagedStore,
} from './collections-data'

const STORE_TYPES = [
  'ملابس وأزياء',
  'إلكترونيات',
  'عطور ومستحضرات تجميل',
  'أحذية وحقائب',
  'مطعم / مأكولات',
  'سوبرماركت / بقالة',
  'منزل ومفروشات',
  'هدايا وإكسسوارات',
  'أخرى',
]

function StoreEditorDialog({
  store,
  isAdmin,
  onClose,
  onSaved,
}: {
  store: ManagedStore | null
  isAdmin: boolean
  onClose: () => void
  onSaved: () => void
}) {
  const [storeName, setStoreName] = useState(store?.store_name || '')
  const [phone, setPhone] = useState(store?.phone || '')
  const [whatsapp, setWhatsapp] = useState(store?.whatsapp || store?.phone || '')
  const [storeType, setStoreType] = useState(store?.store_type || '')
  const [notes, setNotes] = useState(store?.notes || '')
  const [cycle, setCycle] = useState(store?.settlement_cycle || 'weekly')
  const [isSuspended, setIsSuspended] = useState(Boolean(store?.is_suspended))
  const [suspensionReason, setSuspensionReason] = useState(store?.suspension_reason || '')
  const [location, setLocation] = useState<LocationValue>({
    address: store?.address || '',
    locationUrl: store?.location_url || '',
    lat: store?.lat ?? null,
    lng: store?.lng ?? null,
  })

  const saveMutation = useMutation({
    mutationFn: saveManagedStoreApi,
    onSuccess: (res) => {
      toast.success(res.message || 'تم حفظ بيانات المحل والموقع بنجاح.')
      onSaved()
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'تعذر حفظ بيانات المحل.'),
  })

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!storeName.trim()) {
      toast.error('أدخل اسم المحل أولًا.')
      return
    }
    saveMutation.mutate({
      ...(store?.store_id ? { store_id: store.store_id } : {}),
      store_name: storeName.trim(),
      phone: phone.trim(),
      whatsapp: whatsapp.trim() || phone.trim(),
      store_type: storeType.trim(),
      address: location.address.trim(),
      location_url: location.locationUrl.trim(),
      lat: location.lat,
      lng: location.lng,
      notes: notes.trim(),
      ...(isAdmin ? { settlement_cycle: cycle, is_suspended: isSuspended, suspension_reason: suspensionReason.trim() || undefined } : {}),
    })
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='max-h-[92svh] overflow-y-auto font-ibm-plex-sans-arabic sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>{store ? `تعديل بيانات ${store.store_name}` : 'إضافة محل جديد'}</DialogTitle>
          <DialogDescription>
            حدد بيانات التواصل، تصنيف المحل، والموقع الجغرافي على الخريطة لتسهيل إرسال الطلبات والتوصيل.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className='grid gap-3'>
          <div className='grid gap-3 sm:grid-cols-2'>
            <div className='grid gap-1.5'>
              <Label>اسم المحل *</Label>
              <Input required value={storeName} onChange={(e) => setStoreName(e.target.value)} placeholder='مثال: متجر النخبة' />
            </div>
            <div className='grid gap-1.5'>
              <Label>نوع النشاط</Label>
              <Select value={storeType || '__none__'} onValueChange={(v) => setStoreType(v === '__none__' ? '' : v)}>
                <SelectTrigger className='w-full'><SelectValue placeholder='اختر النوع' /></SelectTrigger>
                <SelectContent>
                  <SelectItem value='__none__'>غير محدد</SelectItem>
                  {STORE_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className='grid gap-3 sm:grid-cols-2'>
            <div className='grid gap-1.5'>
              <Label>رقم الهاتف</Label>
              <Input dir='ltr' value={phone} onChange={(e) => setPhone(e.target.value)} placeholder='770000000' />
            </div>
            <div className='grid gap-1.5'>
              <Label>رقم واتساب / الرسائل</Label>
              <Input dir='ltr' value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder='نفس رقم الهاتف' />
            </div>
          </div>

          <LocationPicker value={location} onChange={setLocation} label='موقع المحل على الخريطة' />

          {isAdmin && (
            <div className='grid gap-3 rounded-xl border p-3 sm:grid-cols-2'>
              <div className='grid gap-1.5'>
                <Label>دورة التسوية</Label>
                <Select value={cycle} onValueChange={setCycle}>
                  <SelectTrigger className='w-full'><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(SETTLEMENT_CYCLE_LABELS).map(([k, label]) => (
                      <SelectItem key={k} value={k}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className='flex items-center justify-between gap-2 pt-4 text-sm'>
                <span>إيقاف استقبال الطلبات</span>
                <Switch checked={isSuspended} onCheckedChange={setIsSuspended} />
              </div>
              {isSuspended && (
                <div className='sm:col-span-2'>
                  <Input
                    value={suspensionReason}
                    onChange={(e) => setSuspensionReason(e.target.value)}
                    placeholder='سبب إيقاف المحل (مثال: تأخر تسوية المستحقات)'
                  />
                </div>
              )}
            </div>
          )}

          <div className='grid gap-1.5'>
            <Label>ملاحظات داخلية / أوقات العمل</Label>
            <Textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder='مثال: يفتح من 9 صباحًا إلى 10 مساءً، التجهيز خلال 20 دقيقة'
            />
          </div>

          <DialogFooter>
            <Button type='button' variant='outline' onClick={onClose}>إلغاء</Button>
            <Button type='submit' disabled={saveMutation.isPending}>
              {saveMutation.isPending ? 'جاري الحفظ...' : store ? 'حفظ التعديلات' : 'إضافة المحل'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function StoresManagementTab({
  scope,
  role,
  onNavigate,
}: {
  scope: string
  role: string
  onNavigate: (tab: CollectionTabId, extra?: { storeId?: string; orderId?: string }) => void
}) {
  const queryClient = useQueryClient()
  const isAdmin = role === 'admin'
  const canEdit = role === 'admin' || role === 'merchant'
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'active' | 'suspended' | 'overdue'>('all')
  const [editorTarget, setEditorTarget] = useState<{ open: boolean; store: ManagedStore | null }>({
    open: false,
    store: null,
  })

  const storesQuery = useQuery({
    queryKey: collectionsQueryKey(scope, 'managed-stores', search.trim()),
    queryFn: () => fetchManagedStores(search),
  })

  const allStores = storesQuery.data ?? []
  const stores = allStores.filter((s) => {
    if (filter === 'active') return !s.is_suspended
    if (filter === 'suspended') return Boolean(s.is_suspended)
    if (filter === 'overdue') return s.is_overdue
    return true
  })

  return (
    <div className='space-y-4'>
      <Card>
        <CardHeader className='flex flex-row flex-wrap items-center justify-between gap-3'>
          <div>
            <CardTitle className='flex items-center gap-2'>
              <Store className='size-5 text-primary' /> إدارة المحلات والمواقع
            </CardTitle>
            <CardDescription>
              أضف المحل وحدد موقعه على الخريطة ورقم تواصله ودورة التسوية بسرعة، مع أزرار سريعة للاتصال والطلبات والحساب المالي.
            </CardDescription>
          </div>
          {isAdmin && (
            <Button onClick={() => setEditorTarget({ open: true, store: null })}>
              <Plus className='size-4' /> إضافة محل جديد
            </Button>
          )}
        </CardHeader>
        <CardContent className='flex flex-wrap items-center gap-2'>
          <Input
            className='min-w-52 flex-1'
            placeholder='ابحث باسم المحل أو الهاتف أو المنطقة...'
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {(['all', 'active', 'overdue', 'suspended'] as const).map((key) => {
            const labels = {
              all: `الكل (${allStores.length})`,
              active: 'نشط',
              overdue: 'متأخر بالتسوية',
              suspended: 'موقوف',
            }
            return (
              <Button
                key={key}
                size='sm'
                variant={filter === key ? 'default' : 'outline'}
                onClick={() => setFilter(key)}
              >
                {labels[key]}
              </Button>
            )
          })}
        </CardContent>
      </Card>

      {storesQuery.isError ? (
        <CollectionQueryError error={storesQuery.error} onRetry={() => void storesQuery.refetch()} />
      ) : stores.length === 0 ? (
        <Card>
          <CardContent className='p-8 text-center text-sm text-muted-foreground'>
            {storesQuery.isPending ? 'جاري تحميل المحلات...' : 'لا توجد محلات مطابقة للبحث.'}
          </CardContent>
        </Card>
      ) : (
        <div className='grid gap-4 md:grid-cols-2 xl:grid-cols-3'>
          {stores.map((store) => {
            const cleanPhone = (store.phone || '').replace(/[^\d+]/g, '')
            const mapsHref =
              store.location_url && /^https?:\/\//i.test(store.location_url)
                ? store.location_url
                : store.lat !== null && store.lng !== null
                  ? `https://maps.google.com/?q=${store.lat},${store.lng}`
                  : ''
            return (
              <Card key={store.store_id} className='flex flex-col justify-between gap-3 py-4'>
                <CardContent className='space-y-3 px-4'>
                  <div className='flex items-start justify-between gap-2'>
                    <div className='min-w-0'>
                      <h3 className='truncate text-base font-bold'>{store.store_name}</h3>
                      <p className='text-xs text-muted-foreground'>
                        {store.store_type || 'متجر'} • دورة التسوية: {SETTLEMENT_CYCLE_LABELS[store.settlement_cycle] || 'أسبوعيًا'}
                      </p>
                    </div>
                    {store.is_suspended ? (
                      <span className='shrink-0 rounded-full bg-destructive/15 px-2 py-0.5 text-[11px] font-semibold text-destructive'>
                        موقوف
                      </span>
                    ) : store.is_overdue ? (
                      <span className='inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-700'>
                        <AlertTriangle className='size-3' /> متأخر
                      </span>
                    ) : (
                      <span className='shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-700'>
                        نشط
                      </span>
                    )}
                  </div>

                  <div className='grid gap-1.5 text-xs text-muted-foreground'>
                    <div className='flex items-center gap-1.5'>
                      <Phone className='size-3.5 shrink-0' />
                      <bdi dir='ltr'>{store.phone || 'بدون رقم هاتف'}</bdi>
                    </div>
                    <div className='flex items-start gap-1.5'>
                      <MapPin className='mt-0.5 size-3.5 shrink-0 text-primary' />
                      <span className='line-clamp-2'>
                        {store.address || (store.lat !== null ? `${store.lat}, ${store.lng}` : 'لم يُحدد الموقع بعد')}
                      </span>
                    </div>
                    {mapsHref && (
                      <a
                        href={mapsHref}
                        target='_blank'
                        rel='noreferrer'
                        className='inline-flex w-fit items-center gap-1 font-medium text-primary hover:underline'
                      >
                        <ExternalLink className='size-3' /> فتح موقع المحل على الخريطة
                      </a>
                    )}
                  </div>

                  <div className='grid grid-cols-2 gap-2 rounded-lg border bg-muted/30 p-2.5 text-xs'>
                    <div>
                      <span className='block text-muted-foreground'>الرصيد لنالش</span>
                      <strong className='tabular-nums'>
                        {formatMoneyMinor(store.balance_due_to_nalsh_minor, store.currency)}
                      </strong>
                    </div>
                    <div>
                      <span className='block text-muted-foreground'>الطلبات (نشط / الكل)</span>
                      <strong className='tabular-nums'>
                        {store.active_orders} / {store.total_orders}
                      </strong>
                    </div>
                  </div>
                </CardContent>

                <div className='flex flex-wrap gap-1.5 border-t px-4 pt-3'>
                  {canEdit && (
                    <Button
                      size='sm'
                      variant='outline'
                      onClick={() => setEditorTarget({ open: true, store })}
                    >
                      <Pencil className='size-3.5' /> تعديل والموقع
                    </Button>
                  )}
                  <Button
                    size='sm'
                    variant='outline'
                    onClick={() => onNavigate('store-accounts', { storeId: store.store_id })}
                  >
                    <Building2 className='size-3.5' /> الحساب
                  </Button>
                  <Button
                    size='sm'
                    variant='outline'
                    onClick={() => onNavigate('orders', { storeId: store.store_id })}
                  >
                    <ShoppingBag className='size-3.5' /> الطلبات
                  </Button>
                  {cleanPhone && (
                    <>
                      <a
                        href={`tel:${cleanPhone}`}
                        className='inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-medium hover:bg-accent'
                      >
                        <Phone className='size-3.5' /> اتصال
                      </a>
                      <a
                        href={`sms:${cleanPhone}`}
                        className='inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-medium hover:bg-accent'
                      >
                        <MessageSquare className='size-3.5' /> رسالة
                      </a>
                    </>
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {editorTarget.open && (
        <StoreEditorDialog
          store={editorTarget.store}
          isAdmin={isAdmin}
          onClose={() => setEditorTarget({ open: false, store: null })}
          onSaved={() => {
            setEditorTarget({ open: false, store: null })
            void queryClient.invalidateQueries({ queryKey: ['nalsh-collections'] })
          }}
        />
      )}
    </div>
  )
}

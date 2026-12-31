import { Megaphone } from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  getContrastRatio,
  type AnnouncementBarSettings,
  type AnnouncementBarSize,
  type AnnouncementBarStyle,
} from './top-bar-config'

const styleOptions: { value: AnnouncementBarStyle; label: string }[] = [
  { value: 'solid', label: 'لون موحّد' },
  { value: 'gradient', label: 'متدرّج' },
  { value: 'soft', label: 'ناعم' },
  { value: 'outline', label: 'بإطار' },
  { value: 'glass', label: 'زجاجي' },
]

const sizeOptions: { value: AnnouncementBarSize; label: string }[] = [
  { value: 'compact', label: 'صغير' },
  { value: 'normal', label: 'متوسط' },
  { value: 'large', label: 'كبير' },
]

function previewBackground(settings: AnnouncementBarSettings): string {
  if (settings.style === 'gradient') {
    return `linear-gradient(100deg, ${settings.bg_color}, ${settings.gradient_color})`
  }
  if (settings.style === 'soft') {
    return `color-mix(in srgb, ${settings.bg_color} 16%, var(--card))`
  }
  if (settings.style === 'glass') {
    return `color-mix(in srgb, ${settings.bg_color} 78%, transparent)`
  }
  return settings.style === 'outline' ? 'transparent' : settings.bg_color
}

export function TopBarStudio({
  value,
  onChange,
}: {
  value: AnnouncementBarSettings
  onChange: (value: AnnouncementBarSettings) => void
}) {
  const update = (patch: Partial<AnnouncementBarSettings>) =>
    onChange({ ...value, ...patch })
  const contrastRatio = getContrastRatio(value.text_color, value.bg_color)

  return (
    <Card>
      <CardHeader className='gap-1 pb-3'>
        <CardTitle className='flex items-center gap-2 text-base'>
          <Megaphone className='size-4 text-primary' aria-hidden='true' />
          شريط إعلان المتجر
        </CardTitle>
        <CardDescription>
          اكتب رسالتك، جرّب التصاميم، واضبط ألوانها قبل نشر القالب.
        </CardDescription>
      </CardHeader>
      <CardContent className='grid gap-5'>
        <label className='flex min-h-11 items-center justify-between gap-4 rounded-lg border px-3 py-2 text-sm'>
          <span>
            <span className='block font-medium'>إظهار الشريط أعلى المتجر</span>
            <span className='text-xs text-muted-foreground'>
              يمكنك إخفاؤه دون حذف نص الإعلان وإعداداته.
            </span>
          </span>
          <input
            type='checkbox'
            checked={value.enabled}
            onChange={(event) => update({ enabled: event.target.checked })}
            aria-label='تفعيل شريط الإعلان'
            className='size-4 accent-primary'
          />
        </label>

        <div className='grid gap-2'>
          <label
            htmlFor='store-announcement-text'
            className='text-sm font-medium'
          >
            نص الإعلان
          </label>
          <Input
            id='store-announcement-text'
            value={value.text}
            maxLength={250}
            onChange={(event) => update({ text: event.target.value })}
            placeholder='مثال: شحن مجاني للطلبات فوق 50,000 ريال'
          />
          <span className='text-end text-xs text-muted-foreground'>
            {value.text.length}/250
          </span>
        </div>

        <fieldset className='grid gap-2'>
          <legend className='mb-2 text-sm font-medium'>تصميم الشريط</legend>
          <div className='grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5'>
            {styleOptions.map((option) => {
              const selected = value.style === option.value
              return (
                <button
                  key={option.value}
                  type='button'
                  aria-pressed={selected}
                  onClick={() => update({ style: option.value })}
                  className={`min-h-16 rounded-lg border p-2 text-start text-xs transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                    selected
                      ? 'border-primary bg-primary/5 text-foreground'
                      : 'hover:border-primary/40'
                  }`}
                >
                  <span
                    className='mb-2 block h-5 rounded'
                    style={{
                      background:
                        option.value === 'gradient'
                          ? `linear-gradient(90deg, ${value.bg_color}, ${value.gradient_color})`
                          : option.value === 'outline'
                            ? 'transparent'
                            : option.value === 'soft' ||
                                option.value === 'glass'
                              ? `color-mix(in srgb, ${value.bg_color} 26%, white)`
                              : value.bg_color,
                      border:
                        option.value === 'outline'
                          ? `1px solid ${value.bg_color}`
                          : undefined,
                    }}
                    aria-hidden='true'
                  />
                  {option.label}
                </button>
              )
            })}
          </div>
        </fieldset>

        <div className='grid gap-4 sm:grid-cols-2'>
          <label className='grid gap-2 text-sm font-medium'>
            لون الخلفية
            <span className='flex h-10 items-center gap-3 rounded-md border px-3'>
              <input
                type='color'
                value={value.bg_color}
                onChange={(event) => update({ bg_color: event.target.value })}
                aria-label='لون خلفية الإعلان'
                className='size-7 cursor-pointer rounded border-0 bg-transparent p-0'
              />
              <span dir='ltr' className='text-xs text-muted-foreground'>
                {value.bg_color}
              </span>
            </span>
          </label>
          <label className='grid gap-2 text-sm font-medium'>
            لون النص
            <span className='flex h-10 items-center gap-3 rounded-md border px-3'>
              <input
                type='color'
                value={value.text_color}
                onChange={(event) => update({ text_color: event.target.value })}
                aria-label='لون نص الإعلان'
                className='size-7 cursor-pointer rounded border-0 bg-transparent p-0'
              />
              <span dir='ltr' className='text-xs text-muted-foreground'>
                {value.text_color}
              </span>
            </span>
          </label>
          {value.style === 'gradient' && (
            <label className='grid gap-2 text-sm font-medium sm:col-span-2'>
              لون نهاية التدرّج
              <span className='flex h-10 items-center gap-3 rounded-md border px-3'>
                <input
                  type='color'
                  value={value.gradient_color}
                  onChange={(event) =>
                    update({ gradient_color: event.target.value })
                  }
                  aria-label='لون نهاية تدرج الإعلان'
                  className='size-7 cursor-pointer rounded border-0 bg-transparent p-0'
                />
                <span dir='ltr' className='text-xs text-muted-foreground'>
                  {value.gradient_color}
                </span>
              </span>
            </label>
          )}
        </div>

        <fieldset className='grid gap-2'>
          <legend className='mb-2 text-sm font-medium'>ارتفاع الشريط</legend>
          <div className='flex flex-wrap gap-2'>
            {sizeOptions.map((option) => (
              <button
                key={option.value}
                type='button'
                aria-pressed={value.size === option.value}
                onClick={() => update({ size: option.value })}
                className={`min-h-9 rounded-md border px-3 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                  value.size === option.value
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </fieldset>

        <div className='grid gap-2 sm:grid-cols-2'>
          <label className='flex min-h-10 items-center gap-2 text-sm'>
            <input
              type='checkbox'
              checked={value.show_icon}
              onChange={(event) => update({ show_icon: event.target.checked })}
              className='size-4 accent-primary'
            />
            إظهار أيقونة الإعلان
          </label>
          <label className='flex min-h-10 items-center gap-2 text-sm'>
            <input
              type='checkbox'
              checked={value.dismissible}
              onChange={(event) =>
                update({ dismissible: event.target.checked })
              }
              className='size-4 accent-primary'
            />
            السماح للزائر بإغلاقه
          </label>
        </div>

        <div className='grid gap-2'>
          <span className='text-sm font-medium'>معاينة مباشرة</span>
          <div
            className={`flex min-h-11 items-center justify-center gap-2 border px-4 text-center font-semibold ${
              value.style === 'outline' ? 'border-2' : 'border-transparent'
            } ${value.size === 'compact' ? 'py-1.5 text-xs' : value.size === 'large' ? 'py-4 text-base' : 'py-2.5 text-sm'} ${
              value.style === 'glass' ? 'backdrop-blur-md' : ''
            }`}
            style={{
              background: previewBackground(value),
              borderColor:
                value.style === 'outline' ? value.bg_color : undefined,
              color: value.text_color,
              borderRadius:
                value.style === 'outline' || value.style === 'glass'
                  ? '0.75rem'
                  : undefined,
            }}
            aria-live='polite'
          >
            {value.show_icon && (
              <Megaphone className='size-4 shrink-0' aria-hidden='true' />
            )}
            <span>{value.text || 'سيظهر نص إعلانك هنا'}</span>
            {value.dismissible && (
              <span className='text-xs opacity-70' aria-hidden='true'>
                إغلاق
              </span>
            )}
          </div>
          {contrastRatio < 4.5 && (
            <p
              role='status'
              className='text-xs text-amber-700 dark:text-amber-300'
            >
              تباين النص مع لون الخلفية منخفض ({contrastRatio.toFixed(1)}:1).
              جرّب لونًا أوضح لسهولة القراءة.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

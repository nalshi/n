import { Link } from '@tanstack/react-router'
import { LoaderCircle, Wifi, WifiOff } from 'lucide-react'
import { useRealtimeStore } from '@/stores/realtime-store'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { Header } from './header'

function RealtimeStatusBadge() {
  const status = useRealtimeStore((state) => state.status)
  const detail = useRealtimeStore((state) => state.detail)
  const label =
    status === 'connected'
      ? 'متصل'
      : status === 'connecting'
        ? 'جاري الاتصال'
        : status === 'offline'
          ? 'غير متصل'
          : 'إعادة الاتصال'

  return (
    <div
      role='status'
      aria-live='polite'
      aria-label={label}
      title={detail || `حالة الاتصال: ${label}`}
      className='flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-[var(--glass-border-outer)] bg-[var(--glass-bg-tile)] px-2 text-xs font-medium text-muted-foreground sm:px-2.5'
    >
      {status === 'connected' ? (
        <Wifi
          className='size-3.5 text-emerald-600 dark:text-emerald-400'
          aria-hidden='true'
        />
      ) : status === 'connecting' ? (
        <LoaderCircle
          className='size-3.5 animate-spin text-amber-600 dark:text-amber-400'
          aria-hidden='true'
        />
      ) : (
        <WifiOff
          className='size-3.5 text-muted-foreground'
          aria-hidden='true'
        />
      )}
      <span className='hidden lg:inline'>{label}</span>
    </div>
  )
}

export function MerchantWorkspaceHeader() {
  return (
    <Header fixed className='glass-header border-b sm:border'>
      <Search
        placeholder='ابحث في لوحة التاجر'
        className='h-9 min-w-0 flex-1 rounded-xl sm:flex-none sm:w-64 md:w-72 lg:w-80 xl:w-96'
      />
      <div className='ms-auto flex shrink-0 items-center gap-1.5 sm:gap-2'>
        <RealtimeStatusBadge />
        <ThemeSwitch />
        <ProfileDropdown />
      </div>
    </Header>
  )
}

export function MerchantPageHeading({
  section,
  title,
  description,
  actions,
}: {
  section?: { title: string; url: string }
  title: string
  description?: string
  actions?: React.ReactNode
}) {
  return (
    <div className='flex flex-col gap-4 border-b border-[var(--glass-divider)] pb-5 sm:flex-row sm:items-end sm:justify-between sm:gap-6'>
      <div className='min-w-0'>
        <nav
          aria-label='مسار التنقل'
          className='mb-2 flex items-center gap-2 text-sm text-muted-foreground'
        >
          {section && (
            <>
              <Link
                to={section.url}
                className='rounded-sm transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring'
              >
                {section.title}
              </Link>
              <span aria-hidden='true'>/</span>
            </>
          )}
          <span aria-current='page' className='font-medium text-foreground'>
            {title}
          </span>
        </nav>
        <h1 className='text-2xl font-bold tracking-tight sm:text-[1.75rem]'>
          {title}
        </h1>
        {description && (
          <p className='mt-1.5 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-[0.9375rem]'>
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className='flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto sm:justify-end'>
          {actions}
        </div>
      )}
    </div>
  )
}

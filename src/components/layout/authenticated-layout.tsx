import { useEffect } from 'react'
import { Outlet } from '@tanstack/react-router'
import { LoaderCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { LayoutProvider } from '@/context/layout-provider'
import { SearchProvider } from '@/context/search-provider'
import {
  useMerchantData,
  useMerchantIdentity,
  useRealtimeSync,
} from '@/hooks/useMerchantRealtime'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { useDashboardIntro } from '@/components/layout/dashboard-intro-context'
import { MerchantOrderAnnouncement } from '@/components/layout/merchant-order-notifications'
import { SkipToMain } from '@/components/skip-to-main'

type AuthenticatedLayoutProps = {
  children?: React.ReactNode
}

export function AuthenticatedLayout({ children }: AuthenticatedLayoutProps) {
  const {
    isActive: introVisible,
    startIntro,
    setIntroReady,
  } = useDashboardIntro()
  const merchantId = useMerchantIdentity()
  const dashboardQuery = useMerchantData(merchantId)
  useRealtimeSync(merchantId, dashboardQuery.cacheReady)
  const dashboardInitialized = dashboardQuery.cacheReady
  const initializationError =
    dashboardQuery.error instanceof Error ? dashboardQuery.error.message : ''

  useEffect(() => {
    startIntro()
  }, [startIntro])

  useEffect(() => {
    const syncAccountAcrossTabs = (event: StorageEvent) => {
      if (
        event.storageArea === localStorage &&
        event.key === 'merchant_token' &&
        event.oldValue !== event.newValue
      ) {
        window.location.reload()
      }
    }

    window.addEventListener('storage', syncAccountAcrossTabs)
    return () => window.removeEventListener('storage', syncAccountAcrossTabs)
  }, [])

  useEffect(() => {
    setIntroReady(dashboardInitialized || Boolean(initializationError))
  }, [dashboardInitialized, initializationError, setIntroReady])

  return (
    <SearchProvider>
      <LayoutProvider>
        <SidebarProvider
          defaultOpen={true}
          className='font-ibm-plex-sans-arabic'
        >
          <SkipToMain inert={introVisible} />
          <AppSidebar inert={introVisible} />
          <MerchantOrderAnnouncement
            merchantId={merchantId}
            hidden={introVisible}
          />
          <SidebarInset
            inert={introVisible}
            aria-hidden={introVisible}
            className={cn(
              // Set content container, so we can use container queries
              '@container/content',

              // If layout is fixed, set the height
              // to 100svh to prevent overflow
              'has-data-[layout=fixed]:h-svh',

              // If layout is fixed and sidebar is inset,
              // set the height to 100svh - spacing (total margins) to prevent overflow
              'peer-data-[variant=inset]:has-data-[layout=fixed]:h-svh'
            )}
          >
            {dashboardInitialized ? (
              (children ?? <Outlet />)
            ) : (
              <div
                role={initializationError ? 'alert' : 'status'}
                className='glass-card mx-3 my-6 flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl p-6 text-center text-sm text-muted-foreground sm:mx-6'
              >
                {initializationError ? (
                  <>
                    <p>{initializationError}</p>
                    <button
                      type='button'
                      className='glass-btn-outline rounded-xl px-4 py-2 text-foreground'
                      onClick={() => {
                        void dashboardQuery.refetch()
                      }}
                    >
                      إعادة المحاولة
                    </button>
                  </>
                ) : (
                  <>
                    <LoaderCircle className='size-5 animate-spin' />
                    <p>جاري تحميل بيانات لوحة التحكم...</p>
                  </>
                )}
              </div>
            )}
          </SidebarInset>
        </SidebarProvider>
      </LayoutProvider>
    </SearchProvider>
  )
}

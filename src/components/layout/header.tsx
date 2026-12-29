import { cn } from '@/lib/utils'
import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'

type HeaderProps = React.HTMLAttributes<HTMLElement> & {
  fixed?: boolean
  ref?: React.Ref<HTMLElement>
}

export function Header({ className, fixed, children, ...props }: HeaderProps) {
  return (
    <header
      className={cn(
        'relative z-40 w-full',
        fixed &&
          'header-fixed peer/header sticky top-0 sm:px-4 sm:pt-2.5 lg:px-6 xl:px-7',
        fixed &&
          "sm:before:pointer-events-none sm:before:absolute sm:before:inset-x-0 sm:before:top-0 sm:before:h-5 sm:before:bg-[linear-gradient(180deg,var(--background)_0%,var(--background)_55%,transparent_100%)] sm:before:content-['']"
      )}
      {...props}
    >
      <div
        className={cn(
          'relative flex h-14 min-w-0 items-center gap-2 px-3 pt-[env(safe-area-inset-top)] sm:mx-auto sm:h-14 sm:w-full sm:max-w-[96rem] sm:gap-3 sm:rounded-2xl sm:border sm:px-3.5 sm:pt-0',
          className
        )}
      >
        <SidebarTrigger
          variant='outline'
          className='size-9 shrink-0 rounded-xl'
        />
        <Separator
          orientation='vertical'
          className='h-5 shrink-0 bg-[var(--glass-divider)]'
        />
        {children}
      </div>
    </header>
  )
}

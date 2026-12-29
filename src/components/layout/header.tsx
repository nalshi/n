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
        'relative z-40 h-14 w-auto sm:h-15',
        fixed &&
          'header-fixed peer/header sticky top-0 sm:top-2.5 sm:mx-3 sm:mt-0.5 sm:rounded-2xl sm:border',
        className
      )}
      {...props}
    >
      <div className='flex h-full min-w-0 items-center gap-2 px-3 pt-[env(safe-area-inset-top)] sm:gap-3 sm:px-4 sm:pt-0 lg:px-5'>
        <SidebarTrigger
          variant='outline'
          className='size-9 shrink-0 rounded-xl sm:size-10'
        />
        <Separator
          orientation='vertical'
          className='h-5 shrink-0 bg-[var(--glass-divider)] sm:h-6'
        />
        {children}
      </div>
    </header>
  )
}

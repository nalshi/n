import { SearchIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSearch } from '@/context/search-provider'
import { Button } from './ui/button'

export function Search({
  className = '',
  placeholder = 'ابحث عن صفحة أو إعداد',
  ...props
}: React.ComponentProps<'button'> & { placeholder?: string }) {
  const { setOpen } = useSearch()
  return (
    <Button
      {...props}
      variant='outline'
      className={cn(
        'glass-input group relative h-9 w-full min-w-0 flex-1 justify-start rounded-xl text-sm font-normal text-muted-foreground shadow-none hover:bg-[var(--glass-bg-tile-hover)] sm:h-10 sm:w-40 sm:pe-12 md:flex-none lg:w-52 xl:w-64',
        className
      )}
      aria-keyshortcuts='Meta+K Control+K'
      onClick={() => setOpen(true)}
    >
      <SearchIcon
        aria-hidden='true'
        className='absolute inset-s-2.5 top-1/2 -translate-y-1/2 opacity-75'
        size={16}
      />
      <span className='ms-5 min-w-0 truncate'>{placeholder}</span>
      <kbd className='pointer-events-none absolute inset-e-2 top-1/2 hidden h-5 -translate-y-1/2 items-center gap-1 rounded-md border border-[var(--glass-border-outer)] bg-[var(--glass-bg-tile)] px-1.5 font-mono text-[10px] font-medium opacity-100 select-none sm:flex'>
        <span className='text-xs'>⌘</span>K
      </kbd>
    </Button>
  )
}

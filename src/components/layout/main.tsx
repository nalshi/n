import { cn } from '@/lib/utils'

type MainProps = React.HTMLAttributes<HTMLElement> & {
  fixed?: boolean
  fluid?: boolean
  ref?: React.Ref<HTMLElement>
}

export function Main({ fixed, className, fluid, ...props }: MainProps) {
  return (
    <main
      data-layout={fixed ? 'fixed' : 'auto'}
      className={cn(
        'min-w-0 px-3 pt-4 pb-[max(4.75rem,calc(env(safe-area-inset-bottom)+4rem))] sm:px-4 sm:pt-5 sm:pb-16 lg:px-6 lg:pt-6 xl:px-7',

        // If layout is fixed, make the main container flex and grow
        fixed && 'flex grow flex-col overflow-hidden',

        // If layout is not fluid, set a comfortable ultrawide max-width
        !fluid &&
          '@7xl/content:mx-auto @7xl/content:w-full @7xl/content:max-w-[96rem]',
        className
      )}
      {...props}
    />
  )
}

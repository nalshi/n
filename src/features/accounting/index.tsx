import { Link } from '@tanstack/react-router'
import { Clock3, Store, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Main } from '@/components/layout/main'
import {
  MerchantPageHeading,
  MerchantWorkspaceHeader,
} from '@/components/layout/merchant-workspace'

export function Accounting() {
  return (
    <>
      <MerchantWorkspaceHeader />
      <Main className='space-y-5 p-3 sm:p-5 lg:p-6'>
        <MerchantPageHeading
          section={{ title: 'الرئيسية', url: '/' }}
          title='النظام المحاسبي'
          description='تم إغلاق هذا القسم مؤقتًا وسيتم إتاحته قريبًا.'
        />

        <Card className='mx-auto max-w-xl border-dashed text-center'>
          <CardHeader className='items-center gap-3 pb-3'>
            <div className='grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary'>
              <Clock3 className='size-7' />
            </div>
            <span className='inline-flex rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300'>
              قريبًا
            </span>
            <CardTitle className='text-2xl'>خيار المحاسبة مغلق حاليًا</CardTitle>
            <CardDescription className='max-w-md leading-6'>
              نعمل حاليًا على استخدام نظام التحصيل النقدي والتسويات وإدارة المحلات والطلبات بشكل مباشر ومبسط دون الاعتماد على قسم المحاسبة القديم.
            </CardDescription>
          </CardHeader>
          <CardContent className='flex flex-wrap items-center justify-center gap-3 pt-2'>
            <Button asChild>
              <Link to='/collections' search={{ tab: 'orders' }}>
                <Wallet className='size-4' /> الطلبات والتحصيل النقدي
              </Link>
            </Button>
            <Button asChild variant='outline'>
              <Link to='/collections' search={{ tab: 'stores' }}>
                <Store className='size-4' /> إدارة المحلات
              </Link>
            </Button>
          </CardContent>
        </Card>
      </Main>
    </>
  )
}

export default Accounting

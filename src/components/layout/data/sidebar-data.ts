import {
  BarChart3,
  Boxes,
  Building2,
  Calculator,
  CirclePlus,
  Clock3,
  History,
  LayoutDashboard,
  List,
  Package,
  Palette,
  Receipt,
  Scale,
  Settings,
  ShoppingBag,
  Store,
  Wallet,
} from 'lucide-react'
import { type SidebarData } from '../types'

export const sidebarData: SidebarData = {
  user: {
    name: 'التاجر',
    email: 'مساحة التاجر',
  },
  navGroups: [
    {
      title: 'إدارة المتجر',
      items: [
        {
          title: 'الرئيسية',
          url: '/',
          icon: LayoutDashboard,
        },
        {
          title: 'المنتجات',
          icon: Package,
          items: [
            {
              title: 'قائمة المنتجات',
              url: '/products',
              icon: List,
            },
            {
              title: 'المخزون والفئات',
              url: '/products?tab=inventory',
              icon: Boxes,
            },
            {
              title: 'إضافة منتج',
              url: '/products?create=true',
              icon: CirclePlus,
            },
          ],
        },
        {
          title: 'الطلبات',
          icon: ShoppingBag,
          items: [
            {
              title: 'الطلبات النشطة',
              url: '/orders',
              icon: Clock3,
            },
            {
              title: 'الطلبات السابقة',
              url: '/previous-orders',
              icon: History,
            },
          ],
        },
        {
          title: 'الإعدادات',
          icon: Settings,
          items: [
            {
              title: 'قوالب المتجر',
              url: '/storefront',
              icon: Palette,
            },
            {
              title: 'إعدادات المتجر',
              url: '/store-settings',
              icon: Store,
            },
          ],
        },
      ],
    },
    {
      title: 'المحلات والتحصيل والتسويات',
      items: [
        {
          title: 'إدارة المحلات والمواقع',
          url: '/collections?tab=stores',
          icon: Store,
        },
        {
          title: 'الطلبات السهلة ودورة التحصيل',
          url: '/collections?tab=orders',
          icon: ShoppingBag,
        },
        {
          title: 'التحصيل النقدي',
          url: '/collections?tab=cash-collection',
          icon: Wallet,
        },
        {
          title: 'الحساب المالي للمحلات',
          url: '/collections?tab=store-accounts',
          icon: Building2,
        },
        {
          title: 'التسويات المالية',
          url: '/collections?tab=settlements',
          icon: Receipt,
        },
        {
          title: 'تسعير وحقوق المنتجات',
          url: '/collections?tab=products-terms',
          icon: Scale,
        },
        {
          title: 'التقارير والتنبيهات',
          url: '/collections',
          icon: BarChart3,
        },
        {
          title: 'المرتجعات وسجل التدقيق',
          url: '/collections?tab=audit',
          icon: History,
        },
      ],
    },
    {
      title: 'قريبًا',
      items: [
        {
          title: 'النظام المحاسبي',
          url: '/accounting',
          icon: Calculator,
          badge: 'قريبًا',
        },
      ],
    },
  ],
}

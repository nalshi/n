import { useLayout } from '@/context/layout-provider'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from '@/components/ui/sidebar'
import { AppTitle } from './app-title'
import { sidebarData } from './data/sidebar-data'
import { MerchantAccountSwitcher } from './merchant-account-switcher'
import { NavGroup } from './nav-group'

export function AppSidebar({ inert = false }: { inert?: boolean }) {
  const { collapsible, variant } = useLayout()
  return (
    <Sidebar
      collapsible={collapsible}
      variant={variant}
      inert={inert}
      aria-hidden={inert}
    >
      <SidebarHeader className='border-b border-[var(--glass-divider)] px-3.5 py-3 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-0'>
        <AppTitle />
      </SidebarHeader>
      <SidebarContent className='px-2 py-2.5 group-data-[collapsible=icon]:px-0'>
        {sidebarData.navGroups.map((props) => (
          <NavGroup key={props.title} {...props} />
        ))}
      </SidebarContent>
      <SidebarFooter className='border-t border-[var(--glass-divider)] px-2.5 py-2.5 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-0'>
        <MerchantAccountSwitcher placement='sidebar' />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}

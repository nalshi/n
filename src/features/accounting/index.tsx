/* eslint-disable react-refresh/only-export-components */
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from '@tanstack/react-router'
import { AccountingLayout } from './AccountingLayout'
import { type AccountingTabId } from './accounting-tabs'
import { DashboardView } from './DashboardView'
import { AccountsView } from './AccountsView'
import { JournalEntriesView } from './JournalEntriesView'
import { GeneralLedgerView } from './GeneralLedgerView'
import { TrialBalanceView } from './TrialBalanceView'
import { SalesView } from './SalesView'
import { PurchasesView } from './PurchasesView'
import { CustomersView } from './CustomersView'
import { SuppliersView } from './SuppliersView'
import { CashView } from './CashView'
import { BanksView } from './BanksView'
import { InventoryView } from './InventoryView'
import { ExpensesView } from './ExpensesView'
import { ReportsView } from './ReportsView'
import { SettingsView } from './SettingsView'

function getInitialTab(): AccountingTabId {
  if (typeof window === 'undefined') return 'dashboard'
  const params = new URLSearchParams(window.location.search)
  const tab = params.get('tab') as AccountingTabId | null
  return isValidAccountingTab(tab) ? tab : 'dashboard'
}

function isValidAccountingTab(tab: string | null): tab is AccountingTabId {
  if (!tab) return false
  const validTabs: AccountingTabId[] = [
    'dashboard',
    'accounts',
    'journal-entries',
    'general-ledger',
    'trial-balance',
    'sales',
    'purchases',
    'customers',
    'suppliers',
    'cash',
    'banks',
    'inventory',
    'expenses',
    'reports',
    'settings',
  ]
  return validTabs.includes(tab as AccountingTabId)
}

export function Accounting() {
  const [activeTab, setActiveTab] = useState<AccountingTabId>(getInitialTab)
  const locationHref = useLocation({ select: (location) => location.href })
  const navigate = useNavigate()

  // Keep the active accounting section synchronized with sidebar links,
  // browser history, and direct URLs.
  useEffect(() => {
    const queryIndex = locationHref.indexOf('?')
    const search = queryIndex >= 0 ? locationHref.slice(queryIndex) : ''
    const tab = new URLSearchParams(search).get('tab')
    setActiveTab(isValidAccountingTab(tab) ? tab : 'dashboard')
  }, [locationHref])

  function handleTabChange(tab: AccountingTabId) {
    setActiveTab(tab)
    void navigate({
      to: '/accounting',
      search: tab === 'dashboard' ? {} : { tab },
    })
  }

  function renderActiveView() {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardView onNavigate={handleTabChange} />
      case 'accounts':
        return <AccountsView />
      case 'journal-entries':
        return <JournalEntriesView />
      case 'general-ledger':
        return <GeneralLedgerView />
      case 'trial-balance':
        return <TrialBalanceView />
      case 'sales':
        return <SalesView />
      case 'purchases':
        return <PurchasesView />
      case 'customers':
        return <CustomersView />
      case 'suppliers':
        return <SuppliersView />
      case 'cash':
        return <CashView />
      case 'banks':
        return <BanksView />
      case 'inventory':
        return <InventoryView />
      case 'expenses':
        return <ExpensesView />
      case 'reports':
        return <ReportsView />
      case 'settings':
        return <SettingsView />
      default:
        return <DashboardView onNavigate={handleTabChange} />
    }
  }

  return (
    <AccountingLayout activeTab={activeTab} onTabChange={handleTabChange}>
      {renderActiveView()}
    </AccountingLayout>
  )
}

export { AccountingLayout } from './AccountingLayout'
export { ACCOUNTING_NAV_TABS, type AccountingTabId } from './accounting-tabs'
export { DashboardView } from './DashboardView'
export { AccountsView } from './AccountsView'
export { JournalEntriesView } from './JournalEntriesView'
export { GeneralLedgerView } from './GeneralLedgerView'
export { TrialBalanceView } from './TrialBalanceView'
export { SalesView } from './SalesView'
export { PurchasesView } from './PurchasesView'
export { CustomersView } from './CustomersView'
export { SuppliersView } from './SuppliersView'
export { CashView } from './CashView'
export { BanksView } from './BanksView'
export { InventoryView } from './InventoryView'
export { ExpensesView } from './ExpensesView'
export { ReportsView } from './ReportsView'
export { SettingsView } from './SettingsView'
export { accountingQueryKeys } from './accounting-data'
export default Accounting

import { authApiRequest } from '@/lib/auth-api'
import type { ApiResult } from '@/lib/merchant-api'

export type CollectionTabId =
  | 'stores'
  | 'reports'
  | 'orders'
  | 'cash-collection'
  | 'store-accounts'
  | 'settlements'
  | 'products-terms'
  | 'audit'

export type WorkflowStatus =
  | 'new_order'
  | 'awaiting_store_dispatch'
  | 'dispatched_to_store'
  | 'awaiting_store_confirmation'
  | 'accepted_by_store'
  | 'rejected_by_store'
  | 'preparing'
  | 'assigned_to_courier'
  | 'out_for_delivery'
  | 'delivered_and_collected'
  | 'awaiting_collection_confirmation'
  | 'financially_completed'
  | 'settled_with_nalsh'
  | 'cancelled'
  | 'returned'
  | 'under_financial_review'

export type CollectionStatus =
  | 'not_collected'
  | 'pending_collection'
  | 'collected_full'
  | 'collected_partial'
  | 'not_delivered'
  | 'customer_rejected'
  | 'under_review'

export type SettlementCycle =
  | 'daily'
  | 'weekly'
  | 'biweekly'
  | 'monthly'
  | 'custom'

export const WORKFLOW_STATUS_META: Record<
  string,
  { label: string; className: string }
> = {
  new_order: {
    label: 'طلب جديد',
    className: 'bg-slate-500/10 text-slate-700 dark:text-slate-300',
  },
  awaiting_store_dispatch: {
    label: 'بانتظار إرسال الطلب للمحل',
    className: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  },
  dispatched_to_store: {
    label: 'تم إرسال الطلب للمحل',
    className: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
  },
  awaiting_store_confirmation: {
    label: 'بانتظار تأكيد المحل',
    className: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  },
  accepted_by_store: {
    label: 'تم قبول الطلب',
    className: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
  rejected_by_store: {
    label: 'تم رفض الطلب',
    className: 'bg-destructive/10 text-destructive',
  },
  preparing: {
    label: 'قيد التجهيز',
    className: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
  },
  assigned_to_courier: {
    label: 'تم إسناده للمندوب',
    className: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
  },
  out_for_delivery: {
    label: 'خرج للتوصيل',
    className: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
  },
  delivered_and_collected: {
    label: 'تم التسليم والتحصيل',
    className: 'bg-teal-500/10 text-teal-700 dark:text-teal-300',
  },
  awaiting_collection_confirmation: {
    label: 'بانتظار تأكيد التحصيل',
    className: 'bg-orange-500/10 text-orange-700 dark:text-orange-300',
  },
  financially_completed: {
    label: 'مكتمل ماليًا من ناحية الطلب',
    className: 'bg-emerald-600/15 text-emerald-800 dark:text-emerald-300',
  },
  settled_with_nalsh: {
    label: 'تمت تسوية حصة نالش',
    className: 'bg-emerald-700/20 text-emerald-900 dark:text-emerald-200',
  },
  cancelled: {
    label: 'ملغي',
    className: 'bg-destructive/10 text-destructive',
  },
  returned: {
    label: 'مرتجع',
    className: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
  },
  under_financial_review: {
    label: 'قيد المراجعة المالية',
    className: 'bg-yellow-500/15 text-yellow-800 dark:text-yellow-300',
  },
}

export const COLLECTION_STATUS_META: Record<
  string,
  { label: string; className: string }
> = {
  not_collected: {
    label: 'لم يتم التحصيل',
    className: 'bg-muted text-muted-foreground',
  },
  pending_collection: {
    label: 'بانتظار التحصيل',
    className: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  },
  collected_full: {
    label: 'تم التحصيل بالكامل',
    className: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
  collected_partial: {
    label: 'تم التحصيل جزئيًا',
    className: 'bg-orange-500/15 text-orange-800 dark:text-orange-300',
  },
  not_delivered: {
    label: 'لم يتم التسليم',
    className: 'bg-slate-500/15 text-slate-700 dark:text-slate-300',
  },
  customer_rejected: {
    label: 'رفض العميل الاستلام',
    className: 'bg-destructive/10 text-destructive',
  },
  under_review: {
    label: 'قيد المراجعة',
    className: 'bg-yellow-500/15 text-yellow-800 dark:text-yellow-300',
  },
}

export const SETTLEMENT_STATUS_LABELS: Record<string, string> = {
  unsettled: 'غير مسوّى',
  partially_settled: 'مسوّى جزئيًا',
  settled: 'مسوّى بالكامل',
  reversed: 'معكوس (مرتجع)',
  not_applicable: 'لا ينطبق',
}

export const SETTLEMENT_CYCLE_LABELS: Record<string, string> = {
  daily: 'يوميًا',
  weekly: 'أسبوعيًا',
  biweekly: 'كل أسبوعين',
  monthly: 'شهريًا',
  custom: 'مواعيد مخصصة',
}

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: 'نقدًا',
  bank_transfer: 'تحويل بنكي',
  remittance: 'حوالة مالية',
  wallet: 'محفظة إلكترونية',
  cheque: 'شيك',
  mixed: 'مختلط',
  other: 'أخرى',
}

export const BENEFICIARY_LABELS: Record<string, string> = {
  courier: 'المندوب / جهة التوصيل',
  store: 'المحل',
  nalsh: 'نالش',
}

export const DISCOUNT_BEARER_LABELS: Record<string, string> = {
  store: 'المحل',
  nalsh: 'نالش',
  shared: 'مشترك بين نالش والمحل',
}

export type FinancialOrderItem = {
  product_id: string
  product_name: string
  size_info?: string | null
  quantity: number
  unit_customer_price_minor: number
  unit_store_payout_minor?: number
  unit_nalsh_margin_minor?: number
  line_revenue_minor?: number
  line_store_payout_minor?: number
  line_discount_minor?: number
  line_customer_total_minor?: number
}

export type FinancialOrder = {
  order_id: string
  order_group_id?: string | null
  store_id: string
  store_name?: string | null
  store_phone?: string | null
  customer_name?: string | null
  customer_phone?: string | null
  delivery_address?: string | null
  notes?: string | null
  delivery_agent_id?: string | null
  delivery_agent_name?: string | null
  currency: string
  workflow_status: string
  workflow_status_label?: string
  collection_status: string
  collection_status_label?: string
  settlement_status?: string
  products_revenue_minor?: number
  store_entitlement_minor?: number
  discount_total_minor?: number
  discount_nalsh_minor?: number
  discount_store_minor?: number
  delivery_fee_minor: number
  delivery_fee_beneficiary: string
  delivery_is_nalsh_profit?: number
  extra_fees_minor?: number
  nalsh_entitlement_minor?: number
  expected_nalsh_profit_minor?: number
  customer_payable_minor: number
  collected_total_minor: number
  settled_minor?: number
  refunded_minor?: number
  revenue_recognized?: number
  dispatch_message?: string
  items: FinancialOrderItem[]
  created_at: number
  updated_at: number
}

export type CollectionRecord = {
  id: string
  order_id: string
  store_id?: string
  store_name?: string | null
  customer_name?: string | null
  workflow_status?: string
  delivery_agent_id?: string | null
  delivery_agent_name?: string | null
  required_amount_minor: number
  collected_amount_minor: number
  discrepancy_minor: number
  currency: string
  payment_method: string
  collection_status: string
  collected_at?: number | null
  courier_notes?: string | null
  proof_url?: string | null
  verification_status: string
  flag_reason?: string | null
  recorded_by?: string
  recorded_role?: string
  created_at?: number
}

export type StoreFinancialAccount = {
  store_id: string
  store_name?: string | null
  store_phone?: string | null
  store_username?: string | null
  currency: string
  completed_orders_total_minor: number
  collected_from_customers_minor: number
  total_store_entitlement_minor: number
  total_nalsh_entitlement_minor: number
  total_delivery_fees_minor: number
  total_settlements_received_minor: number
  total_adjustments_minor: number
  total_refunds_nalsh_delta_minor: number
  balance_due_to_nalsh_minor: number
  prepaid_credit_minor: number
  overdue_amount_minor: number
  last_settlement_at?: number | null
  orders_suspended?: number
  suspension_reason?: string | null
  credit_limit_minor?: number
  warning_threshold_bps?: number
  auto_suspend_on_exceed?: number
  is_suspended?: number
  credit_limit_warning?: boolean
  credit_limit_exceeded?: boolean
  settlement_cycle?: string
  custom_interval_days?: number | null
  reminder_days_before?: number
  next_due_date?: string
  is_overdue?: boolean
}

export type StoreSettlement = {
  id: string
  settlement_number: string
  store_id: string
  store_name?: string | null
  amount_minor: number
  currency: string
  payment_method: string
  transfer_reference?: string | null
  receipt_url?: string | null
  settled_at: number
  effective_date: string
  recorded_by: string
  recorded_role: string
  notes?: string | null
  balance_before_minor: number
  balance_after_minor: number
  prepaid_after_minor: number
  carried_forward_minor: number
  allocation_mode: string
}

export type FinancialAlert = {
  id: string
  type: string
  severity: 'high' | 'medium' | 'low'
  store_id?: string
  store_name?: string
  order_id?: string
  title: string
  message: string
  amount_minor?: number
  currency?: string
}

export type FinancialReportsSummary = {
  total_orders: number
  total_sales_minor: number
  total_collected_minor: number
  total_stores_entitlement_minor: number
  total_nalsh_product_profit_minor: number
  total_nalsh_entitlement_minor: number
  total_delivery_fees_minor: number
  total_unpaid_nalsh_minor: number
  total_prepaid_credit_minor: number
  total_settlements_minor: number
  total_overdue_minor: number
  unsettled_orders_nalsh_minor: number
  collected_orders_count: number
  uncollected_orders_count: number
  discrepancy_orders_count: number
  alerts_count: number
  currency: string
}

export type StoreStatement = {
  store_id: string
  store_name: string
  currency: string
  from_date: string
  to_date: string
  opening_carried_forward_minor: number
  total_charges_minor: number
  total_payments_minor: number
  closing_balance_minor: number
  movements: Array<{
    id: string
    entry_number: string
    order_id?: string | null
    settlement_id?: string | null
    entry_type: string
    description: string
    effective_date: string
    charge_minor: number
    payment_minor: number
    running_balance_minor: number
  }>
}

export type ProductFinancialTermRow = {
  product_id: string
  store_id: string
  store_name?: string | null
  product_name: string
  currency: string
  customer_price_minor: number
  store_payout_minor: number
  nalsh_margin_minor: number
  delivery_fee_minor: number
  delivery_fee_beneficiary: string
  delivery_is_nalsh_profit: number
  default_discount_minor: number
  discount_bearer: string
  nalsh_discount_share_bps: number
  expected_profit_minor: number
  configured: boolean
}

export type FinancialAdjustment = {
  id: string
  adjustment_number: string
  store_id: string
  store_name?: string | null
  order_id?: string | null
  adjustment_type: string
  amount_minor: number
  signed_delta_minor: number
  currency: string
  reason: string
  approved_by: string
  effective_date: string
  created_at: number
}

export type FinancialRefund = {
  id: string
  refund_number: string
  order_id: string
  store_id: string
  store_name?: string | null
  refund_amount_minor: number
  nalsh_adjustment_minor: number
  store_adjustment_minor: number
  cost_bearer: string
  reason: string
  currency: string
  effective_date: string
  created_at: number
}

export type CollectionAuditLog = {
  id: string
  store_id?: string | null
  order_id?: string | null
  entity_type: string
  entity_id: string
  action: string
  actor_user_id: string
  actor_role: string
  reason?: string | null
  created_at: number
}

export type DeliveryAgentOption = {
  id: string
  name: string
  phone: string
}

export function currencyDigits(currency = 'YER') {
  try {
    return (
      new Intl.NumberFormat('en', {
        style: 'currency',
        currency: currency.toUpperCase(),
      }).resolvedOptions().maximumFractionDigits ?? 0
    )
  } catch {
    return 0
  }
}

export function formatMoneyMinor(amount: number | undefined | null, currency = 'YER') {
  const safe = Number(amount || 0)
  const digits = currencyDigits(currency)
  const value = safe / 10 ** digits
  return `${value.toLocaleString('ar-YE', {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  })} ${currency === 'YER' ? 'ريال' : currency}`
}

export function parseMoneyInputToMinor(input: string, currency = 'YER') {
  const clean = input.trim().replace(/,/g, '')
  const parsed = Number(clean)
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new Error('أدخل مبلغًا رقميًا صحيحًا غير سالب.')
  }
  const factor = 10 ** currencyDigits(currency)
  return Math.round(parsed * factor)
}

export function formatDateTime(ts: number | string | null | undefined) {
  if (!ts) return 'غير محدد'
  const date = new Date(ts)
  if (Number.isNaN(date.getTime())) return 'غير محدد'
  return date.toLocaleString('ar-YE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

export function makeIdempotencyKey(prefix: string) {
  const token =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 12)
      : Math.random().toString(36).slice(2, 12)
  return `${prefix}-${token}`
}

async function callCollectionApi<T>(
  action: string,
  payload: Record<string, unknown> = {}
): Promise<ApiResult & { data: T }> {
  const result = await authApiRequest(action, payload)
  if (result.status !== 'success' && result.status !== 'ok') {
    throw new Error(result.message || 'فشل تنفيذ العملية المالية.')
  }
  return result as ApiResult & { data: T }
}

export const collectionsQueryKey = (scope: string, ...parts: unknown[]) =>
  ['nalsh-collections', scope, ...parts] as const

export async function fetchFinancialReports(filters: Record<string, unknown> = {}) {
  const res = await callCollectionApi<FinancialReportsSummary>('get_financial_reports_dashboard', filters)
  return res.data
}

export async function fetchFinancialAlerts(storeId?: string) {
  const res = await callCollectionApi<FinancialAlert[]>('get_financial_alerts', storeId ? { store_id: storeId } : {})
  return res.data
}

export async function fetchFinancialOrders(filters: Record<string, unknown> = {}) {
  const res = await callCollectionApi<FinancialOrder[]>('list_financial_orders', filters)
  return res.data
}

export async function fetchFinancialOrderDetail(orderId: string) {
  const res = await callCollectionApi<{
    order: FinancialOrder
    collections: CollectionRecord[]
    dispatch_logs?: Array<{
      id: string
      event_type: string
      channel?: string
      reason?: string
      actor_user_id: string
      created_at: number
    }>
    refunds?: FinancialRefund[]
    settlement_allocations?: Array<{
      id: string
      settlement_number: string
      allocated_minor: number
      settled_at: number
      payment_method: string
    }>
  }>('get_financial_order_detail', { order_id: orderId })
  return res.data
}

export async function createManualFinancialOrderApi(payload: Record<string, unknown>) {
  return callCollectionApi<FinancialOrder>('create_manual_financial_order', payload)
}

export async function syncExistingOrdersApi() {
  return callCollectionApi<{ synced_count: number }>('sync_existing_orders_to_finance', {})
}

export async function updateOrderWorkflowApi(orderId: string, workflowStatus: string, reason?: string) {
  return callCollectionApi<FinancialOrder>('update_order_workflow_status', {
    order_id: orderId,
    workflow_status: workflowStatus,
    ...(reason ? { reason } : {}),
  })
}

export async function assignOrderCourierApi(orderId: string, deliveryAgentId: string, deliveryAgentName?: string) {
  return callCollectionApi<FinancialOrder>('assign_order_courier', {
    order_id: orderId,
    delivery_agent_id: deliveryAgentId,
    ...(deliveryAgentName ? { delivery_agent_name: deliveryAgentName } : {}),
  })
}

export async function logOrderDispatchApi(payload: {
  order_id: string
  event_type: string
  channel?: string
  message_text?: string
  reason?: string
}) {
  return callCollectionApi<FinancialOrder>('log_order_dispatch_event', payload)
}

export async function cancelFinancialOrderApi(orderId: string, reason: string) {
  return callCollectionApi<FinancialOrder>('cancel_financial_order', {
    order_id: orderId,
    reason,
  })
}

export async function recordCashCollectionApi(payload: Record<string, unknown>) {
  return callCollectionApi<{ collection: CollectionRecord; order: FinancialOrder }>(
    'record_cash_collection',
    payload
  )
}

export async function verifyCashCollectionApi(collectionId: string, decision: 'approve' | 'flag', reason?: string) {
  return callCollectionApi<{ account?: StoreFinancialAccount }>('verify_cash_collection', {
    collection_id: collectionId,
    decision,
    ...(reason ? { reason } : {}),
  })
}

export async function fetchCashCollections(filters: Record<string, unknown> = {}) {
  const res = await callCollectionApi<CollectionRecord[]>('list_cash_collections', filters)
  return res.data
}

export async function fetchStoreFinancialAccounts(storeId?: string) {
  const res = await callCollectionApi<StoreFinancialAccount[]>(
    'list_store_financial_accounts',
    storeId ? { store_id: storeId } : {}
  )
  return res.data
}

export async function fetchStoreFinancialAccount(storeId: string) {
  const res = await callCollectionApi<{
    account: StoreFinancialAccount
    credit_limit: {
      credit_limit_minor: number
      warning_threshold_bps: number
      auto_suspend_on_exceed: number
      is_suspended: number
      suspension_reason?: string | null
    }
    schedule: {
      cycle: SettlementCycle
      custom_interval_days?: number | null
      reminder_days_before: number
      next_due_date: string
      is_active: number
    }
    orders: FinancialOrder[]
    settlements: StoreSettlement[]
    refunds: FinancialRefund[]
    adjustments: FinancialAdjustment[]
  }>('get_store_financial_account', { store_id: storeId })
  return res.data
}

export async function fetchStoreStatement(storeId: string, fromDate: string, toDate: string) {
  const res = await callCollectionApi<StoreStatement>('get_store_statement', {
    store_id: storeId,
    from_date: fromDate,
    to_date: toDate,
  })
  return res.data
}

export async function fetchStoreSettlements(filters: Record<string, unknown> = {}) {
  const res = await callCollectionApi<StoreSettlement[]>('list_store_settlements', filters)
  return res.data
}

export async function recordStoreSettlementApi(payload: Record<string, unknown>) {
  return callCollectionApi<{ settlement: StoreSettlement; account: StoreFinancialAccount }>(
    'record_store_settlement',
    payload
  )
}

export async function saveSettlementScheduleApi(payload: Record<string, unknown>) {
  return callCollectionApi('save_settlement_schedule', payload)
}

export async function saveStoreCreditLimitApi(payload: Record<string, unknown>) {
  return callCollectionApi('save_store_credit_limit', payload)
}

export async function recordFinancialAdjustmentApi(payload: Record<string, unknown>) {
  return callCollectionApi('record_financial_adjustment', payload)
}

export async function fetchFinancialAdjustments(storeId?: string) {
  const res = await callCollectionApi<FinancialAdjustment[]>(
    'list_financial_adjustments',
    storeId ? { store_id: storeId } : {}
  )
  return res.data
}

export async function recordOrderRefundApi(payload: Record<string, unknown>) {
  return callCollectionApi('record_order_refund', payload)
}

export async function fetchFinancialRefunds(storeId?: string) {
  const res = await callCollectionApi<FinancialRefund[]>(
    'list_financial_refunds',
    storeId ? { store_id: storeId } : {}
  )
  return res.data
}

export async function fetchProductsFinancialTerms(storeId?: string) {
  const res = await callCollectionApi<ProductFinancialTermRow[]>(
    'list_products_financial_terms',
    storeId ? { store_id: storeId } : {}
  )
  return res.data
}

export async function saveProductFinancialTermsApi(payload: Record<string, unknown>) {
  return callCollectionApi('save_product_financial_terms', payload)
}

export async function fetchCollectionAuditLogs(storeId?: string) {
  const res = await callCollectionApi<CollectionAuditLog[]>(
    'list_collection_audit_logs',
    storeId ? { store_id: storeId } : {}
  )
  return res.data
}

export async function fetchDeliveryAgents() {
  const res = await callCollectionApi<DeliveryAgentOption[]>('list_delivery_agents', {})
  return res.data
}

export type ManagedStore = {
  store_id: string
  username: string
  store_name: string
  phone: string
  whatsapp: string
  store_type: string
  address: string
  location_url: string
  lat: number | null
  lng: number | null
  notes: string
  currency: string
  balance_due_to_nalsh_minor: number
  total_settlements_received_minor: number
  settlement_cycle: string
  next_due_date: string | null
  credit_limit_minor: number
  is_suspended: number
  suspension_reason: string | null
  is_overdue: boolean
  total_orders: number
  active_orders: number
}

export async function fetchManagedStores(search?: string) {
  const res = await callCollectionApi<ManagedStore[]>(
    'list_managed_stores',
    search?.trim() ? { search: search.trim() } : {}
  )
  return res.data
}

export async function saveManagedStoreApi(payload: Record<string, unknown>) {
  return callCollectionApi<ManagedStore>('save_managed_store', payload)
}

function escapeHtml(value: unknown) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** Export Excel-compatible RTL UTF-8 spreadsheet (.xls) */
export function exportStatementToExcel(statement: StoreStatement) {
  const rowsHtml = statement.movements
    .map(
      (m) => `<tr>
        <td>${escapeHtml(m.effective_date)}</td>
        <td>${escapeHtml(m.entry_number)}</td>
        <td>${escapeHtml(m.order_id || m.settlement_id || '-')}</td>
        <td>${escapeHtml(m.description)}</td>
        <td>${m.charge_minor}</td>
        <td>${m.payment_minor}</td>
        <td>${m.running_balance_minor}</td>
      </tr>`
    )
    .join('')

  const html = `<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><style>
    table{border-collapse:collapse;width:100%;font-family:Arial,sans-serif}
    th,td{border:1px solid #cbd5e1;padding:6px;text-align:right}
    th{background:#f1f5f9;font-weight:bold}
  </style></head><body>
    <h2>كشف حساب مالي — ${escapeHtml(statement.store_name)}</h2>
    <p>الفترة: من ${escapeHtml(statement.from_date)} إلى ${escapeHtml(statement.to_date)} | العملة: ${escapeHtml(statement.currency)}</p>
    <p>الرصيد السابق المرحل: ${statement.opening_carried_forward_minor} | إجمالي المستحقات: ${statement.total_charges_minor} | إجمالي المسدد: ${statement.total_payments_minor} | الرصيد الختامي: ${statement.closing_balance_minor}</p>
    <table>
      <thead><tr><th>التاريخ</th><th>رقم القيد</th><th>المرجع</th><th>الوصف</th><th>مستحق لنالش (مدين)</th><th>مسدد من المحل (دائن)</th><th>الرصيد الجاري</th></tr></thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  </body></html>`

  const blob = new Blob(['\uFEFF', html], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `statement-${statement.store_id}-${statement.from_date}-to-${statement.to_date}.xls`
  link.click()
  URL.revokeObjectURL(url)
}

/** Open clean printable RTL statement window for saving as PDF */
export function exportStatementToPdf(statement: StoreStatement) {
  const popup = window.open('', '_blank', 'width=960,height=720')
  if (!popup) {
    throw new Error('يرجى السماح بفتح النوافذ المنبثقة لتصدير كشف الحساب بصيغة PDF.')
  }
  const rowsHtml = statement.movements.length
    ? statement.movements
        .map(
          (m) => `<tr>
            <td>${escapeHtml(m.effective_date)}</td>
            <td>${escapeHtml(m.entry_number)}</td>
            <td>${escapeHtml(m.order_id || m.settlement_id || '-')}</td>
            <td>${escapeHtml(m.description)}</td>
            <td>${escapeHtml(formatMoneyMinor(m.charge_minor, statement.currency))}</td>
            <td>${escapeHtml(formatMoneyMinor(m.payment_minor, statement.currency))}</td>
            <td><strong>${escapeHtml(formatMoneyMinor(m.running_balance_minor, statement.currency))}</strong></td>
          </tr>`
        )
        .join('')
    : '<tr><td colspan="7" style="text-align:center;color:#64748b;padding:18px">لا توجد حركات مالية ضمن هذه الفترة.</td></tr>'

  popup.document.write(`<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>كشف حساب - ${escapeHtml(statement.store_name)}</title><style>
    body{font-family:'IBM Plex Sans Arabic',Tahoma,Arial,sans-serif;padding:24px;color:#0f172a}
    .header{display:flex;justify-content:space-between;border-bottom:2px solid #0f172a;padding-bottom:12px;margin-bottom:18px}
    .summary{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:20px}
    .card{border:1px solid #cbd5e1;border-radius:8px;padding:10px}
    .card small{color:#475569;display:block;margin-bottom:4px}
    table{border-collapse:collapse;width:100%;font-size:13px}
    th,td{border:1px solid #cbd5e1;padding:8px;text-align:right}
    th{background:#f8fafc}
    @media print{.no-print{display:none}}
  </style></head><body>
    <div class="header">
      <div><h1 style="margin:0;font-size:20px">كشف حساب مالي — منصة نالش NALSH</h1><p style="margin:4px 0 0">المحل: <strong>${escapeHtml(statement.store_name)}</strong></p></div>
      <div style="text-align:left"><p style="margin:0">الفترة: ${escapeHtml(statement.from_date)} إلى ${escapeHtml(statement.to_date)}</p><button class="no-print" onclick="window.print()" style="margin-top:8px;padding:6px 14px;cursor:pointer">طباعة / حفظ PDF</button></div>
    </div>
    <div class="summary">
      <div class="card"><small>الرصيد السابق المرحل</small><strong>${escapeHtml(formatMoneyMinor(statement.opening_carried_forward_minor, statement.currency))}</strong></div>
      <div class="card"><small>إجمالي مستحقات نالش</small><strong>${escapeHtml(formatMoneyMinor(statement.total_charges_minor, statement.currency))}</strong></div>
      <div class="card"><small>إجمالي التسويات المستلمة</small><strong>${escapeHtml(formatMoneyMinor(statement.total_payments_minor, statement.currency))}</strong></div>
      <div class="card"><small>الرصيد الختامي المتبقي</small><strong>${escapeHtml(formatMoneyMinor(statement.closing_balance_minor, statement.currency))}</strong></div>
    </div>
    <table>
      <thead><tr><th>التاريخ</th><th>رقم القيد</th><th>المرجع</th><th>الوصف</th><th>مستحق لنالش</th><th>المسدد</th><th>الرصيد الجاري</th></tr></thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <script>window.addEventListener('load', () => setTimeout(() => window.print(), 250));</script>
  </body></html>`)
  popup.document.close()
}

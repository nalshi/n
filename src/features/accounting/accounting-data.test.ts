import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  amountToMinorUnits,
  fetchContactStatement,
  fetchContacts,
  fetchFiscalYears,
  fiscalYearDates,
  formatMinorUnits,
  localDateString,
  minorUnitsToDecimalString,
  parseAccountingSettings,
  summarizeAccountingOverview,
} from './accounting-data'

const { authApiRequest } = vi.hoisted(() => ({
  authApiRequest: vi.fn(),
}))

vi.mock('@/lib/auth-api', () => ({ authApiRequest }))

describe('accounting data helpers', () => {
  beforeEach(() => {
    authApiRequest.mockReset()
  })

  it('creates a complete fiscal year across calendar years', () => {
    expect(fiscalYearDates('2025-07')).toEqual({
      start_date: '2025-07-01',
      end_date: '2026-06-30',
    })
  })

  it('formats accounting dates in the local calendar instead of UTC', () => {
    expect(localDateString(new Date(2026, 10, 27, 0, 15))).toBe('2026-11-27')
  })

  it('converts money to minor units using the currency precision', () => {
    expect(amountToMinorUnits('12.34', 'USD')).toBe(1234)
    expect(amountToMinorUnits('12', 'JPY')).toBe(12)
    expect(amountToMinorUnits('12.5', 'KWD')).toBe(12500)
  })

  it('rejects invalid and over-precise amounts', () => {
    expect(() => amountToMinorUnits('0', 'USD')).toThrow('المبلغ خارج النطاق')
    expect(() => amountToMinorUnits('-1.00', 'USD')).toThrow(
      'أدخل مبلغًا موجبًا'
    )
    expect(() => amountToMinorUnits('1.001', 'USD')).toThrow(
      'تسمح العملة بحد أقصى 2 منازل عشرية'
    )
    expect(() => amountToMinorUnits('1', '??')).toThrow('رمز العملة غير صالح')
  })

  it('requires explicit boolean accounting policy values', () => {
    expect(
      parseAccountingSettings({
        country_code: null,
        functional_currency: null,
        timezone: null,
        fiscal_year_start_month: null,
        fiscal_year_start_day: null,
        accounting_start_date: null,
        tax_enabled: false,
        tax_settings: {},
        invoice_settings: {},
        inventory_costing_method: null,
        revenue_recognition_policy: null,
        policy_confirmed: false,
      }).policy_confirmed
    ).toBe(false)
    expect(() =>
      parseAccountingSettings({
        tax_enabled: 'false',
      })
    ).toThrow('حقل حالة الضرائب غير صالح')
  })

  it('formats amounts with the currency precision', () => {
    expect(formatMinorUnits(1234, 'USD')).toContain('١٢٫٣٤')
    expect(formatMinorUnits(12, 'JPY')).toContain('١٢')
  })

  it('exports minor units as exact spreadsheet-friendly major-unit values', () => {
    expect(minorUnitsToDecimalString(1234, 'USD')).toBe('12.34')
    expect(minorUnitsToDecimalString(-5, 'USD')).toBe('-0.05')
    expect(minorUnitsToDecimalString(12, 'JPY')).toBe('12')
    expect(minorUnitsToDecimalString(12345, 'KWD')).toBe('12.345')
    expect(() =>
      minorUnitsToDecimalString(Number.MAX_SAFE_INTEGER + 1)
    ).toThrow('المبلغ المخزن غير صالح.')
  })

  it('summarizes the accounting readiness state from actual records', () => {
    const summary = summarizeAccountingOverview({
      settings: {
        policy_confirmed: true,
        functional_currency: 'USD',
        accounting_start_date: '2026-01-01',
      },
      accounts: [{ id: 'a1' }, { id: 'a2' }],
      periods: [{ status: 'open' }, { status: 'open' }, { status: 'closed' }],
      journals: [
        { status: 'draft' },
        { status: 'posted' },
        { status: 'posted' },
      ],
    })

    expect(summary).toMatchObject({
      policy_confirmed: true,
      accounts_count: 2,
      open_periods: 2,
      closed_periods: 1,
      draft_journals: 1,
      posted_journals: 2,
      readiness_label: 'جاهز للتشغيل المحاسبي',
      needs_attention: 'هناك قيود مسودة تحتاج إلى مراجعة أو ترحيل.',
    })
  })

  it('validates and types contact statement data from the accounting API', async () => {
    authApiRequest.mockResolvedValueOnce({
      status: 'success',
      data: {
        contact: { name: 'عميل' },
        opening_balance_minor_units: 100,
        total_debit_minor_units: 50,
        total_credit_minor_units: 25,
        closing_balance_minor_units: 125,
        entries: [
          {
            entry_date: '2026-01-02',
            journal_number: 'JE-001',
            description: 'فاتورة بيع',
            debit_minor_units: 50,
            credit_minor_units: 0,
            running_balance_minor_units: 150,
          },
        ],
      },
    })

    await expect(fetchContactStatement('customer-1')).resolves.toMatchObject({
      contact: { name: 'عميل' },
      opening_balance_minor_units: 100,
      closing_balance_minor_units: 125,
      entries: [{ journal_number: 'JE-001', debit_minor_units: 50 }],
    })
    expect(authApiRequest).toHaveBeenCalledWith('get_contact_statement', {
      contact_id: 'customer-1',
      start_date: undefined,
      end_date: undefined,
    })
  })

  it('rejects malformed contact statement data instead of returning success-shaped defaults', async () => {
    authApiRequest.mockResolvedValueOnce({
      status: 'success',
      data: { entries: [] },
    })

    await expect(fetchContactStatement('customer-1')).rejects.toThrow(
      'حقل الرصيد الافتتاحي غير صالح.'
    )
  })

  it('parses valid contacts and passes filters to list_contacts', async () => {
    authApiRequest.mockResolvedValueOnce({
      status: 'success',
      data: [
        {
          id: 'c-1',
          type: 'customer',
          name: 'شركة النور',
          phone: '777000111',
          email: null,
          tax_number: null,
          address: 'صنعاء',
          opening_balance_minor_units: 5000,
          opening_balance_type: 'debit',
          is_active: true,
          live_balance_minor_units: 12000,
          total_debit_minor_units: 15000,
          total_credit_minor_units: 3000,
        },
      ],
    })

    const rows = await fetchContacts('customer', 'النور', true)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      id: 'c-1',
      type: 'customer',
      name: 'شركة النور',
      live_balance_minor_units: 12000,
    })
    expect(authApiRequest).toHaveBeenCalledWith('list_contacts', {
      type: 'customer',
      search: 'النور',
      include_inactive: true,
    })
  })

  it('rejects contacts with invalid type or opening balance type', async () => {
    authApiRequest.mockResolvedValueOnce({
      status: 'success',
      data: [
        {
          id: 'c-bad',
          type: 'partner',
          name: 'مختبر',
          opening_balance_minor_units: 0,
          opening_balance_type: 'debit',
          live_balance_minor_units: 0,
          total_debit_minor_units: 0,
          total_credit_minor_units: 0,
        },
      ],
    })

    await expect(fetchContacts()).rejects.toThrow('نوع جهة الاتصال غير صالح.')
  })

  it('validates and returns fiscal years from list_fiscal_years', async () => {
    authApiRequest.mockResolvedValueOnce({
      status: 'success',
      fiscal_years: [
        {
          id: 'fy-2026',
          name: 'السنة المالية 2026',
          start_date: '2026-01-01',
          end_date: '2026-12-31',
          total_periods: 12,
          open_periods: 12,
          closed_periods: 0,
          status: 'open',
          created_at: 1704067200000,
        },
      ],
    })

    const fiscalYears = await fetchFiscalYears()
    expect(fiscalYears).toEqual([
      expect.objectContaining({
        id: 'fy-2026',
        status: 'open',
        open_periods: 12,
      }),
    ])
    expect(authApiRequest).toHaveBeenCalledWith('list_fiscal_years', {})
  })

  it('rejects fiscal years with unexpected status values', async () => {
    authApiRequest.mockResolvedValueOnce({
      status: 'success',
      fiscal_years: [
        {
          id: 'fy-bad',
          name: '2025',
          start_date: '2025-01-01',
          end_date: '2025-12-31',
          total_periods: 12,
          open_periods: 0,
          closed_periods: 12,
          status: 'archived',
          created_at: 1704067200000,
        },
      ],
    })

    await expect(fetchFiscalYears()).rejects.toThrow(
      'حالة السنة المالية غير صالحة.'
    )
  })
})

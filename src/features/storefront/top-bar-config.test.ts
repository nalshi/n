import { describe, expect, it } from 'vitest'
import {
  getContrastRatio,
  getAnnouncementBarSettings,
  withAnnouncementBarSettings,
} from './top-bar-config'

describe('announcement bar settings', () => {
  it('calculates text contrast for custom announcement colors', () => {
    expect(getContrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21)
    expect(getContrastRatio('#777777', '#FFFFFF')).toBeLessThan(4.5)
  })

  it('reads supported design options and uses safe defaults for invalid values', () => {
    expect(
      getAnnouncementBarSettings({
        store_identity: {
          announcement_bar: {
            enabled: false,
            text: 'خصم اليوم',
            style: 'gradient',
            size: 'large',
            bg_color: '#123456',
            gradient_color: 'url(javascript:alert(1))',
          },
        },
      })
    ).toMatchObject({
      enabled: false,
      text: 'خصم اليوم',
      style: 'gradient',
      size: 'large',
      bg_color: '#123456',
      gradient_color: '#0891B2',
    })
  })

  it('updates the announcement without dropping other store identity settings', () => {
    const config = {
      store_identity: {
        store_name: 'متجري',
        announcement_bar: { text: 'قديم', legacy_option: 'keep' },
      },
    }

    const updated = withAnnouncementBarSettings(config, {
      ...getAnnouncementBarSettings(config),
      text: 'عرض جديد',
      style: 'outline',
    })

    expect(updated.store_identity).toMatchObject({
      store_name: 'متجري',
      announcement_bar: {
        text: 'عرض جديد',
        style: 'outline',
        legacy_option: 'keep',
      },
    })
  })
})

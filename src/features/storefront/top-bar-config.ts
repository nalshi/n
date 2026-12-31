export type AnnouncementBarStyle =
  | 'solid'
  | 'gradient'
  | 'soft'
  | 'outline'
  | 'glass'

export type AnnouncementBarSize = 'compact' | 'normal' | 'large'

export type AnnouncementBarSettings = {
  enabled: boolean
  text: string
  bg_color: string
  text_color: string
  gradient_color: string
  style: AnnouncementBarStyle
  size: AnnouncementBarSize
  show_icon: boolean
  dismissible: boolean
}

type ConfigRecord = Record<string, unknown>

const DEFAULT_SETTINGS: AnnouncementBarSettings = {
  enabled: true,
  text: '🎉 عروض حصرية وتوصيل سريع لكافة المناطق!',
  bg_color: '#4F46E5',
  text_color: '#FFFFFF',
  gradient_color: '#0891B2',
  style: 'solid',
  size: 'normal',
  show_icon: false,
  dismissible: false,
}

const STYLES: AnnouncementBarStyle[] = [
  'solid',
  'gradient',
  'soft',
  'outline',
  'glass',
]
const SIZES: AnnouncementBarSize[] = ['compact', 'normal', 'large']

function record(value: unknown): ConfigRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as ConfigRecord)
    : {}
}

function color(value: unknown, fallback: string): string {
  return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value)
    ? value
    : fallback
}

function relativeLuminance(value: string): number {
  const channels = value
    .slice(1)
    .match(/.{2}/g)
    ?.map((channel) => parseInt(channel, 16) / 255)
  if (!channels || channels.length !== 3) return 0
  const [red, green, blue] = channels.map((channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  )
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

export function getContrastRatio(foreground: string, background: string) {
  const foregroundLuminance = relativeLuminance(foreground)
  const backgroundLuminance = relativeLuminance(background)
  return (
    (Math.max(foregroundLuminance, backgroundLuminance) + 0.05) /
    (Math.min(foregroundLuminance, backgroundLuminance) + 0.05)
  )
}

export function getAnnouncementBarSettings(
  config: unknown
): AnnouncementBarSettings {
  const identity = record(record(config).store_identity)
  const saved = record(identity.announcement_bar)
  const style = saved.style
  const size = saved.size

  return {
    enabled:
      typeof saved.enabled === 'boolean'
        ? saved.enabled
        : DEFAULT_SETTINGS.enabled,
    text:
      typeof saved.text === 'string'
        ? saved.text.slice(0, 250)
        : DEFAULT_SETTINGS.text,
    bg_color: color(saved.bg_color, DEFAULT_SETTINGS.bg_color),
    text_color: color(saved.text_color, DEFAULT_SETTINGS.text_color),
    gradient_color: color(
      saved.gradient_color,
      DEFAULT_SETTINGS.gradient_color
    ),
    style:
      typeof style === 'string' &&
      STYLES.includes(style as AnnouncementBarStyle)
        ? (style as AnnouncementBarStyle)
        : DEFAULT_SETTINGS.style,
    size:
      typeof size === 'string' && SIZES.includes(size as AnnouncementBarSize)
        ? (size as AnnouncementBarSize)
        : DEFAULT_SETTINGS.size,
    show_icon:
      typeof saved.show_icon === 'boolean'
        ? saved.show_icon
        : DEFAULT_SETTINGS.show_icon,
    dismissible:
      typeof saved.dismissible === 'boolean'
        ? saved.dismissible
        : DEFAULT_SETTINGS.dismissible,
  }
}

export function withAnnouncementBarSettings(
  config: ConfigRecord,
  settings: AnnouncementBarSettings
): ConfigRecord {
  const identity = record(config.store_identity)
  const current = record(identity.announcement_bar)

  return {
    ...config,
    store_identity: {
      ...identity,
      announcement_bar: {
        ...current,
        ...settings,
      },
    },
  }
}

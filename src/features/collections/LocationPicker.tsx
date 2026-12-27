import { useState } from 'react'
import { Copy, Crosshair, ExternalLink, MapPin } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export type LocationValue = {
  address: string
  locationUrl: string
  lat: number | null
  lng: number | null
}

function parseCoordsFromInput(input: string): { lat: number; lng: number } | null {
  const match = input.match(/(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/)
  if (!match) return null
  const lat = Number(match[1])
  const lng = Number(match[2])
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null
  return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) }
}

function buildGoogleMapsUrl(lat: number, lng: number) {
  return `https://maps.google.com/?q=${lat},${lng}`
}

function buildOsmEmbedUrl(lat: number, lng: number) {
  const delta = 0.008
  const bbox = `${(lng - delta).toFixed(5)},${(lat - delta).toFixed(5)},${(lng + delta).toFixed(5)},${(lat + delta).toFixed(5)}`
  return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${lat},${lng}`
}

export function LocationPicker({
  value,
  onChange,
  label = 'تحديد الموقع على الخريطة',
}: {
  value: LocationValue
  onChange: (next: LocationValue) => void
  label?: string
}) {
  const [locating, setLocating] = useState(false)

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      toast.error('المتصفح لا يدعم تحديد الموقع الجغرافي (GPS).')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6))
        const lng = Number(pos.coords.longitude.toFixed(6))
        onChange({
          ...value,
          lat,
          lng,
          locationUrl: buildGoogleMapsUrl(lat, lng),
        })
        setLocating(false)
        toast.success('تم تحديد موقعك الحالي بنجاح!')
      },
      () => {
        setLocating(false)
        toast.error('تعذر الوصول للموقع. اسمح بصلاحية الموقع أو الصق رابط خرائط جوجل.')
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  const handleUrlChange = (raw: string) => {
    const parsed = parseCoordsFromInput(raw)
    if (parsed) {
      onChange({
        ...value,
        locationUrl: raw.trim().startsWith('http') ? raw.trim() : buildGoogleMapsUrl(parsed.lat, parsed.lng),
        lat: parsed.lat,
        lng: parsed.lng,
      })
    } else {
      onChange({ ...value, locationUrl: raw })
    }
  }

  const handleLatLngChange = (field: 'lat' | 'lng', raw: string) => {
    const num = raw.trim() === '' ? null : Number(raw)
    const nextLat = field === 'lat' ? (num !== null && Number.isFinite(num) ? num : null) : value.lat
    const nextLng = field === 'lng' ? (num !== null && Number.isFinite(num) ? num : null) : value.lng
    onChange({
      ...value,
      lat: nextLat,
      lng: nextLng,
      locationUrl:
        nextLat !== null && nextLng !== null && Math.abs(nextLat) <= 90 && Math.abs(nextLng) <= 180
          ? buildGoogleMapsUrl(Number(nextLat.toFixed(6)), Number(nextLng.toFixed(6)))
          : value.locationUrl,
    })
  }

  const handleSetSanaaCenter = () => {
    const lat = 15.3694
    const lng = 44.191
    onChange({
      ...value,
      lat,
      lng,
      locationUrl: buildGoogleMapsUrl(lat, lng),
    })
  }

  const hasCoords = value.lat !== null && value.lng !== null && Number.isFinite(value.lat) && Number.isFinite(value.lng)
  const mapsHref = hasCoords
    ? buildGoogleMapsUrl(value.lat as number, value.lng as number)
    : value.locationUrl && /^https?:\/\//i.test(value.locationUrl)
      ? value.locationUrl
      : ''

  return (
    <div className='space-y-2.5 rounded-xl border bg-muted/20 p-3'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <Label className='flex items-center gap-1.5 font-semibold'>
          <MapPin className='size-4 text-primary' />
          {label}
        </Label>
        <div className='flex flex-wrap gap-1.5'>
          <Button type='button' size='sm' variant='default' onClick={handleUseCurrentGps} disabled={locating}>
            <Crosshair className='size-3.5' />
            {locating ? 'جاري التحديد...' : 'موقعي الحالي (GPS)'}
          </Button>
          <Button type='button' size='sm' variant='outline' onClick={handleSetSanaaCenter}>
            صنعاء (المركز)
          </Button>
        </div>
      </div>

      <div className='grid gap-2'>
        <Input
          placeholder='العنوان النصي التفصيلي (مثال: شارع حدة، جولة المصباحي، بجانب...)'
          value={value.address}
          onChange={(e) => onChange({ ...value, address: e.target.value })}
        />
        <Input
          dir='ltr'
          placeholder='الصق رابط خرائط جوجل أو الإحداثيات مثل: 15.3694, 44.1910'
          value={value.locationUrl}
          onChange={(e) => handleUrlChange(e.target.value)}
        />
      </div>

      <div className='grid grid-cols-2 gap-2'>
        <div className='grid gap-1'>
          <Label className='text-[11px] text-muted-foreground'>خط العرض (Lat)</Label>
          <Input
            dir='ltr'
            type='number'
            step='any'
            placeholder='15.3694'
            value={value.lat ?? ''}
            onChange={(e) => handleLatLngChange('lat', e.target.value)}
          />
        </div>
        <div className='grid gap-1'>
          <Label className='text-[11px] text-muted-foreground'>خط الطول (Lng)</Label>
          <Input
            dir='ltr'
            type='number'
            step='any'
            placeholder='44.1910'
            value={value.lng ?? ''}
            onChange={(e) => handleLatLngChange('lng', e.target.value)}
          />
        </div>
      </div>

      {hasCoords && (
        <div className='space-y-2'>
          <div className='overflow-hidden rounded-lg border bg-background'>
            <iframe
              title='معاينة الموقع على الخريطة'
              src={buildOsmEmbedUrl(value.lat as number, value.lng as number)}
              className='h-44 w-full border-0'
              loading='lazy'
              referrerPolicy='no-referrer'
            />
          </div>
          <div className='flex flex-wrap gap-2'>
            {mapsHref && (
              <a
                href={mapsHref}
                target='_blank'
                rel='noreferrer'
                className='inline-flex h-8 items-center gap-1.5 rounded-md border bg-background px-3 text-xs font-medium text-primary hover:bg-accent'
              >
                <ExternalLink className='size-3.5' /> فتح في خرائط جوجل
              </a>
            )}
            <Button
              type='button'
              size='sm'
              variant='outline'
              onClick={() => {
                void navigator.clipboard.writeText(mapsHref || `${value.lat},${value.lng}`).then(
                  () => toast.success('تم نسخ رابط الموقع.'),
                  () => toast.error('تعذر نسخ الرابط.')
                )
              }}
            >
              <Copy className='size-3.5' /> نسخ رابط الموقع
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

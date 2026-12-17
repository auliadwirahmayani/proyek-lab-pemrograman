const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

export function formatRupiah(value: number) {
  return rupiah.format(value).replace(/ /g, ' ')
}

const longDate = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

export function formatDate(iso: string) {
  return longDate.format(new Date(`${iso}T00:00:00`))
}

const TODAY = new Date('2026-12-16T00:00:00')

export function formatRelative(iso: string) {
  const days = Math.round(
    (TODAY.getTime() - new Date(`${iso}T00:00:00`).getTime()) / 86_400_000,
  )
  if (days <= 0) return 'Hari ini'
  if (days === 1) return 'Kemarin'
  if (days < 7) return `${days} hari lalu`
  if (days < 30) return `${Math.floor(days / 7)} minggu lalu`
  return formatDate(iso)
}

export function discountPercent(price: number, original?: number) {
  if (!original || original <= price) return null
  return Math.round((1 - price / original) * 100)
}

export function initials(name: string) {
  return name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

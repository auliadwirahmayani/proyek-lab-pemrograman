import { FlaskConical } from 'lucide-react'
import { cn } from '@/lib/utils'

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span
      title="Listing contoh. Bukan buku yang benar-benar dijual."
      className={cn(
        'inline-flex items-center gap-1 rounded-full border border-warning/25 bg-warning-soft px-2 py-0.5 text-[11px] font-semibold text-warning',
        className,
      )}
    >
      <FlaskConical className="size-3" aria-hidden="true" />
      Demo
    </span>
  )
}

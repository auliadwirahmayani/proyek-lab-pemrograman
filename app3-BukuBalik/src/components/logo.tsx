import { cn } from '@/lib/utils'

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={cn('size-8 shrink-0', className)}
    >
      <rect width="32" height="32" rx="9" fill="var(--primary)" />
      <path
        d="M9 9.5c2.6-1 5-1 7 .6v12.4c-2-1.6-4.4-1.6-7-.6V9.5Z"
        fill="#fff"
        opacity=".95"
      />
      <path
        d="M23 9.5c-2.6-1-5-1-7 .6v12.4c2-1.6 4.4-1.6 7-.6V9.5Z"
        fill="var(--brand)"
      />
      <path
        d="M18.6 15.2h3.2m0 0-1.3-1.3m1.3 1.3-1.3 1.3"
        stroke="#fff"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark />
      <span className="text-[1.05rem] font-extrabold tracking-tight text-primary">
        Buku<span className="text-brand">Balik</span>
      </span>
    </span>
  )
}

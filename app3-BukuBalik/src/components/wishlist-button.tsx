import { useEffect, useState } from 'react'
import { Heart } from 'lucide-react'
import { toast } from 'sonner'
import { demoActions, useDemoState } from '@/lib/demo-store'
import { cn } from '@/lib/utils'
import { useAuth } from '@/lib/auth'
import { addWishlist, listWishlist, removeWishlist } from '@/lib/repository'

export function WishlistButton({
  bookId,
  title,
  variant = 'icon',
  className,
  isDemo = false,
}: {
  bookId: string
  title: string
  variant?: 'icon' | 'full'
  className?: string
  isDemo?: boolean
}) {
  const { wishlist } = useDemoState()
  const { user } = useAuth()
  const [accountWishlist, setAccountWishlist] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let active = true
    if (user) listWishlist(user.id).then((ids) => { if (active) setAccountWishlist(ids) }).catch((error) => toast.error(error.message))
    else setAccountWishlist([])
    return () => { active = false }
  }, [user?.id])
  const saved = user && !isDemo ? accountWishlist.includes(bookId) : wishlist.includes(bookId)

  async function toggle(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    if (busy) return
    setBusy(true)
    try {
      if (user && !isDemo) {
        if (saved) {
          await removeWishlist(bookId, user.id)
          setAccountWishlist((current) => current.filter((id) => id !== bookId))
        } else {
          await addWishlist(bookId, user.id)
          setAccountWishlist((current) => [bookId, ...current])
        }
      } else {
        demoActions.toggleWishlist(bookId)
      }
      toast(saved ? 'Dihapus dari wishlist' : 'Disimpan ke wishlist', { description: title })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Wishlist gagal diperbarui.')
    } finally { setBusy(false) }
  }

  if (variant === 'full') {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-pressed={saved}
        disabled={busy}
        className={cn(
          'inline-flex h-11 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-semibold transition-colors motion-reduce:transition-none',
          saved
            ? 'border-brand/30 bg-brand-soft text-brand'
            : 'border-border bg-background text-foreground hover:bg-muted',
          className,
        )}
      >
        <Heart className={cn('size-4', saved && 'fill-current')} aria-hidden="true" />
        {saved ? 'Tersimpan' : 'Simpan'}
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      disabled={busy}
      aria-label={saved ? `Hapus ${title} dari wishlist` : `Simpan ${title} ke wishlist`}
      className={cn(
        'grid size-9 place-items-center rounded-full bg-white/95 text-primary shadow-soft backdrop-blur transition-transform hover:scale-105 active:scale-95 motion-reduce:transition-none',
        saved && 'text-brand',
        className,
      )}
    >
      <Heart className={cn('size-4', saved && 'fill-current')} aria-hidden="true" />
    </button>
  )
}

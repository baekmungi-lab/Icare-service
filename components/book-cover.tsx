import Image from 'next/image'
import { BookOpenIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

/** Cover thumbnail, or a quiet placeholder when there is none. */
export function BookCover({ src, title, className }: { src?: string | null; title: string; className?: string }) {
  const frame = cn('relative aspect-[2/3] w-20 shrink-0 overflow-hidden rounded-md border bg-muted', className)
  if (!src) {
    return (
      <div className={cn(frame, 'flex items-center justify-center text-muted-foreground')} data-testid="book-cover-placeholder">
        <BookOpenIcon aria-hidden />
        <span className="sr-only">{title} 표지 없음</span>
      </div>
    )
  }
  return (
    <div className={frame}>
      {/* Kakao thumbnails are already small; skip the optimizer so it can't be used as an open image proxy. */}
      <Image src={src} alt={`${title} 표지`} fill sizes="80px" unoptimized className="object-cover" />
    </div>
  )
}

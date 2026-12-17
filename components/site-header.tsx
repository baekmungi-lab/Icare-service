import Link from 'next/link'

import { LogoutButton } from '@/components/logout-button'
import { buttonVariants } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/server'

export async function SiteHeader() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const signedIn = Boolean(data?.claims)

  return (
    <header className="border-b">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-6">
        <Link href="/" className="font-heading font-semibold">
          Toy Project
        </Link>
        <nav className="flex items-center gap-2">
          {signedIn ? (
            <>
              <Link href="/book" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
                책
              </Link>
              <Link href="/monthly" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
                월간 집계
              </Link>
              <Link href="/family" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
                가족
              </Link>
              <Link href="/settings" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
                Settings
              </Link>
              <LogoutButton />
            </>
          ) : (
            <Link href="/auth/login" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  )
}

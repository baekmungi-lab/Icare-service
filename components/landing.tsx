import Link from 'next/link'

import { buttonVariants } from '@/components/ui/button'

export function Landing() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-24">
      <div className="flex w-full max-w-xl flex-col gap-8">
        <div className="flex flex-col gap-4">
          <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance">
            챕터마다 쓰고, 꾸준히 쌓는 우리 아이 독서
          </h1>
          <p className="text-lg text-muted-foreground">
            부모는 AI가 추천한 책을 고르고, 아이는 챕터마다 소감을 써서 포인트를 모아요. 이번 달 얼마나 읽었는지 함께 확인해요.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href="/auth/sign-up" className={buttonVariants({ size: 'lg' })}>
            가족과 시작하기
          </Link>
          <Link href="/auth/login" className={buttonVariants({ size: 'lg', variant: 'outline' })}>
            로그인
          </Link>
        </div>
      </div>
    </main>
  )
}

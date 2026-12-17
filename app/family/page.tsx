import Link from 'next/link'

import { CreateFamilyForm, JoinFamilyForm, RoleForm } from '@/app/family/family-forms'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { displayLabel, getReadingContext } from '@/lib/reading/context'

export default async function FamilyPage() {
  const ctx = await getReadingContext('/family')

  if (!ctx.role) {
    return (
      <PageCard title="역할 고르기" description="이 계정을 누가 쓰는지 알려 주세요. 한 번 고르면 바꿀 수 없어요.">
        <RoleForm />
      </PageCard>
    )
  }

  if (!ctx.familyId) {
    return (
      <PageCard
        title="가족 연결하기"
        description={
          ctx.role === 'parent'
            ? '가족을 새로 만들거나, 다른 부모에게 받은 초대 코드로 들어가세요.'
            : '부모님께 받은 초대 코드를 입력하세요.'
        }
      >
        {ctx.role === 'parent' && (
          <>
            <CreateFamilyForm />
            <Separator />
          </>
        )}
        <JoinFamilyForm />
      </PageCard>
    )
  }

  const [{ data: family }, { data: members }] = await Promise.all([
    ctx.supabase.from('families').select('invite_code').eq('id', ctx.familyId).single(),
    ctx.supabase
      .from('profiles')
      .select('id, display_name, email, role')
      .eq('family_id', ctx.familyId)
      .order('created_at'),
  ])

  return (
    <PageCard title="우리 가족" description="같은 가족끼리만 책과 소감, 포인트를 볼 수 있어요.">
      <div className="grid gap-1">
        <p className="text-sm text-muted-foreground">초대 코드</p>
        <p data-testid="invite-code" className="font-mono text-2xl font-semibold tracking-widest">
          {family?.invite_code}
        </p>
        <p className="text-sm text-muted-foreground">아이와 다른 부모가 가입한 뒤 이 코드를 입력하면 들어와요. (부모 2명, 아이 1명까지)</p>
      </div>
      <Separator />
      <ul className="grid gap-1 text-sm">
        {(members ?? []).map((m) => (
          <li key={m.id}>{displayLabel(m)}</li>
        ))}
      </ul>
      <Link href="/" className={buttonVariants({ className: 'self-start' })}>
        홈으로
      </Link>
    </PageCard>
  )
}

function PageCard({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <main className="flex w-full flex-1 justify-center p-6 md:p-10">
      <Card className="w-full max-w-lg self-start">
        <CardHeader>
          <CardTitle className="text-lg font-medium tracking-normal">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">{children}</CardContent>
      </Card>
    </main>
  )
}

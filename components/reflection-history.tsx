import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { groupByChapter, type ReflectionRow } from '@/lib/reading/reflections'

const dateFormat = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  month: 'long',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

export function ResultBadge({ result }: { result: 'pass' | 'retry' }) {
  return result === 'pass' ? <Badge>통과</Badge> : <Badge variant="secondary">재도전</Badge>
}

/** Every chapter's attempts. Parents also see the AI summary of each attempt. */
export function ReflectionHistory({ rows, viewer }: { rows: ReflectionRow[]; viewer: 'parent' | 'child' }) {
  const chapters = groupByChapter(rows)
  if (chapters.length === 0) {
    return <p className="text-sm text-muted-foreground">아직 쓴 소감이 없어요.</p>
  }
  return (
    <ol className="grid gap-3" aria-label="챕터별 소감">
      {chapters.map(([chapter, attempts]) => (
        <li key={chapter}>
          <Card size="sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-medium tracking-normal">
                {chapter}챕터
                <ResultBadge result={attempts.some((a) => a.result === 'pass') ? 'pass' : 'retry'} />
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              {attempts.map((a, i) => (
                <div key={a.id} className="grid gap-2 border-l-2 pl-3" data-testid="reflection-attempt">
                  <p className="flex items-center gap-2 text-xs text-muted-foreground">
                    {attempts.length > 1 && <span>{i + 1}번째 글</span>}
                    <ResultBadge result={a.result} />
                    <span>{dateFormat.format(new Date(a.created_at))}</span>
                  </p>
                  <p className="text-sm whitespace-pre-wrap">{a.body}</p>
                  {viewer === 'parent' && a.summary && (
                    <p className="rounded-md bg-muted p-3 text-sm">
                      <span className="font-medium">AI 요약 </span>
                      {a.summary}
                    </p>
                  )}
                  {viewer === 'child' && a.feedback && <p className="text-sm text-muted-foreground">{a.feedback}</p>}
                </div>
              ))}
            </CardContent>
          </Card>
        </li>
      ))}
    </ol>
  )
}

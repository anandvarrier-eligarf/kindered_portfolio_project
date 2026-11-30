import { useMemo, useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { NotebookPen, Share2, Trash2 } from 'lucide-react'
import { detectCrisis } from '../../backend/actions'
import { addDays, dateKey, fmtDay, fmtTime, startOfDay } from '../../backend/time'
import { MOOD_META, MoodFace, type MoodValue } from '../../components/MoodFace'
import { useToast } from '../../components/Toast'
import { Button, Card, Chip, cn } from '../../components/ui'
import { MoodCard, PROMPTS, todaysPrompt } from './Home'
import { addJournal, deleteJournal, myJournal, myMoods, setJournalShared } from './model'
import { EmptyState, PageTitle, Pill } from './parts'
import { useStore } from './store'

export function Journal() {
  const { db, openCrisis } = useStore()
  const { toast } = useToast()
  const moods = myMoods(db)
  const entries = myJournal(db)
  const [prompt, setPrompt] = useState(todaysPrompt())
  const [text, setText] = useState('')
  const [shared, setShared] = useState(false)

  const data = useMemo(() => {
    const out: { day: string; v: number | null }[] = []
    for (let i = 13; i >= 0; i--) {
      const d = addDays(startOfDay(new Date()), -i)
      const m = moods.filter((x) => dateKey(x.at) === dateKey(d)).at(-1)
      out.push({ day: i === 0 ? 'Today' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), v: m?.value ?? null })
    }
    return out
  }, [moods])
  const logged = data.filter((d) => d.v !== null)
  const avg = logged.length ? logged.reduce((s, d) => s + (d.v ?? 0), 0) / logged.length : 0

  const save = () => {
    addJournal(prompt, text, shared)
    if (detectCrisis(text)) openCrisis()
    setText('')
    toast({ title: shared ? 'Saved and shared with your therapist' : 'Saved privately' })
  }
  const remove = (id: string) => {
    const undo = deleteJournal(id)
    toast({ title: 'Entry deleted', action: { label: 'Undo', onClick: undo } })
  }

  return (
    <div className="space-y-6">
      <PageTitle title="Mood & journal" sub="Private by default. Share an entry with your therapist only if you want to." />

      <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        <MoodCard />
        <Card className="p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-semibold text-ink-900">Last 14 days</p>
            {logged.length > 0 && (
              <p className="flex items-center gap-1.5 text-sm text-ink-500">
                Average <MoodFace value={Math.round(avg) as MoodValue} size={20} /> {MOOD_META[Math.round(avg) as MoodValue].label} &middot; {logged.length} of 14 days
              </p>
            )}
          </div>
          {logged.length < 2 ? (
            <div className="mt-4 rounded-xl bg-sand-50 p-6 text-center text-sm text-ink-500">Log your mood on a couple of days to see a trend.</div>
          ) : (
            <div className="-ml-3 mt-3 h-48" role="img" aria-label={`Mood over 14 days, average ${MOOD_META[Math.round(avg) as MoodValue].label}`}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                  <defs>
                    <linearGradient id="moodFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--color-sage-500)" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="var(--color-sage-500)" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="var(--color-sand-200)" strokeDasharray="3 3" />
                  <XAxis dataKey="day" tick={{ fontSize: 10, fill: 'var(--color-ink-500)' }} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={16} />
                  <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} width={44} axisLine={false} tickLine={false}
                    tick={{ fontSize: 10, fill: 'var(--color-ink-500)' }} tickFormatter={(v: number) => MOOD_META[v as MoodValue]?.label ?? ''} />
                  <Tooltip contentStyle={{ borderRadius: 12, background: 'var(--color-surface)', border: '1px solid var(--color-sand-200)', fontSize: 13 }} formatter={(v) => [MOOD_META[Number(v) as MoodValue]?.label ?? '', 'Mood']} />
                  <Area type="monotone" dataKey="v" connectNulls stroke="var(--color-sage-700)" strokeWidth={2.5} fill="url(#moodFill)" dot={{ r: 3.5, fill: 'var(--color-sage-700)' }} isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      <Card className="p-5 sm:p-6">
        <p className="mb-2 text-sm font-semibold text-ink-700">Prompt</p>
        <div className="scrollbar-none -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {PROMPTS.map((p) => <Chip key={p} selected={prompt === p} onClick={() => setPrompt(p)} className="shrink-0">{p}</Chip>)}
          <Chip selected={prompt === 'Free writing'} onClick={() => setPrompt('Free writing')} className="shrink-0">Free writing</Chip>
        </div>
        <textarea
          value={text} onChange={(e) => setText(e.target.value)} rows={5} aria-label="Journal entry"
          placeholder={prompt === 'Free writing' ? 'Write whatever is on your mind\u2026' : prompt}
          className="mt-4 w-full resize-y rounded-xl bg-sand-50 p-4 text-[15px] leading-relaxed outline-none ring-1 ring-sand-200 placeholder:text-ink-500 focus:ring-2 focus:ring-sage-500"
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-700">
            <input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} className="h-4 w-4 accent-[var(--color-sage-700)]" />
            Share this entry with my therapist
          </label>
          <Button disabled={!text.trim()} onClick={save}>Save entry</Button>
        </div>
      </Card>

      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Past entries</h2>
        {entries.length === 0 ? (
          <EmptyState icon={NotebookPen} tone="clay" title="Nothing here yet" body="A sentence a day is plenty. Your entries stay private unless you share them." />
        ) : (
          <div className="space-y-3">
            {entries.map((j) => (
              <Card key={j.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">{fmtDay(j.at)}, {fmtTime(j.at)}</p>
                  {j.shared ? <Pill tone="sage"><Share2 size={12} /> Shared</Pill> : <Pill>Private</Pill>}
                </div>
                {j.prompt !== 'Free writing' && <p className="mt-2 text-sm font-semibold text-ink-700">{j.prompt}</p>}
                <p className="mt-1 whitespace-pre-wrap leading-relaxed text-ink-900">{j.text}</p>
                <div className="mt-3 flex gap-1">
                  <button
                    onClick={() => { setJournalShared(j.id, !j.shared); toast({ title: j.shared ? 'Entry is private again' : 'Shared with your therapist' }) }}
                    className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold hover:bg-sand-100', 'text-ink-700')}
                  >
                    <Share2 size={14} /> {j.shared ? 'Make private' : 'Share'}
                  </button>
                  <button onClick={() => remove(j.id)} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-danger hover:bg-danger-soft">
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion, useScroll, useSpring } from 'motion/react'
import { BookOpen, Check, ClipboardList, Clock, Headphones, MessageCircle } from 'lucide-react'
import { fmtDay, fmtDayTime } from '../../backend/time'
import { useToast } from '../../components/Toast'
import { Avatar, Button, Card } from '../../components/ui'
import { getTherapist } from '../../data/therapists'
import { ARTICLES, getArticle } from './articles'
import { BackLink } from './Layout'
import { completeHomework, firstName, myHomework, undoHomework } from './model'
import { tint } from '../../theme/tone'
import { EmptyState } from './parts'
import { useStore } from './store'

// ------------------------------------------------------------------ homework

export function HomeworkDetail() {
  const { id } = useParams()
  const { db } = useStore()
  const { toast } = useToast()
  const h = db.homework.find((x) => x.id === id && x.clientId === db.meId)
  const [reflection, setReflection] = useState('')
  const [busy, setBusy] = useState(false)
  if (!h) return <EmptyState icon={ClipboardList} title="Homework not found" action={<Link to="/app"><Button>Back to home</Button></Link>} />
  const t = getTherapist(h.therapistId)
  const others = myHomework(db).filter((x) => x.id !== h.id)

  const done = () => {
    setBusy(true)
    setTimeout(() => {
      completeHomework(h.id, reflection)
      setBusy(false)
      toast({ title: 'Marked as done', body: t ? `${firstName(t.name)} will see it before your next session.` : undefined, action: { label: 'Undo', onClick: () => undoHomework(h.id) } })
    }, 500)
  }

  return (
    <div className="mx-auto max-w-2xl">
      <BackLink />
      <Card className="p-6">
        <div className="flex items-center gap-3">
          {t && <Avatar name={t.name} hue={t.hue} size={40} />}
          <div className="text-sm text-ink-500">
            <p>From <b className="text-ink-900">{t?.name ?? 'your therapist'}</b></p>
            <p>Added {fmtDay(h.createdAt)}{h.due ? ` \u00B7 for ${fmtDay(h.due)}` : ''}</p>
          </div>
        </div>
        <h1 className="mt-5 font-serif text-3xl text-ink-900">{h.title}</h1>
        <p className="mt-3 text-[17px] leading-relaxed text-ink-700">{h.detail}</p>

        {h.doneAt ? (
          <div className="mt-6 rounded-2xl bg-sage-50 p-5">
            <p className="flex items-center gap-2 font-semibold text-sage-900"><span className="grid h-6 w-6 place-items-center rounded-full bg-sage-500 text-white"><Check size={14} /></span> Done {fmtDayTime(h.doneAt)}</p>
            {h.reflection && <p className="mt-3 border-l-2 border-sage-200 pl-3 text-ink-700">{h.reflection}</p>}
            <button onClick={() => undoHomework(h.id)} className="mt-3 text-sm font-semibold text-sage-700 hover:underline">Mark as not done</button>
          </div>
        ) : (
          <div className="mt-6">
            <label htmlFor="hw-reflect" className="text-sm font-semibold text-ink-700">How did it go? <span className="font-normal text-ink-500">(optional)</span></label>
            <textarea
              id="hw-reflect" value={reflection} onChange={(e) => setReflection(e.target.value)} rows={4}
              placeholder="What did you notice? What was hard? Anything to bring to your session?"
              className="mt-2 w-full resize-y rounded-xl bg-sand-50 p-4 text-[15px] outline-none ring-1 ring-sand-200 placeholder:text-ink-500 focus:ring-2 focus:ring-sage-500"
            />
            <p className="mt-1 text-xs text-ink-500">Shared with {t ? firstName(t.name) : 'your therapist'} only.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button onClick={done} disabled={busy}><Check size={17} /> {busy ? 'Saving\u2026' : 'Mark as done'}</Button>
              {t && <Link to={`/app/messages/${t.id}`}><Button variant="ghost"><MessageCircle size={16} /> Ask {firstName(t.name)} a question</Button></Link>}
            </div>
          </div>
        )}
      </Card>

      {others.length > 0 && (
        <div className="mt-6">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Other homework</h2>
          <Card className="divide-y divide-sand-100">
            {others.map((o) => (
              <Link key={o.id} to={`/app/homework/${o.id}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-sand-50">
                <span className={o.doneAt ? 'grid h-7 w-7 place-items-center rounded-full bg-sage-500 text-white' : 'grid h-7 w-7 place-items-center rounded-full bg-sand-100 text-ink-700'}>
                  {o.doneAt ? <Check size={14} /> : <ClipboardList size={14} />}
                </span>
                <span className="flex-1 text-sm font-medium text-ink-900">{o.title}</span>
                <span className="text-xs text-ink-500">{o.doneAt ? 'Done' : o.due ? fmtDay(o.due) : ''}</span>
              </Link>
            ))}
          </Card>
        </div>
      )}
    </div>
  )
}

// ------------------------------------------------------------------ articles

export function ArticlePage() {
  const { slug = '' } = useParams()
  const a = getArticle(slug)
  const { scrollYProgress } = useScroll()
  const width = useSpring(scrollYProgress, { stiffness: 140, damping: 26 })
  const [pct, setPct] = useState(0)
  useEffect(() => scrollYProgress.on('change', (v) => setPct(Math.round(v * 100))), [scrollYProgress])
  useEffect(() => { window.scrollTo({ top: 0 }) }, [slug])

  if (!a) return <EmptyState icon={BookOpen} title="Article not found" action={<Link to="/app"><Button>Back to home</Button></Link>} />
  const Icon = a.kind === 'practice' ? Headphones : BookOpen
  const others = ARTICLES.filter((x) => x.slug !== a.slug)

  return (
    <article className="mx-auto max-w-2xl">
      <motion.div
        aria-hidden className="fixed inset-x-0 top-0 z-40 h-1 origin-left bg-sage-500"
        style={{ scaleX: width }}
      />
      <span className="sr-only" aria-live="off">{pct}% read</span>
      <BackLink />
      <div className="overflow-hidden rounded-3xl p-6 sm:p-8" style={{ background: `linear-gradient(135deg, ${tint(a.hue, 40, 93)}, ${tint(a.hue + 30, 35, 88)})` }}>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-2.5 py-1 text-xs font-semibold text-ink-700"><Icon size={13} /> {a.kind === 'practice' ? 'Practice' : 'Read'} &middot; <Clock size={12} /> {a.mins} min</span>
        <h1 className="mt-4 font-serif text-3xl leading-tight text-ink-900 sm:text-4xl">{a.title}</h1>
        <p className="mt-2 text-lg text-ink-700">{a.dek}</p>
        <p className="mt-4 text-sm text-ink-700">By {a.author}</p>
      </div>
      <div className="mt-8 space-y-5 text-[17px] leading-[1.75] text-ink-900">
        {a.body.map((s, i) => (
          <section key={i}>
            {s.h && <h2 className="mb-1.5 font-serif text-xl text-ink-900">{s.h}</h2>}
            <p className="text-ink-700">{s.p}</p>
          </section>
        ))}
      </div>
      <p className="mt-8 rounded-2xl bg-sand-100 p-4 text-sm text-ink-700">This article is general information, not a substitute for therapy. If you&rsquo;re struggling, talk to your therapist or call Tele-MANAS on 14416.</p>
      <h2 className="mb-3 mt-10 text-sm font-semibold uppercase tracking-wide text-ink-500">Read next</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {others.map((o) => (
          <Link key={o.slug} to={`/app/reads/${o.slug}`}>
            <Card className="h-full p-4 transition-shadow hover:shadow-lift">
              <p className="font-medium text-ink-900">{o.title}</p>
              <p className="mt-1 text-xs text-ink-500">{o.mins} min {o.kind === 'practice' ? 'practice' : 'read'}</p>
            </Card>
          </Link>
        ))}
      </div>
    </article>
  )
}

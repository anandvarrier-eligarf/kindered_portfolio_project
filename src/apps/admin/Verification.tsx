import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, Check, CircleCheck, CircleDashed, CircleX, FileQuestion, LoaderCircle, Play, ShieldCheck, ThumbsDown } from 'lucide-react'
import { useDb } from '../../backend/db'
import { fmtAgo, fmtDayTime } from '../../backend/time'
import type { Application } from '../../backend/types'
import { cn } from '../../components/ui'
import { CONCERNS } from '../../data/concerns'
import { CHECKS, checkOutcome, decideApplication, runCheck, type ApplicationX, type CheckKey } from './actions'
import { Btn, ConfirmDialog, DataTable, Empty, Initials, PageHeader, Panel, PanelHeader, Pill, Segmented, useToast, type Col, type Tone } from './kit'
import { fmtDate } from './metrics'

const ST: Record<Application['status'], { label: string; tone: Tone }> = {
  pending: { label: 'Pending review', tone: 'blue' },
  'needs-info': { label: 'Needs info', tone: 'amber' },
  approved: { label: 'Approved', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'red' },
}

const passed = (a: Application) => CHECKS.filter((c) => a.checks[c.key] === true).length
const failed = (a: Application) => CHECKS.filter((c) => a.checks[c.key] === false).length

function CheckDots({ a }: { a: Application }) {
  return (
    <span className="inline-flex items-center gap-1" aria-label={`${passed(a)} of ${CHECKS.length} checks passed`}>
      {CHECKS.map((c) => (
        <span key={c.key} title={`${c.label}: ${a.checks[c.key] === null ? 'not run' : a.checks[c.key] ? 'passed' : 'failed'}`}
          className={cn('h-2 w-2 rounded-full', a.checks[c.key] === true ? 'bg-sage-500' : a.checks[c.key] === false ? 'bg-danger' : 'bg-sand-300')} />
      ))}
      <span className="ml-1 text-xs tabular-nums text-ink-500">{passed(a)}/{CHECKS.length}</span>
    </span>
  )
}

export function Verification() {
  const db = useDb()
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab = (params.get('status') ?? 'open') as 'open' | Application['status'] | 'all'
  const list = useMemo(() => [...db.applications].sort((a, b) => a.submittedAt.localeCompare(b.submittedAt)), [db.applications])
  const filtered = list.filter((a) => tab === 'all' || (tab === 'open' ? a.status === 'pending' || a.status === 'needs-info' : a.status === tab))
  const count = (s: string) => list.filter((a) => s === 'all' || (s === 'open' ? a.status === 'pending' || a.status === 'needs-info' : a.status === s)).length

  const cols: Col<Application>[] = [
    { key: 'name', header: 'Applicant', cell: (a) => <span className="flex items-center gap-2.5"><Initials name={a.name} hue={(a.name.length * 37) % 360} size={30} /><span className="min-w-0"><span className="block truncate font-semibold text-ink-900">{a.name}</span><span className="block truncate text-xs text-ink-500">{a.title}</span></span></span> },
    { key: 'reg', header: 'Registration', wide: true, cell: (a) => <span className="font-mono text-xs text-ink-700">{a.registration}</span> },
    { key: 'city', header: 'City', wide: true, cell: (a) => a.city },
    { key: 'submitted', header: 'Submitted', cell: (a) => <span title={fmtDayTime(a.submittedAt)}>{fmtAgo(a.submittedAt)}</span> },
    { key: 'checks', header: 'Checks', cell: (a) => <CheckDots a={a} /> },
    { key: 'status', header: 'Status', cell: (a) => <Pill tone={ST[a.status].tone} dot>{ST[a.status].label}</Pill> },
  ]

  return (
    <div>
      <PageHeader title="Verification queue" sub="Only verified clinicians get the Verified badge. RCI registration is mandatory for clinical psychologists; NMC for psychiatrists." />
      <Panel>
        <div className="border-b border-sand-200 p-3">
          <Segmented label="Status" value={tab} onChange={(v) => setParams(v === 'open' ? {} : { status: v }, { replace: true })}
            options={(['open', 'pending', 'needs-info', 'approved', 'rejected', 'all'] as const).map((s) => ({ value: s, label: `${s === 'open' ? 'To review' : s === 'all' ? 'All' : ST[s].label} ${count(s)}` }))} />
        </div>
        <DataTable rows={filtered} cols={cols} rowKey={(a) => a.id} onRowClick={(a) => nav(`/admin/verification/${a.id}`)}
          empty={<Empty icon={<ShieldCheck size={20} />} title="Queue is clear" body="No applications in this state." />} />
      </Panel>
    </div>
  )
}

type RunState = { status: 'running' } | { status: 'done'; pass: boolean; detail: string } | { status: 'error'; detail: string }

export function VerificationDetail() {
  const { id = '' } = useParams()
  const db = useDb()
  const toast = useToast()
  const a = db.applications.find((x) => x.id === id) as ApplicationX | undefined
  const [runs, setRuns] = useState<Partial<Record<CheckKey, RunState>>>({})
  const [dlg, setDlg] = useState<null | 'approve' | 'info' | 'reject'>(null)
  const [runningAll, setRunningAll] = useState(false)

  if (!a) return <Empty title="Application not found" action={<Link to="/admin/verification" className="text-sm font-semibold text-sage-700">Back to queue</Link>} />

  const run = async (key: CheckKey) => {
    setRuns((r) => ({ ...r, [key]: { status: 'running' } }))
    try {
      const res = await runCheck(a.id, key)
      setRuns((r) => ({ ...r, [key]: { status: 'done', ...res } }))
      if (!res.pass) toast.push({ tone: 'error', title: `${CHECKS.find((c) => c.key === key)!.label} check failed`, body: 'See the explanation and request more info if needed.' })
    } catch {
      setRuns((r) => ({ ...r, [key]: { status: 'error', detail: 'Lookup service did not respond. Try again.' } }))
    }
  }
  const runAll = async () => {
    setRunningAll(true)
    for (const c of CHECKS) if (a.checks[c.key] !== true) await run(c.key)
    setRunningAll(false)
  }
  const allPassed = CHECKS.every((c) => a.checks[c.key] === true)
  const decided = a.status === 'approved' || a.status === 'rejected'
  const anyRunning = Object.values(runs).some((r) => r?.status === 'running')
  const firstFail = CHECKS.find((c) => a.checks[c.key] === false)

  return (
    <div>
      <PageHeader
        back={<Link to="/admin/verification" className="mb-3 inline-flex items-center gap-1 text-[13px] font-semibold text-ink-500 hover:text-ink-900"><ArrowLeft size={14} /> Verification queue</Link>}
        title={<span className="flex flex-wrap items-center gap-3">{a.name} <Pill tone={ST[a.status].tone} dot>{ST[a.status].label}</Pill></span>}
        sub={`${a.title} · ${a.city} · applied ${fmtAgo(a.submittedAt)}`}
        actions={!decided && <>
          <Btn onClick={() => setDlg('info')}><FileQuestion size={15} /> Request more info</Btn>
          <Btn variant="danger-soft" onClick={() => setDlg('reject')}><ThumbsDown size={15} /> Reject</Btn>
          <span title={allPassed ? undefined : 'All five checks must pass before approval'}>
            <Btn variant="primary" disabled={!allPassed} onClick={() => setDlg('approve')}><Check size={15} /> Approve</Btn>
          </span>
        </>}
      />

      {a.reviewerNote && (
        <div className={cn('mb-4 rounded-xl px-4 py-3 text-sm', a.status === 'approved' ? 'bg-sage-50 text-sage-900' : a.status === 'rejected' ? 'bg-danger-soft text-danger' : 'bg-family-soft text-[#7a4f12]')}>
          <b>Last message to applicant:</b> {a.reviewerNote}
          <span className="mt-0.5 block text-xs opacity-80">Shown on their application status page in the therapist app.</span>
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[1fr_1.4fr]">
        <Panel>
          <PanelHeader title="Applicant" />
          <dl className="divide-y divide-sand-100 text-[13px]">
            {[
              ['Qualification', a.qualification],
              ['Registration', a.registration],
              ['Experience', `${a.yearsExp} years`],
              ['Languages', a.languages.join(', ')],
              ['Specialties', a.specialties.map((s) => CONCERNS[s].label).join(', ')],
              ['Email', a.email],
              ['Phone', a.phone],
              ['Submitted', fmtDayTime(a.submittedAt)],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 px-4 py-2.5"><dt className="shrink-0 text-ink-500">{k}</dt><dd className="text-right font-medium text-ink-900">{v}</dd></div>
            ))}
          </dl>
        </Panel>

        <Panel>
          <PanelHeader
            title="Checklist" sub={`${passed(a)} of ${CHECKS.length} passed${failed(a) ? ` · ${failed(a)} failed` : ''}. Lookups are simulated for this prototype.`}
            action={!decided && <Btn size="sm" onClick={runAll} loading={runningAll} disabled={anyRunning || allPassed}><Play size={13} /> Run remaining</Btn>}
          />
          <ul className="divide-y divide-sand-100">
            {CHECKS.map((c) => {
              const v = a.checks[c.key]
              const r = runs[c.key]
              const running = r?.status === 'running'
              const detail = r?.status === 'done' || r?.status === 'error' ? r.detail : v !== null ? checkOutcome(a, c.key).detail : null
              const when = a.checkedAt?.[c.key]
              return (
                <li key={c.key} className="px-4 py-3.5">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 shrink-0">
                      {running ? <LoaderCircle size={20} className="animate-spin text-campus" /> : v === true ? <CircleCheck size={20} className="text-sage-600" /> : v === false ? <CircleX size={20} className="text-danger" /> : <CircleDashed size={20} className="text-ink-300" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-ink-900">{c.label}</p>
                        {v === true && <Pill tone="green">Passed</Pill>}
                        {v === false && <Pill tone="red">Failed</Pill>}
                        {v === null && !running && <Pill>Not run</Pill>}
                      </div>
                      <p className="text-[13px] text-ink-500">{c.desc}</p>
                      <AnimatePresence mode="wait">
                        {running ? (
                          <motion.p key="run" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-1.5 text-[13px] text-campus">Looking up {c.key === 'registry' ? (a.registration.startsWith('NMC') ? 'NMC' : 'RCI') + ' register' : 'records'}…</motion.p>
                        ) : detail && (
                          <motion.p key="res" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className={cn('mt-1.5 rounded-lg px-3 py-2 text-[13px]', v === false || r?.status === 'error' ? 'bg-danger-soft text-danger' : 'bg-sage-50 text-sage-900')}>
                            {detail}{when && <span className="block text-xs opacity-75">Checked {fmtAgo(when)}</span>}
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </div>
                    {!decided && (
                      <Btn size="sm" onClick={() => run(c.key)} disabled={running || runningAll} className="shrink-0">
                        {v === null ? 'Run check' : 'Re-run'}
                      </Btn>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </Panel>
      </div>

      <ConfirmDialog
        open={dlg === 'approve'} onClose={() => setDlg(null)} title={`Approve ${a.name}?`} confirmLabel="Approve and notify"
        body={<p>All five checks passed. {a.name.split(' ')[0] === 'Dr.' ? a.name.split(' ')[1] : a.name.split(' ')[0]} gets the Verified badge and can set availability. Next step for them: profile and availability setup in the therapist app.</p>}
        onConfirm={async () => { await decideApplication(a.id, 'approved', `Welcome to the network. All checks passed (${fmtDate(new Date().toISOString())}). Set up your availability to start receiving matches.`); toast.push({ tone: 'success', title: `${a.name} approved`, body: 'The applicant sees this on their status page.' }) }}
      />
      <ConfirmDialog
        open={dlg === 'info'} onClose={() => setDlg(null)} title="Request more information" confirmLabel="Send request"
        body={<p>The applicant sees this message on their application status page and gets a notification. The application moves to <b>Needs info</b>.</p>}
        reasonLabel="Message to applicant"
        reasonOptions={[
          ...(firstFail?.key === 'registry' ? ['Please upload a renewed RCI certificate and, if your name changed, a name-change affidavit.'] : []),
          'Please share contact details for a second professional reference.',
          'Please upload your final degree certificate (PDF).',
          'Please pick an interview slot from the link in your email.',
        ]}
        onConfirm={async (m) => { await decideApplication(a.id, 'needs-info', m); toast.push({ tone: 'success', title: 'Request sent', body: 'Status changed to Needs info.' }) }}
      />
      <ConfirmDialog
        open={dlg === 'reject'} onClose={() => setDlg(null)} tone="danger" title={`Reject ${a.name}?`} confirmLabel="Reject application"
        body={<p>The applicant is told the reason and can re-apply after 6 months. This cannot be undone from the queue.</p>}
        reasonLabel="Reason (shared with applicant)"
        reasonOptions={['Does not meet minimum qualification (Master\u2019s + RCI registration).', 'Registration could not be verified.', 'References did not confirm supervised practice.']}
        onConfirm={async (m) => { await decideApplication(a.id, 'rejected', m); toast.push({ tone: 'success', title: 'Application rejected', body: 'The applicant has been notified.' }) }}
      />
    </div>
  )
}

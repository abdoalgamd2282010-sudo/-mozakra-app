import { useEffect, useState } from 'react'
import { ai } from '../lib/ai'
import { db } from '../lib/db'
import ExportButton, { saveSpecPdf } from '../components/ExportButton'
import { Card, Btn, PageHeader, Loader, ErrorNote, Empty, Label, Input, Chips, TA } from '../components/Ui'
import { CalendarDays, Sparkles, Plus, Trash2, Clock } from 'lucide-react'

const HOURS = [
  { value: 2, label: 'ساعتين' },
  { value: 3, label: '٣ ساعات' },
  { value: 4, label: '٤ ساعات' },
  { value: 6, label: '٦ ساعات' },
]

export default function Planner() {
  const [subjects, setSubjects] = useState('')
  const [weak, setWeak] = useState('')
  const [hours, setHours] = useState(3)
  const [examDate, setExamDate] = useState('')
  const [goal, setGoal] = useState('')
  const [plan, setPlan] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [saved, setSaved] = useState([])

  useEffect(() => { refresh() }, [])

  async function refresh() {
    try {
      setSaved((await db.select('plans', {}, { order: '-createdAt', limit: 6 })) || [])
    } catch (e) { /* لا شيء */ }
  }

  async function generate() {
    if (subjects.trim().length < 3) return setErr('اكتب المواد الأول.')
    setErr('')
    setBusy(true)
    try {
      const { json } = await ai.run(
        `انت مدرس ومخطط مذاكرة مصري. اعمل جدول مذاكرة أسبوعي واقعي ومناسب لطالب في الثانوي.
المواد: ${subjects}
المواد الصعبة اللي محتاجة شغل زيادة: ${weak || 'مفيش'}
عدد ساعات المذاكرة اليومية: ${hours}
تاريخ الامتحان: ${examDate || 'مش محدد'}
الهدف: ${goal || 'تحسين المستوى'}
ارجع JSON:
{"title":"عنوان الجدول","note":"نصيحة عامة سطرين","days":[{"day":"السبت","blocks":[{"time":"٤:٠٠ - ٥:٠٠","subject":"الرياضيات","task":"حل ١٠ مسائل على الاشتقاق","minutes":60}]}],"focus":["المادة الصعبة نعمل معاها إيه"],"rules":["قاعدة من قواعد المذاكرة الفعالة"]}
اعمل ٧ أيام، كل يوم من ٢ لـ ٤ بلوكات، والمواد الصعبة تاخد نصيب أكبر مع مراجعة متكررة (spaced repetition).
سيبلهم فترات راحة ومراجعة يومية قصيرة. بالمصري.`,
        { json: true }
      )
      if (!json?.days?.length) return setErr('الجدول مطلعش، جرّب تاني.')
      setPlan(json)
      const row = await db.insert('plans', { ...json, subjects, weak, hours }).catch(() => null)
      if (row?.id) setPlan((p) => ({ ...p, id: row.id }))
      refresh()
    } catch (e) {
      setErr(e?.say || 'حصلت مشكلة، جرّب تاني.')
    } finally {
      setBusy(false)
    }
  }

  function download(p = plan) {
    if (!p) return
    const sections = [
      { type: 'heading', text: p.title || 'جدول المذاكرة', level: 1 },
      ...(p.note ? [{ type: 'paragraph', text: p.note }] : []),
      ...(p.days || []).flatMap((d) => [
        { type: 'heading', text: d.day, level: 2 },
        {
          type: 'table',
          columns: [
            { header: 'الوقت', key: 'time' },
            { header: 'المادة', key: 'subject' },
            { header: 'المهمة', key: 'task' },
          ],
          rows: (d.blocks || []).map((b) => ({ time: b.time, subject: b.subject, task: b.task })),
        },
      ]),
      ...(p.focus?.length ? [{ type: 'heading', text: 'خطة المواد الصعبة', level: 2 }, { type: 'list', items: p.focus }] : []),
      ...(p.rules?.length ? [{ type: 'heading', text: 'قواعد المذاكرة', level: 2 }, { type: 'list', items: p.rules }] : []),
    ]
    return saveSpecPdf({ title: p.title, pages: [{ sections }] }, `plan-${Date.now()}.pdf`)
  }

  return (
    <div className="rise">
      <PageHeader
        icon={CalendarDays}
        title="نظام المذاكرة"
        sub="قول لي موادك وإيه الصعب عليك وكام ساعة فاضية، وأنا أعملك جدول واقعي بمهام محددة."
      />

      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] gap-4 items-start">
        <Card className="space-y-4">
          <div>
            <Label>المواد (افصل بينهم بفاصلة)</Label>
            <Input value={subjects} onChange={setSubjects} placeholder="عربي، إنجليزي، رياضيات، أحياء" />
          </div>
          <div>
            <Label>المواد الصعبة عليك</Label>
            <Input value={weak} onChange={setWeak} placeholder="إنجليزي، رياضيات" />
          </div>
          <div>
            <Label>ساعات المذاكرة في اليوم</Label>
            <Chips options={HOURS} value={hours} onChange={setHours} />
          </div>
          <div>
            <Label>تاريخ الامتحان (اختياري)</Label>
            <Input value={examDate} onChange={setExamDate} type="date" />
          </div>
          <div>
            <Label>هدفك</Label>
            <TA value={goal} onChange={setGoal} rows={2} placeholder="مثال: أجيب ٩٠٪ في الإنجليزي وأحل الاختياري بسرعة" />
          </div>
          <Btn onClick={generate} disabled={busy} className="w-full">
            <Sparkles size={16} /> {busy ? 'بنرتّب الجدول…' : 'اعمل لي الجدول'}
          </Btn>
          <ErrorNote>{err}</ErrorNote>
        </Card>

        <div className="space-y-3">
          {busy && <Loader label="بنوزّع المواد على الأيام…" />}

          {plan && !busy && (
            <>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <h3 className="font-display font-extrabold text-[16px]">{plan.title}</h3>
                  {plan.note && <p className="text-[12.5px] text-[#f4eefb]/55 mt-0.5">{plan.note}</p>}
                </div>
                <ExportButton run={() => download()} filename="plan.pdf" label="نزّل الجدول" variant="primary" />
              </div>

              <div className="grid sm:grid-cols-2 gap-2.5">
                {(plan.days || []).map((d, i) => (
                  <Card key={i} className="!p-3.5">
                    <div className="font-display font-extrabold text-[14px] mb-2">{d.day}</div>
                    <div className="space-y-1.5">
                      {(d.blocks || []).map((b, bi) => (
                        <div key={bi} className="rounded-xl bg-white/[0.04] border border-white/10 px-2.5 py-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11.5px] font-black text-primary">{b.subject}</span>
                            <span className="text-[10.5px] text-[#f4eefb]/40 inline-flex items-center gap-1">
                              <Clock size={10} /> {b.time}
                            </span>
                          </div>
                          <div className="text-[12px] text-[#f4eefb]/70 mt-0.5 leading-snug">{b.task}</div>
                        </div>
                      ))}
                    </div>
                  </Card>
                ))}
              </div>

              {plan.focus?.length > 0 && (
                <Card className="!bg-[#f2789f]/[0.07] !border-[#f2789f]/25">
                  <div className="text-[12px] font-black text-[#f2789f] mb-1">المواد الصعبة</div>
                  <ul className="space-y-1">
                    {plan.focus.map((f, i) => (
                      <li key={i} className="text-[13px] text-[#f4eefb]/80 leading-relaxed">• {f}</li>
                    ))}
                  </ul>
                </Card>
              )}

              {plan.rules?.length > 0 && (
                <Card className="!bg-secondary/[0.06] !border-secondary/25">
                  <div className="text-[12px] font-black text-secondary mb-1">قواعد تسهّل عليك</div>
                  <ul className="space-y-1">
                    {plan.rules.map((f, i) => (
                      <li key={i} className="text-[13px] text-[#f4eefb]/80 leading-relaxed">• {f}</li>
                    ))}
                  </ul>
                </Card>
              )}
            </>
          )}

          {!plan && !busy && (
            <Empty icon={CalendarDays} title="لسه مفيش جدول" sub="اكتب موادك والمواد الصعبة وعدد الساعات، ودوس «اعمل لي الجدول»." />
          )}
        </div>
      </div>

      {saved.length > 0 && (
        <div className="mt-6">
          <h3 className="font-display text-lg font-extrabold mb-3 flex items-center gap-2">
            <Plus size={15} className="text-primary" /> جداولي المحفوظة
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {saved.map((p) => (
              <div key={p.id} className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                <div className="font-bold text-[13.5px] line-clamp-2">{p.title}</div>
                <div className="text-[11.5px] text-[#f4eefb]/40 mt-1">{p.subjects}</div>
                <div className="flex gap-2 mt-2.5">
                  <Btn variant="soft" className="!py-1.5 !min-h-[34px] !text-[12px]" onClick={() => setPlan(p)}>
                    افتح
                  </Btn>
                  <Btn
                    variant="danger"
                    className="!py-1.5 !min-h-[34px] !text-[12px]"
                    onClick={async () => { await db.delete('plans', p.id).catch(() => {}); if (plan?.id === p.id) setPlan(null); refresh() }}
                  >
                    <Trash2 size={13} /> حذف
                  </Btn>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

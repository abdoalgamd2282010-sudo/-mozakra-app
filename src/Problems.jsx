import { useState } from 'react'
import { ai } from '../lib/ai'
import Material from '../components/Material'
import ExportButton, { saveSpecPdf } from '../components/ExportButton'
import { Card, Btn, PageHeader, Loader, ErrorNote, Empty, Label, Chips } from '../components/Ui'
import { LifeBuoy, Sparkles } from 'lucide-react'

const KINDS = [
  { value: 'مش فاهم الدرس', label: 'مش فاهم الدرس' },
  { value: 'بنسى بسرعة', label: 'بنسى بسرعة' },
  { value: 'ببطّأ في الحل', label: 'ببطّأ في الحل' },
  { value: 'برتبك في الامتحان', label: 'برتبك في الامتحان' },
  { value: 'مش عارف أبدأ', label: 'مش عارف أبدأ' },
]

export default function Problems() {
  const [problem, setProblem] = useState('')
  const [kind, setKind] = useState('مش فاهم الدرس')
  const [text, setText] = useState('')
  const [data, setData] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function generate() {
    if (problem.trim().length < 4) return setErr('اكتب مشكلتك بكلامك الأول.')
    setErr('')
    setBusy(true)
    try {
      const { json } = await ai.run(
        `انت مدرس ومدرّب مذاكرة. الطالب بيقول مشكلته:
"${problem}"
نوع المشكلة: ${kind}
${text.trim() ? `ومحتوى الدرس/المادة:\n"""\n${text.slice(0, 5000)}\n"""` : ''}
ارجع JSON:
{"diagnosis":"تشخيص صريح لمشكلته في ٣ سطور بالمصري، من غير مجاملة زايدة",
 "plan":[{"step":"خطوة عملية محددة","why":"بتعالج إيه"}],
 "daily":["روتين يومي ١٥ دقيقة يقدر يعمله فعلًا"],
 "week":[{"day":"يوم ١","task":"مهمة محددة"}],
 "tips":["نصيحة ذكية تناسب حالته"],
 "avoid":["غلطات لازم يبطّلها"]}
اعمل خطة ٧ أيام، واقعية ومحددة بأرقام (٥ كلمات، ٣ مسائل، ١٠ دقايق)، بالمصري.`,
        { json: true }
      )
      if (!json) return setErr('الخطة مطلعتش، جرّب تاني.')
      setData(json)
    } catch (e) {
      setErr(e?.say || 'حصلت مشكلة، جرّب تاني.')
    } finally {
      setBusy(false)
    }
  }

  function download() {
    if (!data) return
    const sections = [
      { type: 'heading', text: 'خطة علاج مشكلتك', level: 1 },
      { type: 'callout', variant: 'warn', text: data.diagnosis },
      { type: 'heading', text: 'الخطة', level: 2 },
      { type: 'list', ordered: true, items: (data.plan || []).map((p) => `${p.step} — ${p.why || ''}`) },
      ...(data.daily?.length ? [{ type: 'heading', text: 'روتين يومي', level: 2 }, { type: 'list', items: data.daily }] : []),
      ...(data.week?.length
        ? [
            { type: 'heading', text: 'أسبوع كامل', level: 2 },
            { type: 'table', columns: [{ header: 'اليوم', key: 'day' }, { header: 'المهمة', key: 'task' }], rows: data.week },
          ]
        : []),
      ...(data.tips?.length ? [{ type: 'heading', text: 'نصايح', level: 2 }, { type: 'list', items: data.tips }] : []),
      ...(data.avoid?.length ? [{ type: 'heading', text: 'بطّل ده', level: 2 }, { type: 'list', items: data.avoid }] : []),
    ]
    return saveSpecPdf({ title: 'خطة المذاكرة', pages: [{ sections }] }, `plan-problem-${Date.now()}.pdf`)
  }

  return (
    <div className="rise">
      <PageHeader
        icon={LifeBuoy}
        title="مشكلتي"
        sub="اكتب اللي مضايقك في المذاكرة، وهنشخّصه ونعملك خطة ٧ أيام تنفّذها من بكرة."
      />

      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] gap-4 items-start">
        <Card className="space-y-4">
          <div>
            <Label>مشكلتك بكلامك</Label>
            <textarea
              value={problem}
              onChange={(e) => setProblem(e.target.value)}
              rows={4}
              placeholder="مثال: بحفظ الكلمات الإنجليزي وأنساهم تاني يوم، ومش بعرف أحل الاختياري…"
              className="w-full rounded-2xl bg-black/25 border border-white/10 px-4 py-3 text-[15px] outline-none focus:border-primary/60 placeholder:text-[#f4eefb]/30 resize-y"
            />
          </div>
          <div>
            <Label>قريب من إيه؟</Label>
            <Chips options={KINDS} value={kind} onChange={setKind} />
          </div>
          <Material
            value={text}
            onChange={setText}
            label="الدرس أو الملف (اختياري)"
            placeholder="ارفع الملف اللي فيه المشكلة أو الصق المحتوى…"
            rows={3}
          />
          <Btn onClick={generate} disabled={busy} className="w-full">
            <Sparkles size={16} /> {busy ? 'بنحلّل…' : 'شخّص مشكلتي واعمل خطة'}
          </Btn>
          <ErrorNote>{err}</ErrorNote>
        </Card>

        <div className="space-y-3">
          {busy && <Loader label="بنشوف المشكلة من جذورها…" />}

          {data && !busy && (
            <>
              <div className="flex justify-end">
                <ExportButton run={download} filename="my-plan.pdf" label="نزّل الخطة" variant="primary" />
              </div>

              <Card className="!bg-[#f2789f]/[0.08] !border-[#f2789f]/25">
                <div className="text-[12px] font-black text-[#f2789f] mb-1">التشخيص</div>
                <p className="text-[14px] leading-relaxed">{data.diagnosis}</p>
              </Card>

              {data.plan?.length > 0 && (
                <Card>
                  <div className="text-[13px] font-black text-[#f4eefb]/70 mb-2">الخطة</div>
                  <ol className="space-y-2">
                    {data.plan.map((p, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="shrink-0 grid place-items-center w-5 h-5 rounded-full bg-primary/20 text-primary text-[10.5px] font-black mt-0.5">
                          {i + 1}
                        </span>
                        <div>
                          <div className="text-[13.5px] font-bold leading-snug">{p.step}</div>
                          {p.why && <div className="text-[12px] text-[#f4eefb]/50 mt-0.5">{p.why}</div>}
                        </div>
                      </li>
                    ))}
                  </ol>
                </Card>
              )}

              {data.daily?.length > 0 && (
                <Card className="!bg-secondary/[0.06] !border-secondary/25">
                  <div className="text-[12px] font-black text-secondary mb-1">روتين يومي</div>
                  <ul className="space-y-1">
                    {data.daily.map((d, i) => (
                      <li key={i} className="text-[13px] text-[#f4eefb]/80 leading-relaxed">• {d}</li>
                    ))}
                  </ul>
                </Card>
              )}

              {data.week?.length > 0 && (
                <Card>
                  <div className="text-[13px] font-black text-[#f4eefb]/70 mb-2">أسبوع كامل</div>
                  <div className="space-y-1.5">
                    {data.week.map((w, i) => (
                      <div key={i} className="flex items-start gap-2 rounded-xl bg-white/[0.04] px-3 py-2">
                        <span className="text-[11.5px] font-black text-primary shrink-0">{w.day}</span>
                        <span className="text-[12.5px] text-[#f4eefb]/75 leading-snug">{w.task}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {data.avoid?.length > 0 && (
                <Card className="!border-[#f2789f]/25">
                  <div className="text-[12px] font-black text-[#f2789f] mb-1">بطّل ده</div>
                  <ul className="space-y-1">
                    {data.avoid.map((d, i) => (
                      <li key={i} className="text-[13px] text-[#f4eefb]/75 leading-relaxed">• {d}</li>
                    ))}
                  </ul>
                </Card>
              )}
            </>
          )}

          {!data && !busy && (
            <Empty icon={LifeBuoy} title="قول مشكلتك" sub="اكتبها بكلامك العادي — وكل ما تكون صريح، الخطة تبقى أدق." />
          )}
        </div>
      </div>
    </div>
  )
}

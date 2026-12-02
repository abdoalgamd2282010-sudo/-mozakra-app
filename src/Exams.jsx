import { useEffect, useState } from 'react'
import { ai } from '../lib/ai'
import { db } from '../lib/db'
import Material from '../components/Material'
import ExportButton, { saveSpecPdf } from '../components/ExportButton'
import { Card, Btn, PageHeader, Loader, ErrorNote, Empty, Label, Chips, Input } from '../components/Ui'
import { ClipboardCheck, Sparkles, Check, X, RotateCcw, Trash2 } from 'lucide-react'

const TYPES = [
  { value: 'mcq', label: 'اختيار من متعدد' },
  { value: 'tf', label: 'صح وغلط' },
  { value: 'essay', label: 'مقالي' },
]
const LEVELS = [
  { value: 'سهل', label: 'سهل' },
  { value: 'متوسط', label: 'متوسط' },
  { value: 'صعب', label: 'صعب' },
  { value: 'زي امتحان الوزارة', label: 'زي الوزارة' },
]
const COUNTS = [
  { value: 6, label: '٦' },
  { value: 10, label: '١٠' },
  { value: 15, label: '١٥' },
]

const ESSAY_POINTS = 4

export default function Exams() {
  const [text, setText] = useState('')
  const [lesson, setLesson] = useState('')
  const [types, setTypes] = useState(['mcq', 'tf', 'essay'])
  const [level, setLevel] = useState('متوسط')
  const [mcqCount, setMcqCount] = useState(10)
  const [exam, setExam] = useState(null)
  const [busy, setBusy] = useState(false)
  const [grading, setGrading] = useState(false)
  const [err, setErr] = useState('')
  const [answers, setAnswers] = useState({ mcq: {}, tf: {}, essay: {} })
  const [result, setResult] = useState(null)
  const [history, setHistory] = useState([])

  useEffect(() => { refreshHistory() }, [])

  async function refreshHistory() {
    try {
      setHistory((await db.select('examResults', {}, { order: '-createdAt', limit: 8 })) || [])
    } catch (e) { /* لا شيء */ }
  }

  async function generate() {
    const source = text.trim()
    if (source.length < 10 && lesson.trim().length < 4) {
      return setErr('ارفع الملف أو اكتب اسم الدرس/الموضوع الأول.')
    }
    setErr('')
    setBusy(true)
    setResult(null)
    setAnswers({ mcq: {}, tf: {}, essay: {} })
    try {
      const wantMcq = types.includes('mcq') ? mcqCount : 0
      const wantTf = types.includes('tf') ? Math.max(4, Math.round(mcqCount / 2)) : 0
      const wantEssay = types.includes('essay') ? 3 : 0
      const { json } = await ai.run(
        `انت واضع امتحانات خبير للمرحلة الثانوية المصرية.
الموضوع/الدرس: ${lesson || 'حسب المحتوى'}
المحتوى:
"""
${source.slice(0, 7000) || 'من معرفتك بالمنهج: ' + lesson}
"""
اعمل امتحان شامل مستوى "${level}" فيه: ${wantMcq} سؤال اختيار من متعدد، ${wantTf} سؤال صح وغلط، ${wantEssay} سؤال مقالي.
ارجع JSON بالشكل:
{
 "title":"عنوان الامتحان",
 "mcq":[{"q":"السؤال","options":["أ","ب","ج","د"],"answer":0,"explain":"ليه دي الإجابة الصح، وليه الاختيارات التانية غلط"}],
 "tf":[{"q":"العبارة","answer":true,"explain":"سبب مختصر"}],
 "essay":[{"q":"السؤال المقالي","model":"الإجابة النموذجية كاملة","keyPoints":["نقطة تصحيح","نقطة تصحيح"]}],
 "hard":["أصعب ٣ أفكار في الدرس وأشهر التريكات اللي بتلخبط الطلبة"],
 "tricks":["تريكة أو قاعدة سريعة للحل"],
 "plan":["خطة تركيز: المعلومة دي تركز عليها إزاي — خطوة عملية"]
}
answer لازم يكون رقم الاختيار الصح (0 لأول اختيار). بالعربي المبسط، ولو المادة إنجليزي اسأل بالإنجليزي واشرح بالعربي.`,
        { json: true }
      )
      if (!json?.mcq?.length && !json?.essay?.length && !json?.tf?.length) {
        return setErr('الامتحان مطلعش، جرّب تاني أو زوّد تفاصيل الدرس.')
      }
      setExam({
        title: json.title || 'امتحان شامل',
        mcq: json.mcq || [],
        tf: json.tf || [],
        essay: json.essay || [],
        hard: json.hard || [],
        tricks: json.tricks || [],
        plan: json.plan || [],
        level,
        lesson: lesson || 'من الملف المرفوع',
      })
    } catch (e) {
      setErr(e?.say || 'حصلت مشكلة، جرّب تاني.')
    } finally {
      setBusy(false)
    }
  }

  const totalPoints = exam
    ? exam.mcq.length + exam.tf.length + exam.essay.length * ESSAY_POINTS
    : 0

  const answeredCount = exam
    ? Object.keys(answers.mcq).length + Object.keys(answers.tf).length +
      Object.values(answers.essay).filter((v) => v.trim().length > 2).length
    : 0
  const totalQuestions = exam ? exam.mcq.length + exam.tf.length + exam.essay.length : 0

  async function grade() {
    if (!exam) return
    setGrading(true)
    setErr('')
    try {
      let points = 0
      const review = []
      const weak = []

      exam.mcq.forEach((q, i) => {
        const ok = answers.mcq[i] === q.answer
        if (ok) points += 1
        else weak.push(q.q)
        review.push({
          kind: 'mcq', i, q: q.q, ok,
          mine: answers.mcq[i] != null ? q.options[answers.mcq[i]] : 'مش مجاوب',
          right: q.options[q.answer],
          explain: q.explain,
        })
      })

      exam.tf.forEach((q, i) => {
        const ok = answers.tf[i] === q.answer
        if (ok) points += 1
        else weak.push(q.q)
        review.push({
          kind: 'tf', i, q: q.q, ok,
          mine: answers.tf[i] == null ? 'مش مجاوب' : answers.tf[i] ? 'صح' : 'غلط',
          right: q.answer ? 'صح' : 'غلط',
          explain: q.explain,
        })
      })

      if (exam.essay.length) {
        const payload = exam.essay.map((q, i) => ({
          i,
          q: q.q,
          model: q.model,
          keyPoints: q.keyPoints,
          answer: answers.essay[i] || '',
        }))
        try {
          const { json } = await ai.run(
            `انت مصحح امتحانات. صحّح إجابات الطالب دي من 0 لـ ${ESSAY_POINTS} لكل سؤال.
${JSON.stringify(payload)}
ارجع JSON: {"grades":[{"i":0,"score":3,"feedback":"تصحيح مختصر بالمصري: إيه اللي صح وإيه اللي ناقص","missing":["النقطة الناقصة"]}]}
كون عادل ومش متشدد، ووضّح إزاي الطالب ياخد الدرجة الكاملة.`,
            { json: true }
          )
          const grades = json?.grades || []
          exam.essay.forEach((q, i) => {
            const g = grades.find((x) => x.i === i) || { score: 0, feedback: 'متصححش، راجع إجابتك النموذجية.' }
            const sc = Math.max(0, Math.min(ESSAY_POINTS, Number(g.score) || 0))
            points += sc
            if (sc < ESSAY_POINTS) weak.push(q.q)
            review.push({
              kind: 'essay', i, q: q.q, ok: sc >= ESSAY_POINTS,
              mine: answers.essay[i] || 'مش مجاوب',
              right: q.model,
              explain: g.feedback,
              score: sc,
              missing: g.missing || [],
            })
          })
        } catch (e) {
          exam.essay.forEach((q, i) => {
            review.push({
              kind: 'essay', i, q: q.q, ok: false,
              mine: answers.essay[i] || 'مش مجاوب', right: q.model,
              explain: 'التصحيح الآلي مظبطش — قارن إجابتك بالنموذج.', score: 0,
            })
          })
        }
      }

      const percent = totalPoints ? Math.round((points / totalPoints) * 100) : 0
      const res = { points, totalPoints, percent, review, weak: weak.slice(0, 8) }
      setResult(res)
      await db.insert('examResults', {
        title: exam.title,
        lesson: exam.lesson,
        percent,
        points,
        totalPoints,
        weak: res.weak,
        date: new Date().toISOString(),
      }).catch(() => {})
      refreshHistory()
    } catch (e) {
      setErr('التصحيح مظبطش، جرّب تاني.')
    } finally {
      setGrading(false)
    }
  }

  function download() {
    if (!exam) return
    const sections = [
      { type: 'cover', title: exam.title, subtitle: `مستوى: ${exam.level} · ${exam.lesson}`, meta: [{ label: 'عدد الأسئلة', value: String(totalQuestions) }] },
      { type: 'pageBreak' },
    ]
    if (exam.mcq.length) {
      sections.push({ type: 'heading', text: 'أولًا: اختيار من متعدد', level: 2 })
      exam.mcq.forEach((q, i) => {
        sections.push({ type: 'paragraph', text: `${i + 1}. ${q.q}` })
        sections.push({
          type: 'list',
          items: q.options.map((o, oi) => `${oi === q.answer ? '✔ ' : '• '}${o}`),
        })
        if (q.explain) sections.push({ type: 'callout', variant: 'info', text: q.explain })
      })
    }
    if (exam.tf.length) {
      sections.push({ type: 'heading', text: 'ثانيًا: صح وغلط', level: 2 })
      exam.tf.forEach((q, i) => {
        sections.push({ type: 'paragraph', text: `${i + 1}. ${q.q} — الإجابة: ${q.answer ? 'صح' : 'غلط'}` })
        if (q.explain) sections.push({ type: 'callout', variant: 'info', text: q.explain })
      })
    }
    if (exam.essay.length) {
      sections.push({ type: 'heading', text: 'ثالثًا: مقالي', level: 2 })
      exam.essay.forEach((q, i) => {
        sections.push({ type: 'paragraph', text: `${i + 1}. ${q.q}` })
        sections.push({ type: 'callout', variant: 'success', text: `الإجابة النموذجية: ${q.model}` })
      })
    }
    if (exam.tricks?.length) {
      sections.push({ type: 'heading', text: 'تريكات وقواعد سريعة', level: 2 })
      sections.push({ type: 'list', items: exam.tricks })
    }
    if (exam.plan?.length) {
      sections.push({ type: 'heading', text: 'خطة التركيز', level: 2 })
      sections.push({ type: 'list', items: exam.plan })
    }
    return saveSpecPdf(
      { title: exam.title, pages: [{ sections }] },
      `exam-${Date.now()}.pdf`
    )
  }

  function restart() {
    setAnswers({ mcq: {}, tf: {}, essay: {} })
    setResult(null)
  }

  return (
    <div className="rise">
      <PageHeader
        icon={ClipboardCheck}
        title="امتحانات مصححة"
        sub="امتحان شامل اختياري ومقالي وصح وغلط، بيتصحح فورًا، ويقولك إيه اللي تركز عليه وإزاي."
      />

      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] gap-4 items-start">
        <Card className="space-y-4">
          <Material
            value={text}
            onChange={setText}
            label="الملف أو المنهج"
            placeholder="ارفع ملف المنهج/الدرس أو الصق المحتوى…"
            rows={4}
          />
          <div>
            <Label>أو اكتب اسم الدرس</Label>
            <Input value={lesson} onChange={setLesson} placeholder="مثال: Unit 3 – Present Perfect / الخلية" />
          </div>
          <div>
            <Label>أنواع الأسئلة</Label>
            <Chips options={TYPES} value={types} onChange={setTypes} multi />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>المستوى</Label>
              <Chips options={LEVELS} value={level} onChange={setLevel} />
            </div>
            <div>
              <Label>عدد الاختياري</Label>
              <Chips options={COUNTS} value={mcqCount} onChange={setMcqCount} />
            </div>
          </div>
          <Btn onClick={generate} disabled={busy} className="w-full">
            <Sparkles size={16} /> {busy ? 'بيبني الامتحان…' : 'اعمل الامتحان'}
          </Btn>
          <ErrorNote>{err}</ErrorNote>
        </Card>

        <div className="space-y-3">
          {busy && <Loader label="بنكتب الأسئلة ونجهّز الإجابات…" />}

          {exam && !busy && (
            <>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <h3 className="font-display text-lg font-extrabold">{exam.title}</h3>
                  <div className="text-[12px] text-[#f4eefb]/45">
                    {totalQuestions} سؤال · {totalPoints} درجة · {exam.level}
                  </div>
                </div>
                <div className="flex gap-2">
                  <ExportButton run={download} filename="exam.pdf" label="نزّل الامتحان" />
                  {result && (
                    <Btn variant="soft" onClick={restart} className="!py-2 !min-h-[38px] !text-[12px]">
                      <RotateCcw size={13} /> حل تاني
                    </Btn>
                  )}
                </div>
              </div>

              {result && (
                <div className="rounded-3xl border border-primary/30 bg-primary/[0.08] p-5">
                  <div className="flex items-center gap-4">
                    <div className="relative w-20 h-20 shrink-0">
                      <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                        <circle cx="18" cy="18" r="15.5" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="3.5" />
                        <circle
                          cx="18" cy="18" r="15.5" fill="none" stroke="#F7B754" strokeWidth="3.5"
                          strokeDasharray={`${(result.percent / 100) * 97.4} 97.4`} strokeLinecap="round"
                        />
                      </svg>
                      <div className="absolute inset-0 grid place-items-center font-display font-black text-lg">
                        {result.percent}%
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="font-display font-extrabold text-lg">
                        {result.percent >= 85 ? 'ممتاز يا بطل!' : result.percent >= 60 ? 'كده حلو، محتاج تثبيت' : 'ورينا شغلك تاني'}
                      </div>
                      <div className="text-[13px] text-[#f4eefb]/60">
                        {result.points} من {result.totalPoints} درجة
                      </div>
                    </div>
                  </div>

                  {result.weak.length > 0 && (
                    <div className="mt-3">
                      <div className="text-[12px] font-black text-[#f2789f] mb-1.5">ركز على دول</div>
                      <ul className="space-y-1">
                        {result.weak.slice(0, 4).map((w, i) => (
                          <li key={i} className="text-[13px] text-[#f4eefb]/75 leading-snug">• {w}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {exam.mcq.map((q, i) => {
                const chosen = answers.mcq[i]
                const r = result?.review.find((x) => x.kind === 'mcq' && x.i === i)
                return (
                  <Card key={`m${i}`} className="!p-4">
                    <div className="text-[14.5px] font-bold leading-relaxed mb-2.5">
                      {i + 1}. {q.q}
                    </div>
                    <div className="grid gap-2">
                      {q.options.map((o, oi) => {
                        const isChosen = chosen === oi
                        const isRight = result && oi === q.answer
                        const isWrongPick = result && isChosen && oi !== q.answer
                        return (
                          <button
                            key={oi}
                            type="button"
                            onClick={() => !result && setAnswers((a) => ({ ...a, mcq: { ...a.mcq, [i]: oi } }))}
                            className={`text-right rounded-2xl border px-3.5 py-2.5 text-[13.5px] transition flex items-center gap-2 ${
                              isRight
                                ? 'border-[#60d6bd] bg-[#60d6bd]/15'
                                : isWrongPick
                                ? 'border-[#f2789f] bg-[#f2789f]/15'
                                : isChosen
                                ? 'border-primary bg-primary/10'
                                : 'border-white/12 hover:bg-white/5'
                            }`}
                          >
                            <span className="shrink-0 w-5 h-5 rounded-full border border-white/25 grid place-items-center text-[10.5px]">
                              {isRight ? <Check size={12} /> : isWrongPick ? <X size={12} /> : ['أ', 'ب', 'ج', 'د'][oi] || oi + 1}
                            </span>
                            <span className="leading-snug">{o}</span>
                          </button>
                        )
                      })}
                    </div>
                    {r?.explain && (
                      <div className="mt-2.5 rounded-xl bg-white/[0.05] px-3 py-2 text-[12.5px] text-[#f4eefb]/70 leading-relaxed">
                        {r.explain}
                      </div>
                    )}
                  </Card>
                )
              })}

              {exam.tf.map((q, i) => {
                const chosen = answers.tf[i]
                return (
                  <Card key={`t${i}`} className="!p-4">
                    <div className="text-[14.5px] font-bold leading-relaxed mb-2.5">
                      {exam.mcq.length + i + 1}. {q.q}
                    </div>
                    <div className="flex gap-2">
                      {[true, false].map((v) => {
                        const isChosen = chosen === v
                        const isRight = result && v === q.answer
                        return (
                          <button
                            key={String(v)}
                            type="button"
                            onClick={() => !result && setAnswers((a) => ({ ...a, tf: { ...a.tf, [i]: v } }))}
                            className={`flex-1 rounded-2xl border py-2.5 text-[13.5px] font-bold transition ${
                              isRight
                                ? 'border-[#60d6bd] bg-[#60d6bd]/15'
                                : isChosen
                                ? 'border-primary bg-primary/10'
                                : 'border-white/12 hover:bg-white/5'
                            }`}
                          >
                            {v ? 'صح' : 'غلط'}
                          </button>
                        )
                      })}
                    </div>
                    {result && q.explain && (
                      <div className="mt-2 rounded-xl bg-white/[0.05] px-3 py-2 text-[12.5px] text-[#f4eefb]/70 leading-relaxed">
                        {q.explain}
                      </div>
                    )}
                  </Card>
                )
              })}

              {exam.essay.map((q, i) => {
                const r = result?.review.find((x) => x.kind === 'essay' && x.i === i)
                return (
                  <Card key={`e${i}`} className="!p-4">
                    <div className="text-[14.5px] font-bold leading-relaxed mb-2">
                      {exam.mcq.length + exam.tf.length + i + 1}. {q.q}
                    </div>
                    <div className="text-[11.5px] text-[#f4eefb]/40 mb-2">
                      من {ESSAY_POINTS} درجات
                    </div>
                    {!result ? (
                      <textarea
                        value={answers.essay[i] || ''}
                        onChange={(e) => setAnswers((a) => ({ ...a, essay: { ...a.essay, [i]: e.target.value } }))}
                        rows={4}
                        placeholder="اكتب إجابتك هنا…"
                        className="w-full rounded-2xl bg-black/25 border border-white/10 px-3.5 py-2.5 text-[14px] outline-none focus:border-primary/60 resize-y"
                      />
                    ) : (
                      <div className="space-y-2">
                        <div className="rounded-xl bg-white/[0.05] px-3 py-2 text-[13px] whitespace-pre-wrap">
                          <span className="text-[11px] font-black text-[#f4eefb]/40 block mb-1">إجابتك ({r?.score ?? 0}/{ESSAY_POINTS})</span>
                          {r?.mine}
                        </div>
                        <div className="rounded-xl bg-[#60d6bd]/10 border border-[#60d6bd]/25 px-3 py-2 text-[13px] leading-relaxed">
                          <span className="text-[11px] font-black text-[#60d6bd] block mb-1">الإجابة النموذجية</span>
                          {q.model}
                        </div>
                        {r?.explain && (
                          <div className="text-[12.5px] text-[#f4eefb]/70 leading-relaxed">
                            تصحيح: {r.explain}
                          </div>
                        )}
                      </div>
                    )}
                  </Card>
                )
              })}

              {!result && (
                <Btn onClick={grade} disabled={grading || answeredCount === 0} className="w-full">
                  <ClipboardCheck size={16} />
                  {grading ? 'بنصحّح…' : `صحّح الامتحان (${answeredCount}/${totalQuestions} متجاوب)`}
                </Btn>
              )}

              {(exam.hard?.length > 0 || exam.tricks?.length > 0 || exam.plan?.length > 0) && (
                <Card className="!bg-secondary/[0.06] !border-secondary/25 space-y-3">
                  {exam.hard?.length > 0 && (
                    <div>
                      <div className="text-[12px] font-black text-secondary mb-1">أصعب النقاط والتريكات</div>
                      <ul className="space-y-1">
                        {exam.hard.map((h, i) => (
                          <li key={i} className="text-[13.5px] text-[#f4eefb]/80 leading-relaxed">• {h}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {exam.tricks?.length > 0 && (
                    <div>
                      <div className="text-[12px] font-black text-primary mb-1">تريكات الحل</div>
                      <ul className="space-y-1">
                        {exam.tricks.map((h, i) => (
                          <li key={i} className="text-[13.5px] text-[#f4eefb]/80 leading-relaxed">• {h}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {exam.plan?.length > 0 && (
                    <div>
                      <div className="text-[12px] font-black text-[#9b8cff] mb-1">أفضل طريقة تثبّت بيها المعلومة دي</div>
                      <ul className="space-y-1">
                        {exam.plan.map((h, i) => (
                          <li key={i} className="text-[13.5px] text-[#f4eefb]/80 leading-relaxed">• {h}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </Card>
              )}
            </>
          )}

          {!exam && !busy && (
            <Empty icon={ClipboardCheck} title="مفيش امتحان لسه" sub="حدد الملف أو اسم الدرس، اختار أنواع الأسئلة والمستوى، واضغط «اعمل الامتحان»." />
          )}
        </div>
      </div>

      {history.length > 0 && (
        <div className="mt-6">
          <h3 className="font-display text-lg font-extrabold mb-3">نتايجك الأخيرة</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {history.map((h) => (
              <div key={h.id} className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-[13.5px] truncate">{h.title}</div>
                  <div
                    className={`font-display font-black text-[15px] ${
                      h.percent >= 80 ? 'text-[#60d6bd]' : h.percent >= 50 ? 'text-primary' : 'text-[#f2789f]'
                    }`}
                  >
                    {h.percent}%
                  </div>
                </div>
                <div className="text-[11.5px] text-[#f4eefb]/40 mt-1">
                  {new Date(h.createdAt).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' })} · {h.points}/{h.totalPoints} درجة
                </div>
                <div className="flex justify-end mt-1.5">
                  <Btn
                    variant="ghost"
                    className="!py-1 !min-h-[30px] !text-[11.5px]"
                    onClick={async () => { await db.delete('examResults', h.id).catch(() => {}); refreshHistory() }}
                  >
                    <Trash2 size={12} /> حذف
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

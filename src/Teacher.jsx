import { useEffect, useState } from 'react'
import { ai } from '../lib/ai'
import { db } from '../lib/db'
import { audio } from '../lib/audio'
import Material from '../components/Material'
import ExportButton, { saveSpecPdf } from '../components/ExportButton'
import { Card, Btn, PageHeader, Loader, ErrorNote, Empty, Input, TA, Label } from '../components/Ui'
import { MonitorPlay, Sparkles, ChevronRight, ChevronLeft, Volume2, Pencil } from 'lucide-react'

export default function Teacher() {
  const [text, setText] = useState('')
  const [topic, setTopic] = useState('')
  const [lesson, setLesson] = useState(null)
  const [idx, setIdx] = useState(0)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [note, setNote] = useState('')
  const [speaking, setSpeaking] = useState(false)

  const step = lesson?.steps?.[idx]

  useEffect(() => {
    if (!lesson || !step) return
    const key = `${lesson.id || 'new'}-${idx}`
    db.get('teacherNotes', key)
      .then((r) => setNote(r?.text || ''))
      .catch(() => setNote(''))
  }, [lesson, idx, step])

  async function saveNote(value) {
    setNote(value)
    if (!lesson || !step) return
    const key = `${lesson.id || 'new'}-${idx}`
    db.upsert('teacherNotes', { text: value, lessonTitle: lesson.title, step: idx }, key).catch(() => {})
  }

  async function generate() {
    const source = text.trim()
    if (source.length < 10 && topic.trim().length < 3) {
      return setErr('ارفع الملف أو اكتب اسم الدرس الأول.')
    }
    setErr('')
    setBusy(true)
    try {
      const { json } = await ai.run(
        `انت مدرس بيشرح على سبورة، بأسلوب مصري بسيط جدًا ومحبب.
الدرس: ${topic || 'من المحتوى المرفق'}
المحتوى:
"""
${source.slice(0, 6000) || topic}
"""
قسّم الدرس لحد 6 خطوات تعليمية مرتّبة. ارجع JSON:
{"title":"عنوان الدرس","steps":[{"heading":"عنوان الخطوة","board":["سطر قصير يتكتب على السبورة","سطر تاني","سطر تالت"],"say":"شرح مسموع بالمصري ٣ أو ٤ جمل، كأنك بتكلم الطالب، فيه مثال وتشبيه بسيط"}]}
الكلام على السبورة قصير جدًا (٦ كلمات كحد أقصى للسطر)، والشرح المسموع دافئ وبسيط.`,
        { json: true }
      )
      if (!json?.steps?.length) return setErr('الشرح مطلعش، جرّب تاني.')
      const l = { title: json.title || topic || 'شرح الدرس', steps: json.steps }
      const row = await db.insert('lessons', l).catch(() => null)
      setLesson({ ...l, id: row?.id })
      setIdx(0)
    } catch (e) {
      setErr(e?.say || 'حصلت مشكلة، جرّب تاني.')
    } finally {
      setBusy(false)
    }
  }

  async function speak() {
    if (!step?.say || speaking) return
    const player = new Audio()
    setSpeaking(true)
    try {
      const { url } = await audio.speak(step.say, { voice: 'hamida' })
      player.src = url
      player.onended = () => setSpeaking(false)
      await player.play()
    } catch (e) {
      setSpeaking(false)
      setErr('الصوت مطلعش، جرّب تاني.')
    }
  }

  function download() {
    if (!lesson) return
    return saveSpecPdf(
      {
        title: lesson.title,
        pages: [
          {
            sections: [
              { type: 'heading', text: lesson.title, level: 1 },
              ...lesson.steps.flatMap((s, i) => [
                { type: 'heading', text: `الخطوة ${i + 1}: ${s.heading}`, level: 2 },
                { type: 'list', items: s.board || [] },
                { type: 'callout', variant: 'info', text: s.say },
              ]),
            ],
          },
        ],
      },
      `lesson-${Date.now()}.pdf`
    )
  }

  return (
    <div className="rise">
      <PageHeader
        icon={MonitorPlay}
        title="سبورة الشرح"
        sub="مدرس بيشرح الدرس على سبورة خطوة بخطوة، بالكتابة وبالصوت بالمصري — وتكتب ملاحظاتك جانب كل خطوة."
      />

      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] gap-4 items-start">
        <Card className="space-y-4">
          <Material
            value={text}
            onChange={setText}
            label="الدرس (ملف / صورة / كتابة)"
            placeholder="ارفع ملف الدرس أو الصق المحتوى…"
            rows={5}
          />
          <div>
            <Label>أو اسم الدرس</Label>
            <Input value={topic} onChange={setTopic} placeholder="مثال: Present Perfect / الانقسام الميتوزي" />
          </div>
          <Btn onClick={generate} disabled={busy} className="w-full">
            <Sparkles size={16} /> ابدأ الشرح
          </Btn>
          <ErrorNote>{err}</ErrorNote>
          <p className="text-[11.5px] text-[#f4eefb]/35 leading-relaxed">
            ملاحظة صريحة: ده مش فيديو — دي سبورة تفاعلية بتتكتب قدامك وبتتشرح بالصوت، وتقدر تنزّلها PDF.
          </p>
        </Card>

        <div className="space-y-3">
          {busy && <Loader label="المدرس بيرتّب السبورة…" />}

          {lesson && step && !busy && (
            <>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="font-display font-extrabold text-[15px]">{lesson.title}</div>
                <ExportButton run={download} filename="lesson.pdf" label="نزّل الشرح" variant="primary" />
              </div>

              <div className="board p-5 md:p-7">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-black text-[#60d6bd]">
                    خطوة {idx + 1} / {lesson.steps.length}
                  </span>
                  <button
                    type="button"
                    onClick={speak}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#60d6bd]/40 px-3 py-1.5 text-[12px] font-bold text-[#60d6bd] hover:bg-[#60d6bd]/10"
                  >
                    <Volume2 size={13} /> {speaking ? 'بيشرح…' : 'اسمع الشرح'}
                  </button>
                </div>

                <h3 className="chalk text-xl md:text-2xl mb-4 text-[#e9fff5]">{step.heading}</h3>

                <div className="space-y-2.5 mb-5">
                  {(step.board || []).map((line, i) => (
                    <div
                      key={i}
                      className="chalk text-[15px] md:text-lg text-[#d8fff0] border-b border-dashed border-[#60d6bd]/20 pb-1.5"
                    >
                      {line}
                    </div>
                  ))}
                </div>

                <p className="text-[13.5px] leading-relaxed text-[#e9fff5]/75">{step.say}</p>
              </div>

              <div className="flex items-center gap-2">
                <Btn variant="soft" onClick={() => setIdx((v) => Math.max(0, v - 1))} className="!px-3" aria-label="السابق">
                  <ChevronRight size={18} />
                </Btn>
                <div className="flex-1 text-center text-[12px] text-[#f4eefb]/40">
                  {idx + 1} من {lesson.steps.length}
                </div>
                <Btn variant="soft" onClick={() => setIdx((v) => Math.min(lesson.steps.length - 1, v + 1))} className="!px-3" aria-label="التالي">
                  <ChevronLeft size={18} />
                </Btn>
              </div>

              <Card>
                <div className="flex items-center gap-2 text-[13px] font-black text-[#f4eefb]/70 mb-2">
                  <Pencil size={14} className="text-primary" /> ملاحظاتي على الخطوة دي
                </div>
                <TA value={note} onChange={saveNote} rows={3} placeholder="اكتب اللي فهمته أو اللي محتاج ترجع له…" />
              </Card>
            </>
          )}

          {!lesson && !busy && (
            <Empty icon={MonitorPlay} title="السبورة فاضية" sub="ارفع ملف الدرس أو اكتب اسمه، واضغط «ابدأ الشرح» — هتلاقي خطوات مكتوبة ومشروحة بالصوت." />
          )}
        </div>
      </div>
    </div>
  )
}

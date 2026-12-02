import { useState } from 'react'
import { ai } from '../lib/ai'
import { db } from '../lib/db'
import Material from '../components/Material'
import ExportButton, { saveSpecPdf } from '../components/ExportButton'
import { Card, Btn, PageHeader, Loader, ErrorNote, Empty, Label, Chips } from '../components/Ui'
import { Presentation, Sparkles, ChevronRight, ChevronLeft, Shapes } from 'lucide-react'

const COUNTS = [
  { value: 5, label: '٥ شرائح' },
  { value: 7, label: '٧ شرائح' },
  { value: 10, label: '١٠ شرائح' },
]

export default function Slides() {
  const [text, setText] = useState('')
  const [count, setCount] = useState(7)
  const [deck, setDeck] = useState(null)
  const [idx, setIdx] = useState(0)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function generate() {
    const source = text.trim()
    if (source.length < 12) return setErr('ارفع الملف أو الصق الدرس الأول.')
    setErr('')
    setBusy(true)
    try {
      const { json } = await ai.run(
        `اعمل عرض شرائح (presentation) للمراجعة السريعة من المحتوى ده:
"""
${source.slice(0, 7000)}
"""
ارجع JSON: {"title":"عنوان العرض","slides":[{"title":"عنوان الشريحة","points":["نقطة قصيرة","نقطة قصيرة","نقطة قصيرة"],"figure":"وصف الشكل أو الرسمة أو الجدول اللي المفروض يترسم على الشريحة دي (سطرين)","tip":"جملة واحدة تثبّت المعلومة"}]}
عدد الشرائح: ${count}. النقاط قصيرة جدًا (٥ كلمات كحد أقصى). أول شريحة تعريف وأخر شريحة ملخص.
بأسلوب مصري مبسط، ولو المادة إنجليزي اكتب النقاط بالإنجليزي واشرح بالعربي.`,
        { json: true }
      )
      if (!json?.slides?.length) return setErr('الشرائح مطلعتش، جرّب تاني.')
      const d = { title: json.title || 'عرض الدرس', slides: json.slides }
      setDeck(d)
      setIdx(0)
      await db.insert('slides', d).catch(() => {})
    } catch (e) {
      setErr(e?.say || 'حصلت مشكلة، جرّب تاني.')
    } finally {
      setBusy(false)
    }
  }

  function download() {
    if (!deck) return
    const pages = deck.slides.map((s) => ({
      sections: [
        { type: 'heading', text: s.title, level: 1 },
        { type: 'list', items: s.points || [] },
        ...(s.figure ? [{ type: 'callout', variant: 'info', text: `الشكل: ${s.figure}` }] : []),
        ...(s.tip ? [{ type: 'callout', variant: 'success', text: s.tip }] : []),
      ],
    }))
    return saveSpecPdf(
      { title: deck.title, pages: pages },
      `slides-${Date.now()}.pdf`
    )
  }

  const slide = deck?.slides?.[idx]

  return (
    <div className="rise">
      <PageHeader
        icon={Presentation}
        title="شرائح الدروس"
        sub="حوّل أي درس لشرائح منظمة بالكلام والأشكال والملخص، تقراها أو تنزّلها."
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
            <Label>عدد الشرائح</Label>
            <Chips options={COUNTS} value={count} onChange={setCount} />
          </div>
          <Btn onClick={generate} disabled={busy} className="w-full">
            <Sparkles size={16} /> اعمل الشرائح
          </Btn>
          <ErrorNote>{err}</ErrorNote>
        </Card>

        <div className="space-y-3">
          {busy && <Loader label="بنرتّب الدرس في شرائح…" />}

          {deck && slide && !busy && (
            <>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="font-display font-extrabold text-[15px]">{deck.title}</div>
                <ExportButton run={download} filename="slides.pdf" label="نزّل الشرائح" variant="primary" />
              </div>

              <div className="rounded-3xl border border-white/12 bg-gradient-to-bl from-[#241a44] to-[#12102a] p-5 md:p-7 min-h-[320px] flex flex-col">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-black text-primary">
                    شريحة {idx + 1} / {deck.slides.length}
                  </span>
                  <Presentation size={16} className="text-[#f4eefb]/30" />
                </div>
                <h3 className="font-display text-xl md:text-2xl font-black leading-tight mb-3">
                  {slide.title}
                </h3>
                <ul className="space-y-2">
                  {(slide.points || []).map((p, i) => (
                    <li key={i} className="flex items-start gap-2 text-[14px] leading-relaxed text-[#f4eefb]/85">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                      {p}
                    </li>
                  ))}
                </ul>

                {slide.figure && (
                  <div className="mt-4 rounded-2xl border border-dashed border-secondary/40 bg-secondary/[0.07] p-3">
                    <div className="flex items-center gap-1.5 text-[11px] font-black text-secondary mb-1">
                      <Shapes size={12} /> الشكل التوضيحي
                    </div>
                    <p className="text-[12.5px] text-[#f4eefb]/70 leading-relaxed">{slide.figure}</p>
                  </div>
                )}

                {slide.tip && (
                  <div className="mt-auto pt-4 text-[12.5px] text-primary/90">💡 {slide.tip}</div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Btn variant="soft" onClick={() => setIdx((v) => Math.max(0, v - 1))} className="!px-3" aria-label="السابق">
                  <ChevronRight size={18} />
                </Btn>
                <div className="flex-1 flex justify-center gap-1.5 flex-wrap">
                  {deck.slides.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setIdx(i)}
                      className={`w-2.5 h-2.5 rounded-full transition ${i === idx ? 'bg-primary scale-125' : 'bg-white/20'}`}
                      aria-label={`شريحة ${i + 1}`}
                    />
                  ))}
                </div>
                <Btn variant="soft" onClick={() => setIdx((v) => Math.min(deck.slides.length - 1, v + 1))} className="!px-3" aria-label="التالي">
                  <ChevronLeft size={18} />
                </Btn>
              </div>

              <div className="grid gap-2">
                {deck.slides.map((s, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setIdx(i)}
                    className={`text-right rounded-2xl border px-3.5 py-2.5 transition ${
                      i === idx ? 'border-primary/50 bg-primary/[0.08]' : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
                    }`}
                  >
                    <span className="text-[11px] text-[#f4eefb]/35 font-bold">{i + 1}</span>
                    <span className="text-[13px] font-bold mr-2">{s.title}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {!deck && !busy && (
            <Empty icon={Presentation} title="مفيش شرائح لسه" sub="ارفع ملف الدرس، اختار عدد الشرائح، ودوس «اعمل الشرائح»." />
          )}
        </div>
      </div>
    </div>
  )
}

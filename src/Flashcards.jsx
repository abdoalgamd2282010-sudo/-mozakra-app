import { useEffect, useState } from 'react'
import { ai } from '../lib/ai'
import { db } from '../lib/db'
import Material from '../components/Material'
import ExportButton, { saveSpecPdf } from '../components/ExportButton'
import { Card, Btn, PageHeader, Loader, ErrorNote, Empty, Label, Chips } from '../components/Ui'
import { Layers, Sparkles, ChevronRight, ChevronLeft, Check, RotateCcw, Trash2 } from 'lucide-react'

const COUNT_OPTS = [
  { value: 8, label: '٨ بطاقات' },
  { value: 12, label: '١٢ بطاقة' },
  { value: 20, label: '٢٠ بطاقة' },
]

export default function Flashcards() {
  const [text, setText] = useState('')
  const [count, setCount] = useState(12)
  const [deck, setDeck] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [i, setI] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [known, setKnown] = useState({})
  const [saved, setSaved] = useState([])
  const [showAll, setShowAll] = useState(false)

  useEffect(() => { refresh() }, [])

  async function refresh() {
    try {
      setSaved((await db.select('cards', {}, { order: '-createdAt', limit: 12 })) || [])
    } catch (e) { /* لا شيء */ }
  }

  async function generate() {
    const source = text.trim()
    if (source.length < 12) return setErr('اكتب الدرس أو ارفع الملف الأول.')
    setErr('')
    setBusy(true)
    try {
      const { json } = await ai.run(
        `اعمل بطاقات تعليمية (flashcards) من المحتوى ده:
"""
${source.slice(0, 7000)}
"""
ارجع JSON: {"title":"عنوان قصير","cards":[{"front":"سؤال أو مصطلح قصير","back":"الإجابة في سطرين كحد أقصى","hint":"تلميح صغير يساعد على التذكر"}]}
عدد البطاقات: ${count}. غطّي أهم النقاط والمصطلحات والتواريخ والقواعد. بأسلوب مصري مبسط.`,
        { json: true }
      )
      if (!json?.cards?.length) return setErr('البطاقات مطلعتش، جرّب تاني.')
      const d = { title: json.title || 'بطاقات', cards: json.cards }
      setDeck(d)
      setI(0)
      setFlipped(false)
      setKnown({})
      await db.insert('cards', d).catch(() => {})
      refresh()
    } catch (e) {
      setErr(e?.say || 'حصلت مشكلة، جرّب تاني.')
    } finally {
      setBusy(false)
    }
  }

  function mark(ok) {
    setKnown((k) => ({ ...k, [i]: ok }))
    setFlipped(false)
    setTimeout(() => setI((v) => Math.min(v + 1, (deck?.cards?.length || 1) - 1)), 120)
  }

  function download() {
    if (!deck) return
    return saveSpecPdf(
      {
        title: deck.title,
        pages: [
          {
            sections: [
              { type: 'heading', text: deck.title, level: 1 },
              { type: 'paragraph', text: `${deck.cards.length} بطاقة — اسأل نفسك السؤال الأول ثم غطّي الإجابة.` },
              {
                type: 'table',
                columns: [
                  { header: 'السؤال / المصطلح', key: 'front' },
                  { header: 'الإجابة', key: 'back' },
                ],
                rows: deck.cards.map((c) => ({ front: c.front, back: c.back })),
              },
            ],
          },
        ],
      },
      `flashcards-${Date.now()}.pdf`
    )
  }

  async function remove(id) {
    try {
      await db.delete('cards', id)
      if (deck?.id === id) setDeck(null)
      refresh()
    } catch (e) { /* لا شيء */ }
  }

  const card = deck?.cards?.[i]
  const knownCount = Object.values(known).filter(Boolean).length
  const progress = deck ? Math.round(((i + 1) / deck.cards.length) * 100) : 0

  return (
    <div className="rise">
      <PageHeader
        icon={Layers}
        title="بطاقات تعليمية"
        sub="ارفع الملف ويطلع لك بطاقات سؤال/إجابة، تقلبها، تعلّم اللي عرفته، وتنزّلها."
      />

      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-4 items-start">
        <Card className="space-y-4">
          <Material
            value={text}
            onChange={setText}
            label="المادة"
            placeholder="ارفع ملف PDF أو صورة، أو الصق الدرس هنا…"
            rows={5}
          />
          <div>
            <Label>عدد البطاقات</Label>
            <Chips options={COUNT_OPTS} value={count} onChange={setCount} />
          </div>
          <Btn onClick={generate} disabled={busy} className="w-full">
            <Sparkles size={16} /> اعمل البطاقات
          </Btn>
          <ErrorNote>{err}</ErrorNote>
        </Card>

        <div className="space-y-3">
          {busy && <Loader label="بنلخّص المادة في بطاقات…" />}

          {deck && card && !busy && (
            <>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="text-[12.5px] text-[#f4eefb]/50">
                  {i + 1} / {deck.cards.length} · عرفت {knownCount}
                </div>
                <div className="flex gap-2">
                  <Btn variant="ghost" className="!py-2 !min-h-[38px] !text-[12px]" onClick={() => setShowAll((v) => !v)}>
                    {showAll ? 'بطاقة بطاقة' : 'اعرض الكل'}
                  </Btn>
                  <ExportButton run={download} filename="flashcards.pdf" label="نزّل PDF" variant="primary" />
                </div>
              </div>

              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
              </div>

              {!showAll && (
                <>
                  <button
                    type="button"
                    onClick={() => setFlipped((f) => !f)}
                    className={`w-full text-right rounded-3xl border p-6 min-h-[230px] flex flex-col justify-center transition ${
                      flipped
                        ? 'bg-secondary/10 border-secondary/40'
                        : 'bg-white/[0.05] border-white/12 hover:bg-white/[0.08]'
                    }`}
                  >
                    <div className="text-[11px] font-black text-[#f4eefb]/35 mb-2">
                      {flipped ? 'الإجابة' : 'السؤال'}
                    </div>
                    <div className="font-display text-[19px] md:text-2xl font-extrabold leading-snug">
                      {flipped ? card.back : card.front}
                    </div>
                    {!flipped && card.hint && (
                      <div className="text-[12.5px] text-primary/80 mt-3">تلميح: {card.hint}</div>
                    )}
                    <div className="text-[11.5px] text-[#f4eefb]/35 mt-4">اضغط لـ{flipped ? 'ترجع للسؤال' : 'تشوف الإجابة'}</div>
                  </button>

                  <div className="flex items-center gap-2">
                    <Btn
                      variant="soft"
                      onClick={() => { setI((v) => Math.max(0, v - 1)); setFlipped(false) }}
                      className="!px-3"
                      aria-label="السابق"
                    >
                      <ChevronRight size={18} />
                    </Btn>
                    <Btn variant="danger" onClick={() => mark(false)} className="flex-1">
                      لسه مش ثابتة
                    </Btn>
                    <Btn variant="mint" onClick={() => mark(true)} className="flex-1">
                      <Check size={16} /> عرفتها
                    </Btn>
                    <Btn
                      variant="soft"
                      onClick={() => { setI((v) => Math.min(deck.cards.length - 1, v + 1)); setFlipped(false) }}
                      className="!px-3"
                      aria-label="التالي"
                    >
                      <ChevronLeft size={18} />
                    </Btn>
                  </div>

                  {i === deck.cards.length - 1 && (
                    <div className="rounded-2xl bg-primary/10 border border-primary/25 px-4 py-3 text-[13.5px]">
                      خلصت البطاقات — عرفت {knownCount} من {deck.cards.length}. راجع اللي فاتك بعد شوية.{' '}
                      <button
                        type="button"
                        onClick={() => { setI(0); setFlipped(false); setKnown({}) }}
                        className="inline-flex items-center gap-1 text-primary font-bold"
                      >
                        <RotateCcw size={12} /> من الأول
                      </button>
                    </div>
                  )}
                </>
              )}

              {showAll && (
                <div className="space-y-2">
                  {deck.cards.map((c, idx) => (
                    <div key={idx} className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                      <div className="text-[11px] text-primary font-black mb-1">بطاقة {idx + 1}</div>
                      <div className="font-bold text-[14px]">{c.front}</div>
                      <div className="text-[13.5px] text-[#f4eefb]/65 mt-1.5 leading-relaxed">{c.back}</div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {!deck && !busy && (
            <Empty icon={Layers} title="مفيش بطاقات لسه" sub="ارفع ملفك، اختار العدد، ودوس «اعمل البطاقات» — البطاقات هتظهر هنا جاهزة للتحميل." />
          )}
        </div>
      </div>

      {saved.length > 0 && (
        <div className="mt-6">
          <h3 className="font-display text-lg font-extrabold mb-3">بطاقاتي المحفوظة</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {saved.map((d) => (
              <div key={d.id} className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                <div className="font-bold text-[13.5px] line-clamp-2">{d.title}</div>
                <div className="text-[11.5px] text-[#f4eefb]/40 mt-1">{d.cards?.length || 0} بطاقة</div>
                <div className="flex gap-2 mt-2.5">
                  <Btn
                    variant="soft"
                    className="!py-1.5 !min-h-[34px] !text-[12px]"
                    onClick={() => { setDeck(d); setI(0); setFlipped(false); setKnown({}); setShowAll(false) }}
                  >
                    افتح
                  </Btn>
                  <Btn variant="danger" className="!py-1.5 !min-h-[34px] !text-[12px]" onClick={() => remove(d.id)}>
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

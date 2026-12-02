import { useState } from 'react'
import { ai } from '../lib/ai'
import Material from '../components/Material'
import ExportButton, { saveSpecPdf } from '../components/ExportButton'
import { Card, Btn, PageHeader, Loader, ErrorNote, Empty, Chips, Label } from '../components/Ui'
import { BookOpen, Sparkles } from 'lucide-react'

const MODES = [
  { value: 'words', label: 'كلمات ومعاني' },
  { value: 'sheet', label: 'شرح ملزمة' },
  { value: 'both', label: 'الاتنين' },
]

export default function Vocab() {
  const [text, setText] = useState('')
  const [mode, setMode] = useState('both')
  const [data, setData] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [picked, setPicked] = useState({})

  async function generate() {
    const source = text.trim()
    if (source.length < 8) return setErr('الصق الكلمات أو ارفع الملزمة الأول.')
    setErr('')
    setBusy(true)
    setData(null)
    setPicked({})
    try {
      const { json } = await ai.run(
        `انت مدرس بيحوّل ملازم وكلمات لدرس بسيط يثبت في الدماغ.
المطلوب: ${mode === 'words' ? 'اشرح كل كلمة أو مصطلح' : mode === 'sheet' ? 'اشرح الملزمة كلها' : 'اشرح الكلمات والملزمة'}.
المحتوى:
"""
${source.slice(0, 7000)}
"""
ارجع JSON:
{
 "title":"عنوان قصير",
 "summary":"ملخص الملزمة في ٤ سطور بالمصري (لو فيه ملزمة)",
 "items":[{"word":"الكلمة أو المصطلح","meaning":"المعنى بالمصري","sentence":"جملة إنجليزي أو مثال","note":"تلميح أو حيلة حفظ"}],
 "sections":[{"head":"عنوان الفكرة","body":"شرح مبسط بالمصري"}],
 "questions":[{"q":"سؤال على المحتوى","options":["أ","ب","ج"],"answer":0,"explain":"السبب بالمصري"}]
}
اعمل من 8 لـ 15 عنصر في items، وجزئين لثلاثة في sections، و5 أسئلة.`,
        { json: true }
      )
      if (!json) return setErr('الملزمة مطلعتش، جرّب تاني.')
      setData(json)
    } catch (e) {
      setErr(e?.say || 'حصلت مشكلة، جرّب تاني.')
    } finally {
      setBusy(false)
    }
  }

  function download() {
    if (!data) return
    const sections = [{ type: 'heading', text: data.title || 'ملزمة', level: 1 }]
    if (data.summary) sections.push({ type: 'paragraph', text: data.summary })
    ;(data.sections || []).forEach((s) => {
      sections.push({ type: 'heading', text: s.head, level: 2 })
      sections.push({ type: 'paragraph', text: s.body })
    })
    if (data.items?.length) {
      sections.push({ type: 'heading', text: 'الكلمات والمصطلحات', level: 2 })
      sections.push({
        type: 'table',
        columns: [
          { header: 'الكلمة', key: 'word' },
          { header: 'المعنى', key: 'meaning' },
          { header: 'مثال', key: 'sentence' },
        ],
        rows: data.items.map((i) => ({ word: i.word, meaning: i.meaning, sentence: i.sentence })),
      })
    }
    if (data.questions?.length) {
      sections.push({ type: 'heading', text: 'أسئلة على الملزمة', level: 2 })
      data.questions.forEach((q, i) => {
        sections.push({ type: 'paragraph', text: `${i + 1}. ${q.q}` })
        sections.push({ type: 'list', items: (q.options || []).map((o, oi) => `${oi === q.answer ? '✔ ' : '• '}${o}`) })
      })
    }
    return saveSpecPdf({ title: data.title, pages: [{ sections }] }, `vocab-${Date.now()}.pdf`)
  }

  return (
    <div className="rise">
      <PageHeader
        icon={BookOpen}
        title="كلمات وملازم"
        sub="الصق كلمات أو ارفع ملزمة PDF، وتطلع لك شرح مبسط وأمثلة وأسئلة — وتنزّلها PDF."
      />

      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] gap-4 items-start">
        <Card className="space-y-4">
          <Material
            value={text}
            onChange={setText}
            label="الكلمات أو الملزمة"
            placeholder="الصق قائمة الكلمات أو ارفع ملزمة PDF/صورة…"
            rows={6}
          />
          <div>
            <Label>تحب نشرح إيه؟</Label>
            <Chips options={MODES} value={mode} onChange={setMode} />
          </div>
          <Btn onClick={generate} disabled={busy} className="w-full">
            <Sparkles size={16} /> {busy ? 'بنشتغل…' : 'اشرح وحوّلها لدرس'}
          </Btn>
          <ErrorNote>{err}</ErrorNote>
        </Card>

        <div className="space-y-3">
          {busy && <Loader label="بنقرا الملزمة ونبسّطها…" />}

          {data && !busy && (
            <>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="font-display font-extrabold text-[16px]">{data.title}</h3>
                <ExportButton run={download} filename="vocab.pdf" label="نزّل الملزمة" variant="primary" />
              </div>

              {data.summary && (
                <Card className="!bg-primary/[0.07] !border-primary/25">
                  <p className="text-[14px] leading-relaxed">{data.summary}</p>
                </Card>
              )}

              {(data.sections || []).map((s, i) => (
                <Card key={i}>
                  <div className="font-display font-extrabold text-[14.5px] mb-1">{s.head}</div>
                  <p className="text-[13.5px] text-[#f4eefb]/75 leading-relaxed whitespace-pre-wrap">{s.body}</p>
                </Card>
              ))}

              {data.items?.length > 0 && (
                <Card>
                  <div className="text-[13px] font-black text-[#f4eefb]/70 mb-2">الكلمات والمعاني</div>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {data.items.map((it, i) => (
                      <div key={i} className="rounded-2xl bg-white/[0.04] border border-white/10 px-3 py-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[13.5px]" dir="ltr">{it.word}</span>
                          <span className="text-[12px] text-primary text-left">{it.meaning}</span>
                        </div>
                        {it.sentence && (
                          <div className="text-[11.5px] text-[#f4eefb]/45 mt-0.5" dir="ltr" style={{ textAlign: 'left' }}>
                            {it.sentence}
                          </div>
                        )}
                        {it.note && <div className="text-[11.5px] text-[#f4eefb]/55 mt-1">💡 {it.note}</div>}
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {data.questions?.length > 0 && (
                <Card className="space-y-3">
                  <div className="text-[13px] font-black text-[#f4eefb]/70">اختبر نفسك</div>
                  {data.questions.map((q, i) => (
                    <div key={i}>
                      <div className="text-[13.5px] font-bold mb-1.5">{i + 1}. {q.q}</div>
                      <div className="grid gap-1.5">
                        {(q.options || []).map((o, oi) => {
                          const show = picked[i] != null
                          return (
                            <button
                              key={oi}
                              type="button"
                              onClick={() => setPicked((p) => (p[i] != null ? p : { ...p, [i]: oi }))}
                              className={`text-right rounded-xl border px-3 py-2 text-[12.5px] transition ${
                                show && oi === q.answer
                                  ? 'border-[#60d6bd] bg-[#60d6bd]/15'
                                  : picked[i] === oi
                                  ? 'border-[#f2789f] bg-[#f2789f]/15'
                                  : 'border-white/12 hover:bg-white/5'
                              }`}
                            >
                              {o}
                            </button>
                          )
                        })}
                      </div>
                      {picked[i] != null && q.explain && (
                        <div className="mt-1.5 text-[12px] text-[#f4eefb]/60">{q.explain}</div>
                      )}
                    </div>
                  ))}
                </Card>
              )}
            </>
          )}

          {!data && !busy && (
            <Empty icon={BookOpen} title="لسه مفيش ملزمة" sub="الصق الكلمات أو ارفع الملف، واختار تحب نشرح إيه، ودوس الزر." />
          )}
        </div>
      </div>
    </div>
  )
}

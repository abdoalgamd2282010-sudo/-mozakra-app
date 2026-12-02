import { useEffect, useRef, useState } from 'react'
import { ai } from '../lib/ai'
import { db } from '../lib/db'
import Material from '../components/Material'
import ExportButton from '../components/ExportButton'
import { Card, Btn, PageHeader, Chips, Loader, ErrorNote, Label, Empty, Input } from '../components/Ui'
import { Network, Sparkles, Trash2, Save } from 'lucide-react'

const PALETTES = [
  { value: 'غروب', colors: ['#F7B754', '#60D6BD', '#F2789F', '#9B8CFF', '#6BCBFF', '#FF8B6B'] },
  { value: 'بحر', colors: ['#3E8BFF', '#60D6BD', '#2C6E9B', '#7EC8E3', '#4F7CAC', '#86E3CE'] },
  { value: 'نبيتي', colors: ['#D64550', '#F08A5D', '#B83B5E', '#F9A26C', '#C44536', '#E8A87C'] },
  { value: 'رمادي', colors: ['#5C5470', '#7D6E98', '#4A4458', '#9A8FB0', '#3D3548', '#B0A8BF'] },
]

const SHAPES = [
  { value: 'شجري', label: 'شجري' },
  { value: 'فقاعات', label: 'فقاعات' },
  { value: 'شمسي', label: 'شمسي' },
]

export default function MindMap() {
  const [text, setText] = useState('')
  const [shape, setShape] = useState('شجري')
  const [palette, setPalette] = useState('غروب')
  const [map, setMap] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [saved, setSaved] = useState([])
  const sheetRef = useRef(null)

  const colors = PALETTES.find((p) => p.value === palette)?.colors || PALETTES[0].colors

  async function loadSaved() {
    try {
      const rows = await db.select('maps', {}, { order: '-createdAt', limit: 12 })
      setSaved(rows || [])
    } catch (e) { /* لا شيء */ }
  }
  useEffect(() => { loadSaved() }, [])

  async function generate() {
    const source = text.trim()
    if (source.length < 12) {
      setErr('اكتب الدرس أو ارفع الملف الأول.')
      return
    }
    setErr('')
    setBusy(true)
    try {
      const { json } = await ai.run(
        `انت مدرس خبير في الخرائط الذهنية. اعمل خريطة ذهنية للمحتوى ده:
"""
${source.slice(0, 7000)}
"""
ارجع JSON بالشكل بالظبط:
{"title":"عنوان قصير للموضوع","branches":[{"name":"اسم الفرع","children":["نقطة قصيرة","نقطة قصيرة"]}]}
قواعد: من 5 لـ 7 فروع، كل فرع من 3 لـ 5 نقاط، كل نقطة 4 كلمات كحد أقصى، بأسلوب مصري مبسط.
لو المادة إنجليزي، اكتب النقاط بالإنجليزي وحط المعنى بالعربي بين قوسين لو مهم.`,
        { json: true }
      )
      if (!json?.branches?.length) {
        setErr('الخريطة مطلعتش مظبوطة. جرّب تدوس تاني أو ترفع ملف أوضح.')
        return
      }
      const fresh = { title: json.title || 'خريطة ذهنية', branches: json.branches, shape, palette }
      setMap(fresh)
      await db.insert('maps', { ...fresh, source: source.slice(0, 400) }).catch(() => {})
      loadSaved()
    } catch (e) {
      setErr(e?.say || 'حصلت مشكلة، جرّب تاني.')
    } finally {
      setBusy(false)
    }
  }

  async function remove(id) {
    try {
      await db.delete('maps', id)
      setSaved((s) => s.filter((m) => m.id !== id))
      if (map?.id === id) setMap(null)
    } catch (e) { /* لا شيء */ }
  }

  return (
    <div className="rise">
      <PageHeader
        icon={Network}
        title="خرائط ذهنية"
        sub="ارفع ملف أو صورة أو اكتب الدرس، واختار شكل الخريطة ولونها، ونزّلها PDF."
      />

      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-4 items-start">
        <Card className="space-y-4">
          <Material
            value={text}
            onChange={setText}
            label="المادة (ملف / صورة / كتابة)"
            placeholder="مثال: الدرس الأول في الأحياء عن الخلية ومكوناتها…"
            rows={5}
            hint="بنقرا الـ PDF والصور ونحوّلها لنص، وبعدها نعمل الخريطة."
          />

          <div>
            <Label>شكل الخريطة</Label>
            <Chips options={SHAPES} value={shape} onChange={setShape} />
          </div>

          <div>
            <Label>الألوان</Label>
            <div className="flex flex-wrap gap-2">
              {PALETTES.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setPalette(p.value)}
                  className={`rounded-2xl border px-3 py-2 transition ${
                    palette === p.value ? 'border-primary bg-primary/10' : 'border-white/15 hover:bg-white/5'
                  }`}
                >
                  <span className="flex gap-1 mb-1">
                    {p.colors.slice(0, 4).map((c) => (
                      <span key={c} style={{ background: c }} className="w-3.5 h-3.5 rounded-full" />
                    ))}
                  </span>
                  <span className="text-[11.5px] font-bold text-[#f4eefb]/70">{p.value}</span>
                </button>
              ))}
            </div>
          </div>

          <Btn onClick={generate} disabled={busy} className="w-full">
            <Sparkles size={16} /> {busy ? 'بيناكلّم المذاكرة…' : 'اعمل الخريطة'}
          </Btn>
          <ErrorNote>{err}</ErrorNote>
        </Card>

        <div className="space-y-3">
          {busy && <Loader label="بنرتّب الأفكار ونرسم الخريطة…" />}

          {map && !busy && (
            <>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[12.5px] text-[#f4eefb]/45">الخريطة جاهزة — تقدر تنزّلها PDF</span>
                <ExportButton
                  elementRef={sheetRef}
                  filename={`mindmap-${Date.now()}.pdf`}
                  label="نزّل الخريطة PDF"
                  variant="primary"
                />
              </div>

              <div ref={sheetRef} className="paper p-4 md:p-6">
                <h3
                  className="font-display text-lg md:text-2xl font-black text-center mb-4"
                  style={{ color: '#191330' }}
                >
                  {map.title}
                </h3>

                <div className="flex justify-center mb-4">
                  <div
                    className="chalk rounded-full px-5 py-2.5 text-[13px] md:text-[15px] text-center"
                    style={{ background: '#191330', color: '#fffdf7' }}
                  >
                    {map.title}
                  </div>
                </div>

                <div
                  className="grid gap-3"
                  style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))' }}
                >
                  {map.branches.map((b, i) => {
                    const c = colors[i % colors.length]
                    const isBubble = map.shape === 'فقاعات'
                    const isSun = map.shape === 'شمسي'
                    return (
                      <div
                        key={`${b.name}-${i}`}
                        className={isBubble ? 'rounded-[26px] p-3' : 'rounded-2xl p-3'}
                        style={{
                          background: `${c}1f`,
                          border: `1.5px solid ${c}`,
                          borderRightWidth: isBubble ? 6 : 6,
                        }}
                      >
                        <div
                          className={`font-display font-black text-[13px] mb-2 ${
                            isSun ? 'text-center rounded-full py-1.5' : ''
                          }`}
                          style={isSun ? { background: c, color: '#fffdf7' } : { color: '#191330' }}
                        >
                          {b.name}
                        </div>
                        <div className={isBubble ? 'flex flex-wrap gap-1.5' : 'space-y-1.5'}>
                          {(b.children || []).map((ch, j) => (
                            <div
                              key={`${ch}-${j}`}
                              className={`text-[12.5px] leading-snug ${
                                isBubble ? 'rounded-full px-2.5 py-1' : 'flex items-start gap-1.5'
                              }`}
                              style={isBubble ? { background: '#fffdf7', border: `1px solid ${c}` } : {}}
                            >
                              {!isBubble && (
                                <span
                                  className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0"
                                  style={{ background: c }}
                                />
                              )}
                              <span style={{ color: '#2a2244' }}>{ch}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </>
          )}

          {!map && !busy && (
            <Empty
              icon={Network}
              title="لسه مفيش خريطة"
              sub="ارفع ملف أو صورة على الشمال، اختار الشكل واللون، ودوس «اعمل الخريطة» — هتلاقي الخريطة هنا جاهزة للتحميل."
            />
          )}
        </div>
      </div>

      {saved.length > 0 && (
        <div className="mt-6">
          <h3 className="font-display text-lg font-extrabold mb-3 flex items-center gap-2">
            <Save size={16} className="text-primary" /> خرائطي المحفوظة
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {saved.map((m) => (
              <div key={m.id} className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                <div className="font-bold text-[13.5px] leading-snug line-clamp-2">{m.title}</div>
                <div className="text-[11.5px] text-[#f4eefb]/40 mt-1">
                  {m.branches?.length || 0} فروع · {m.shape || 'شجري'}
                </div>
                <div className="flex items-center gap-2 mt-2.5">
                  <Btn variant="soft" className="!py-1.5 !min-h-[34px] !text-[12px]" onClick={() => setMap(m)}>
                    افتح
                  </Btn>
                  <Btn variant="danger" className="!py-1.5 !min-h-[34px] !text-[12px]" onClick={() => remove(m.id)}>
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

import { useState } from 'react'
import { ai } from '../lib/ai'
import { audio } from '../lib/audio'
import { Card, Btn, PageHeader, Chips, Loader, ErrorNote, Empty, Label, TabRow } from '../components/Ui'
import { GraduationCap, Sparkles, Volume2, Check, BookOpen, KeyRound, ListChecks, Headphones } from 'lucide-react'

const TABS = [
  { value: 'how', label: 'إزاي تحل' },
  { value: 'drill', label: 'درّبني' },
  { value: 'words', label: 'كلمات في جمل' },
  { value: 'read', label: 'اقرا معايا' },
]

const HOW = [
  {
    title: 'سؤال الاختيار من متعدد (Vocabulary)',
    color: '#f7b754',
    steps: [
      'اقرا الجملة كلها الأول من غير ما تبص على الاختيارات — افهم الموضوع عن إيه.',
      'حدد نوع الكلمة الناقصة: اسم؟ فعل؟ صفة؟ حرف جر؟ ده بيشيل نص الاختيارات.',
      'بص على الكلمة اللي قبل الفراغ وبعده: هل في a/an/the؟ بعد in/on/at؟ بعد since/for؟',
      'استبعد الاختيارين الواضح إنهم غلط، وبعدين قارن الاتنين الباقيين في الجملة بصوت واطي.',
      'لو لسه مش متأكد: اختار اللي بيتماشى مع زمن الجملة (was/were/has/had).',
      'عمّر السؤال ومتسيبوش فاضي — الاختيار العشوائي فرصته ٢٥٪ مش صفر.',
    ],
  },
  {
    title: 'إزاي تحفظ الكلمات وتثبت في المخ',
    color: '#60d6bd',
    steps: [
      'متحفظش الكلمة لوحدها أبدًا — احفظها جوه جملة كاملة عن حياتك.',
      'اربط الكلمة بصورة أو موقف: "embarrassed" = الموقف اللي حصلت فيه في المدرسة.',
      'اكتب كل كلمة ٣ مرات بإيدك + قولها بصوت عالي مرة.',
      'راجع بعد ١٠ دقايق، بعد يوم، بعد ٣ أيام، بعد أسبوع (spaced repetition) — ٤ مراجعات بس بتثبتها للأبد.',
      'اعمل مجموعة ٧ كلمات يوميًا وبس. ٧ × ٧ = ٤٩ كلمة في الأسبوع.',
      'استخدم الكلمة في محادثة مع المساعد الذكي في نفس اليوم — الاستخدام بيثبت أكتر من الحفظ.',
    ],
  },
  {
    title: 'مش عارف تقرا الكلمة أو الجملة؟',
    color: '#9b8cff',
    steps: [
      'اقسم الكلمة لمقاطع: com-for-ta-ble — اقرا كل مقطع لوحده وبعدين وصلهم.',
      'افتكر إن الإنجليزي مش بيتقرا زي ما بيتكتب: ph = ف، th = ث/ذ، tion = شن، ough = أو.',
      'الجملة: قف عند كل نقطة وفاصلة. متقراش ١٠ كلمات ورا بعض من غير نفس.',
      'اقرا بصوت عالي ٣ مرات: مرة بطيء جدًا، مرة عادي، مرة بسرعة. الأذن بتصحح النطق لوحدها.',
      'لو كلمة وقفتك، متوقفش الجملة كلها — كمّل من الكلمة اللي بعدها وارجع بعدين.',
      'اسمع النص من "اسمع" في تاب اقرا معايا وكرّر وراه — shadowing.',
    ],
  },
  {
    title: 'التريكات اللي بتلخبط أولى ثانوي',
    color: '#f2789f',
    steps: [
      'since + نقطة زمن (2019) / for + مدة (three years) — بتتحفظ كصورة مش كقاعدة.',
      'Present Perfect (has/have + p.p) مع خبر لسه أثره موجود، Past Simple مع وقت محدد انتهى.',
      'used to + مصدر (كان بيعمل)، be used to + ing (متعود على).',
      'If + present simple → will (حقيقة/احتمال)، If + past → would (خيال).',
      'الجملة اللي فيها "yesterday / last / ago" مينفعش يكون فيها present perfect خالص.',
      'في Reading: السؤال بيرجع لنفس ترتيب الفقرات — دور على الكلمة المفتاحية في النص.',
    ],
  },
]

const DRILL_TOPICS = [
  { value: 'Grammar', label: 'Grammar قواعد' },
  { value: 'Vocabulary', label: 'Vocabulary كلمات' },
  { value: 'Reading', label: 'Reading قراءة' },
  { value: 'Situations', label: 'Situations مواقف' },
  { value: 'Writing', label: 'Writing تعبير' },
]

const COUNTS = [
  { value: 5, label: '٥' },
  { value: 8, label: '٨' },
  { value: 12, label: '١٢' },
]

export default function English1() {
  const [tab, setTab] = useState('how')

  return (
    <div className="rise">
      <PageHeader
        icon={GraduationCap}
        title="إنجليزي أولى ثانوي"
        sub="إزاي تحل، وإزاي تحفظ الكلمات، وإزاي تقرا — وامتحن نفسك كتير لغاية ما السؤال يبقى سهل."
      >
        <TabRow value={tab} onChange={setTab} tabs={TABS} />
      </PageHeader>

      {tab === 'how' && (
        <div className="grid md:grid-cols-2 gap-3">
          {HOW.map((h) => (
            <Card key={h.title} className="space-y-2.5">
              <div className="flex items-center gap-2">
                <KeyRound size={16} style={{ color: h.color }} />
                <h3 className="font-display font-extrabold text-[15px]">{h.title}</h3>
              </div>
              <ol className="space-y-1.5">
                {h.steps.map((s, i) => (
                  <li key={i} className="flex items-start gap-2 text-[13px] leading-relaxed text-[#f4eefb]/78">
                    <span
                      className="shrink-0 grid place-items-center w-5 h-5 rounded-full text-[10.5px] font-black mt-0.5"
                      style={{ background: `${h.color}22`, color: h.color }}
                    >
                      {i + 1}
                    </span>
                    {s}
                  </li>
                ))}
              </ol>
            </Card>
          ))}
        </div>
      )}

      {tab === 'drill' && <Drill />}
      {tab === 'words' && <Words />}
      {tab === 'read' && <Read />}
    </div>
  )
}

/* ────────────── تدريب ────────────── */
function Drill() {
  const [topic, setTopic] = useState('Grammar')
  const [count, setCount] = useState(8)
  const [qs, setQs] = useState([])
  const [passage, setPassage] = useState('')
  const [picked, setPicked] = useState({})
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function generate() {
    setBusy(true)
    setErr('')
    setQs([])
    setPassage('')
    setPicked({})
    try {
      const { json } = await ai.run(
        `You are an Egyptian secondary-school English examiner (first year secondary, Egypt).
Create ${count} exam-style questions on "${topic}" at easy-to-medium level, the way they appear in the Egyptian exam.
Return JSON: {"questions":[{"q":"question","options":["a","b","c","d"],"answer":0,"why":"سبب الإجابة الصح بالمصري","steps":["خطوة الحل ١","خطوة ٢","خطوة ٣"],"trap":"التريكة اللي بتلخبط الطلبة"}]}
For Reading make a short passage first in a field "passage" and base the questions on it. Keep Arabic explanations in Egyptian dialect.`,
        { json: true }
      )
      if (!json?.questions?.length) return setErr('الأسئلة مطلعتش، جرّب تاني.')
      setQs(json.questions)
      setPassage(json.passage || '')
    } catch (e) {
      setErr(e?.say || 'حصلت مشكلة، جرّب تاني.')
    } finally {
      setBusy(false)
    }
  }

  const right = qs.filter((q, i) => picked[i] != null && picked[i] === q.answer).length
  const answered = Object.keys(picked).length

  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] gap-4 items-start">
      <Card className="space-y-4">
        <div>
          <Label>نوع التدريب</Label>
          <Chips options={DRILL_TOPICS} value={topic} onChange={setTopic} />
        </div>
        <div>
          <Label>عدد الأسئلة</Label>
          <Chips options={COUNTS} value={count} onChange={setCount} />
        </div>
        <Btn onClick={generate} disabled={busy} className="w-full">
          <Sparkles size={16} /> {busy ? 'بنجهّز…' : 'هاتلي أسئلة'}
        </Btn>
        <ErrorNote>{err}</ErrorNote>
        <p className="text-[11.5px] text-[#f4eefb]/35 leading-relaxed">
          كل سؤال بيجيلك مع خطوات الحل والتريكة — عشان تتعلم الطريقة، مش تحفظ الإجابة.
        </p>
      </Card>

      <div className="space-y-3">
        {busy && <Loader label="بنكتب أسئلة على طريقة الامتحان…" />}

        {passage && (
          <Card className="!bg-secondary/[0.05] !border-secondary/20">
            <div className="text-[12px] font-black text-secondary mb-1">النص</div>
            <p className="text-[13.5px] leading-relaxed" dir="ltr" style={{ textAlign: 'left' }}>{passage}</p>
          </Card>
        )}

        {qs.map((q, i) => (
          <Card key={i} className="!p-4">
            <div className="text-[14px] font-bold leading-relaxed mb-2" dir="ltr" style={{ textAlign: 'left' }}>
              {i + 1}. {q.q}
            </div>
            <div className="grid gap-1.5">
              {(q.options || []).map((o, oi) => {
                const isPicked = picked[i] === oi
                const show = picked[i] != null
                const isRight = oi === q.answer
                return (
                  <button
                    key={oi}
                    type="button"
                    dir="ltr"
                    onClick={() => setPicked((p) => ({ ...p, [i]: oi }))}
                    className={`text-left rounded-xl border px-3 py-2 text-[13px] transition ${
                      show && isRight
                        ? 'border-[#60d6bd] bg-[#60d6bd]/15'
                        : show && isPicked
                        ? 'border-[#f2789f] bg-[#f2789f]/15'
                        : 'border-white/12 hover:bg-white/5'
                    }`}
                  >
                    {o}
                  </button>
                )
              })}
            </div>
            {picked[i] != null && (
              <div className="mt-2 space-y-1.5">
                <div className="text-[12.5px] text-[#f4eefb]/70">{q.why}</div>
                {q.steps?.length > 0 && (
                  <div className="rounded-xl bg-white/[0.05] px-3 py-2">
                    <div className="text-[11px] font-black text-primary mb-1">خطوات الحل</div>
                    <ol className="space-y-0.5">
                      {q.steps.map((s, si) => (
                        <li key={si} className="text-[12px] text-[#f4eefb]/70">{si + 1}. {s}</li>
                      ))}
                    </ol>
                  </div>
                )}
                {q.trap && <div className="text-[12px] text-[#f2789f]">⚠ {q.trap}</div>}
              </div>
            )}
          </Card>
        ))}

        {answered > 0 && (
          <div className="rounded-2xl border border-primary/25 bg-primary/[0.08] px-4 py-3 text-[13.5px]">
            جاوبت {answered} من {qs.length} — صح {right}. كمّل الباقي وشوف خطوات كل غلطة.
          </div>
        )}

        {qs.length === 0 && !busy && (
          <Empty icon={ListChecks} title="لسه مفيش أسئلة" sub="اختار النوع والعدد ودوس «هاتلي أسئلة» — وكل سؤال هيجيلك بخطوات حله." />
        )}
      </div>
    </div>
  )
}

/* ────────────── كلمات في جمل ────────────── */
function Words() {
  const [words, setWords] = useState([])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function generate() {
    setBusy(true)
    setErr('')
    setWords([])
    try {
      const { json } = await ai.run(
        `You are an Egyptian English teacher for first-year secondary students.
Pick 10 high-frequency exam words (units of first year secondary) and teach them through sentences.
Return JSON: {"words":[{"word":"word","say":"النطق بحروف عربي مقربة","meaning":"المعنى بالمصري","sentence":"sentence in English about a teenager's life","sentenceAr":"ترجمة الجملة","trick":"حيلة تثبيت قصيرة بالمصري (تشبيه أو كلمة شبهها)"}]}`,
        { json: true }
      )
      if (!json?.words?.length) return setErr('الكلمات مطلعتش، جرّب تاني.')
      setWords(json.words)
    } catch (e) {
      setErr(e?.say || 'حصلت مشكلة، جرّب تاني.')
    } finally {
      setBusy(false)
    }
  }

  async function say(word) {
    const player = new Audio()
    try {
      const { url } = await audio.speak(word, { voice: 'rachel' })
      player.src = url
      await player.play()
    } catch (e) { /* الصوت مش متاح */ }
  }

  return (
    <div className="space-y-3">
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-display font-extrabold text-[15px]">١٠ كلمات جديدة، كل واحدة في جملة</div>
          <div className="text-[12px] text-[#f4eefb]/45">مع النطق بالعربي وحيلة تثبيت — دوس «هات كلمات» كل يوم.</div>
        </div>
        <Btn onClick={generate} disabled={busy}>
          <Sparkles size={16} /> {busy ? '…' : 'هات كلمات'}
        </Btn>
      </Card>

      <ErrorNote>{err}</ErrorNote>
      {busy && <Loader label="بنختار كلمات من منهج أولى ثانوي…" />}

      <div className="grid md:grid-cols-2 gap-2.5">
        {words.map((w, i) => (
          <Card key={i} className="!p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display font-black text-[17px]" dir="ltr">{w.word}</span>
              <button
                type="button"
                onClick={() => say(w.word)}
                className="inline-flex items-center gap-1 rounded-full border border-white/15 px-2.5 py-1 text-[11.5px] text-[#f4eefb]/60 hover:text-primary"
              >
                <Volume2 size={12} /> اسمع
              </button>
            </div>
            <div className="text-[12px] text-primary mt-0.5">النطق: {w.say} · {w.meaning}</div>
            <div className="mt-2 rounded-xl bg-black/25 border border-white/10 px-3 py-2">
              <div className="text-[13px]" dir="ltr" style={{ textAlign: 'left' }}>{w.sentence}</div>
              <div className="text-[11.5px] text-[#f4eefb]/45 mt-1">{w.sentenceAr}</div>
            </div>
            {w.trick && <div className="mt-2 text-[12px] text-[#f4eefb]/60">💡 {w.trick}</div>}
          </Card>
        ))}
      </div>

      {words.length === 0 && !busy && (
        <Empty icon={BookOpen} title="مفيش كلمات لسه" sub="دوس «هات كلمات» وهتلاقي ١٠ كلمات بجملها وحيلة حفظها." />
      )}
    </div>
  )
}

/* ────────────── اقرا معايا ────────────── */
function Read() {
  const [data, setData] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [lines, setLines] = useState([])

  async function generate() {
    setBusy(true)
    setErr('')
    setData(null)
    setLines([])
    try {
      const { json } = await ai.run(
        `You are an English reading coach for an Egyptian first-year secondary student who struggles to read words and sentences.
Return JSON: {"title":"short title","passage":"a short passage, 90-120 words, easy level, British spelling","breakdown":[{"line":"one sentence from the passage","say":"النطق بالعربي للجملة بطريقة مبسطة","meaning":"معناها بالمصري","hardWords":[{"w":"word","say":"النطق بالعربي","m":"المعنى"}]}],"questions":[{"q":"question","options":["a","b","c"],"answer":0,"explain":"سبب بالمصري"}]}
Make the breakdown cover the whole passage sentence by sentence (6-8 sentences). 3 questions.`,
        { json: true }
      )
      if (!json?.passage) return setErr('النص مطلعش، جرّب تاني.')
      setData(json)
    } catch (e) {
      setErr(e?.say || 'حصلت مشكلة، جرّب تاني.')
    } finally {
      setBusy(false)
    }
  }

  async function play(text) {
    const player = new Audio()
    try {
      const { url } = await audio.speak(text, { voice: 'rachel' })
      player.src = url
      await player.play()
    } catch (e) { /* الصوت مش متاح */ }
  }

  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] gap-4 items-start">
      <Card className="space-y-3">
        <div className="flex items-center gap-2">
          <Headphones size={16} className="text-secondary" />
          <div className="font-display font-extrabold text-[15px]">نص جديد كل مرة</div>
        </div>
        <p className="text-[12.5px] text-[#f4eefb]/55 leading-relaxed">
          بنقسّم النص جملة جملة، مع نطقها بالعربي، معناها بالمصري، والكلمات الصعبة — وبعدها أسئلة فهم.
        </p>
        <Btn onClick={generate} disabled={busy} className="w-full">
          <Sparkles size={16} /> {busy ? '…' : 'هاتلي نص'}
        </Btn>
        <ErrorNote>{err}</ErrorNote>
      </Card>

      <div className="space-y-3">
        {busy && <Loader label="بنكتب نص سهل ونقسّمه…" />}

        {data && !busy && (
          <>
            <Card>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-extrabold text-[15px]">{data.title}</h3>
                <Btn variant="soft" onClick={() => play(data.passage)} className="!py-1.5 !min-h-[34px] !text-[12px]">
                  <Volume2 size={13} /> اسمع النص
                </Btn>
              </div>
              <p className="text-[14px] leading-relaxed mt-2" dir="ltr" style={{ textAlign: 'left' }}>{data.passage}</p>
            </Card>

            <div className="space-y-2">
              {(data.breakdown || []).map((b, i) => (
                <Card key={i} className="!p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-[13.5px] font-semibold" dir="ltr" style={{ textAlign: 'left' }}>{b.line}</div>
                    <button
                      type="button"
                      onClick={() => play(b.line)}
                      className="shrink-0 text-[#f4eefb]/40 hover:text-primary"
                      aria-label="اسمع الجملة"
                    >
                      <Volume2 size={14} />
                    </button>
                  </div>
                  <div className="text-[12px] text-primary mt-1">النطق: {b.say}</div>
                  <div className="text-[12px] text-[#f4eefb]/60 mt-0.5">{b.meaning}</div>
                  {b.hardWords?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {b.hardWords.map((h, hi) => (
                        <span key={hi} className="rounded-full bg-white/[0.06] border border-white/10 px-2 py-1 text-[11px]" dir="ltr">
                          <b>{h.w}</b> — {h.say} · {h.m}
                        </span>
                      ))}
                    </div>
                  )}
                </Card>
              ))}
            </div>

            {data.questions?.length > 0 && (
              <Card className="space-y-3">
                <div className="text-[13px] font-black text-[#f4eefb]/70">أسئلة الفهم</div>
                {data.questions.map((q, i) => (
                  <div key={i}>
                    <div className="text-[13.5px] font-bold mb-1.5" dir="ltr" style={{ textAlign: 'left' }}>{i + 1}. {q.q}</div>
                    <div className="grid gap-1.5">
                      {(q.options || []).map((o, oi) => (
                        <button
                          key={oi}
                          type="button"
                          dir="ltr"
                          onClick={() => setLines((p) => (p[i] != null ? p : { ...p, [i]: oi }))}
                          className={`text-left rounded-xl border px-3 py-2 text-[12.5px] transition ${
                            lines[i] != null && oi === q.answer
                              ? 'border-[#60d6bd] bg-[#60d6bd]/15'
                              : lines[i] === oi
                              ? 'border-[#f2789f] bg-[#f2789f]/15'
                              : 'border-white/12 hover:bg-white/5'
                          }`}
                        >
                          {o}
                        </button>
                      ))}
                    </div>
                    {lines[i] != null && q.explain && (
                      <div className="mt-1.5 text-[12px] text-[#f4eefb]/60">{q.explain}</div>
                    )}
                  </div>
                ))}
              </Card>
            )}
          </>
        )}

        {!data && !busy && (
          <Empty icon={BookOpen} title="لسه مفيش نص" sub="دوس «هاتلي نص» وهتلاقي نص مع نطق كل جملة بالعربي وأسئلة فهم." />
        )}
      </div>
    </div>
  )
}

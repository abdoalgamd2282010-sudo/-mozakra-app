import { useState } from 'react'
import { ai } from '../lib/ai'
import { audio } from '../lib/audio'
import { Card, Btn, PageHeader, Chips, Loader, ErrorNote, Empty, Label, TabRow, TA } from '../components/Ui'
import ChatBox from '../components/ChatBox'
import { Languages, Sparkles, Volume2, PenLine, Mic, BookOpen, Headphones, Check, RotateCcw } from 'lucide-react'

const LEVELS = [
  { value: 'A2', label: 'A2 مبتدئ' },
  { value: 'B1', label: 'B1 متوسط' },
  { value: 'B2', label: 'B2 متقدم' },
]

const SKILLS = [
  { value: 'reading', label: 'قراءة Reading', icon: BookOpen, color: '#60d6bd' },
  { value: 'listening', label: 'استماع Listening', icon: Headphones, color: '#9b8cff' },
  { value: 'writing', label: 'كتابة Writing', icon: PenLine, color: '#f7b754' },
  { value: 'speaking', label: 'محادثة Speaking', icon: Mic, color: '#f2789f' },
]

const COACH = `You are "Coach Mizo", a friendly British English coach for Egyptian learners.
Speak in English at the learner's level (simple sentences, clear), then add ONE short Arabic (Egyptian) hint in brackets if they seem lost.
Rules: keep replies under 90 words, correct their mistakes gently by repeating the right form, ask one follow-up question every turn, and always give them a short phrase to repeat out loud.
Use British spelling (colour, organisation, practise as a verb).`

export default function EnglishCourse() {
  const [tab, setTab] = useState('path')
  const [level, setLevel] = useState('A2')
  const [skill, setSkill] = useState(null)
  const [lesson, setLesson] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [picked, setPicked] = useState({})
  const [myWriting, setMyWriting] = useState('')
  const [feedback, setFeedback] = useState(null)
  const [checking, setChecking] = useState(false)

  async function generate(s) {
    setSkill(s)
    setErr('')
    setBusy(true)
    setLesson(null)
    setFeedback(null)
    setPicked({})
    setMyWriting('')
    try {
      const label = SKILLS.find((x) => x.value === s)?.label || s
      const { json } = await ai.run(
        `You are a British English teacher. Create ONE short lesson (about 7 minutes) at CEFR level ${level}.
Skill: ${label}.
Return JSON exactly:
{"title":"lesson title in English","intro":"one line in Arabic (Egyptian) explaining what we practise","text":"the English passage for reading/listening (level ${level}, 90-130 words, British spelling) OR empty if writing/speaking","vocab":[{"en":"word","ar":"المعنى بالمصري","example":"example sentence in English"}],"questions":[{"q":"question in English","options":["a","b","c"],"answer":0,"explain":"short Arabic explanation why"}],"writing":{"prompt":"the writing task in English + Arabic hint","tips":["tip 1","tip 2"]},"speaking":{"phrase":"a sentence to practise out loud","tip":"Arabic pronunciation tip"}}
Make 5 vocab items, 4 questions. Keep the Arabic simple Egyptian dialect.`,
        { json: true }
      )
      if (!json) return setErr('الدرس مطلعش، جرّب تاني.')
      setLesson(json)
    } catch (e) {
      setErr(e?.say || 'حصلت مشكلة، جرّب تاني.')
    } finally {
      setBusy(false)
    }
  }

  async function listen() {
    if (!lesson?.text) return
    const player = new Audio()
    try {
      const { url } = await audio.speak(lesson.text, { voice: 'rachel' })
      player.src = url
      await player.play()
    } catch (e) {
      setErr('الصوت مطلعش، جرّب تاني.')
    }
  }

  async function speakPhrase() {
    if (!lesson?.speaking?.phrase) return
    const player = new Audio()
    try {
      const { url } = await audio.speak(lesson.speaking.phrase, { voice: 'adam' })
      player.src = url
      await player.play()
    } catch (e) {
      setErr('الصوت مطلعش، جرّب تاني.')
    }
  }

  async function checkWriting() {
    if (myWriting.trim().length < 15) return setErr('اكتب ٣ سطور على الأقل وانا أصححلك.')
    setErr('')
    setChecking(true)
    try {
      const { json } = await ai.run(
        `You are a British English writing examiner. Student level ${level}.
Task: ${lesson?.writing?.prompt || 'free writing'}
Student text:
"""
${myWriting.slice(0, 3000)}
"""
Return JSON: {"score":85,"corrections":[{"wrong":"...","right":"...","why":"سبب بسيط بالمصري"}],"rewritten":"نسخة محسّنة من كلامه بنفس المعنى (British English)","nextTip":"نصيحة واحدة للتحسن"}
score من 100. كن مشجع.`,
        { json: true }
      )
      if (!json) return setErr('التصحيح مطلعش، جرّب تاني.')
      setFeedback(json)
    } catch (e) {
      setErr(e?.say || 'حصلت مشكلة، جرّب تاني.')
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="rise">
      <PageHeader
        icon={Languages}
        title="كورس الإنجليزي A2 → B2"
        sub="مسار كامل بالقراءة والكتابة والاستماع والمحادثة، بالإنجليزي البريطاني، مع مدرب بيكلمك بالصوت."
      >
        <TabRow
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'path', label: 'مسار التعلم' },
            { value: 'talk', label: 'محادثة صوتية' },
          ]}
        />
      </PageHeader>

      {tab === 'path' && (
        <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] gap-4 items-start">
          <Card className="space-y-4">
            <div>
              <Label>مستواك الحالي</Label>
              <Chips options={LEVELS} value={level} onChange={setLevel} />
            </div>
            <div>
              <Label>اختار مهارة نشتغل عليها</Label>
              <div className="grid grid-cols-2 gap-2">
                {SKILLS.map((s) => {
                  const Icon = s.icon
                  return (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() => generate(s.value)}
                      disabled={busy}
                      className={`rounded-2xl border p-3 text-right transition ${
                        skill === s.value
                          ? 'border-primary bg-primary/10'
                          : 'border-white/12 bg-white/[0.04] hover:bg-white/[0.08]'
                      }`}
                    >
                      <Icon size={18} style={{ color: s.color }} />
                      <div className="mt-1.5 text-[12.5px] font-bold leading-snug">{s.label}</div>
                    </button>
                  )
                })}
              </div>
            </div>
            <ErrorNote>{err}</ErrorNote>
            <p className="text-[11.5px] text-[#f4eefb]/35 leading-relaxed">
              كل درس بيتبني على مستواك: نص بالإنجليزي البريطاني، كلمات بمعانيها بالمصري، أسئلة فورية، وتصحيح لكتابتك.
            </p>
          </Card>

          <div className="space-y-3">
            {busy && <Loader label="بنحضّر درسك…" />}

            {lesson && !busy && (
              <>
                <Card>
                  <h3 className="font-display text-lg font-extrabold">{lesson.title}</h3>
                  <p className="text-[13px] text-[#f4eefb]/60 mt-1">{lesson.intro}</p>

                  {lesson.text && (
                    <div className="mt-3 rounded-2xl bg-black/25 border border-white/10 p-3.5">
                      <p className="text-[14px] leading-relaxed text-[#f4eefb]/90" dir="ltr" style={{ textAlign: 'left' }}>
                        {lesson.text}
                      </p>
                      <div className="mt-2.5">
                        <Btn variant="soft" onClick={listen} className="!py-2 !min-h-[38px] !text-[12px]">
                          <Volume2 size={14} /> اسمع النص
                        </Btn>
                      </div>
                    </div>
                  )}

                  {lesson.speaking?.phrase && (
                    <div className="mt-3 rounded-2xl border border-[#f2789f]/30 bg-[#f2789f]/10 p-3.5">
                      <div className="text-[11px] font-black text-[#f2789f] mb-1">جملة اتدرب عليها بصوت عالي</div>
                      <p className="text-[15px] font-bold" dir="ltr" style={{ textAlign: 'left' }}>
                        {lesson.speaking.phrase}
                      </p>
                      <p className="text-[12px] text-[#f4eefb]/60 mt-1">{lesson.speaking.tip}</p>
                      <div className="mt-2">
                        <Btn variant="soft" onClick={speakPhrase} className="!py-2 !min-h-[38px] !text-[12px]">
                          <Volume2 size={14} /> اسمعها
                        </Btn>
                      </div>
                    </div>
                  )}
                </Card>

                {lesson.vocab?.length > 0 && (
                  <Card>
                    <div className="text-[13px] font-black text-[#f4eefb]/70 mb-2">كلمات الدرس</div>
                    <div className="space-y-2">
                      {lesson.vocab.map((v, i) => (
                        <div key={i} className="rounded-2xl bg-white/[0.04] border border-white/10 px-3 py-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[14px]" dir="ltr">{v.en}</span>
                            <span className="text-[12.5px] text-primary">{v.ar}</span>
                          </div>
                          <div className="text-[12px] text-[#f4eefb]/50 mt-0.5" dir="ltr" style={{ textAlign: 'left' }}>
                            {v.example}
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                )}

                {lesson.questions?.length > 0 && (
                  <Card className="space-y-3">
                    <div className="text-[13px] font-black text-[#f4eefb]/70">أسئلة الدرس</div>
                    {lesson.questions.map((q, i) => (
                      <div key={i}>
                        <div className="text-[14px] font-bold mb-1.5" dir="ltr" style={{ textAlign: 'left' }}>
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
                        {picked[i] != null && q.explain && (
                          <div className="mt-1.5 text-[12px] text-[#f4eefb]/60">{q.explain}</div>
                        )}
                      </div>
                    ))}
                  </Card>
                )}

                {lesson.writing?.prompt && (
                  <Card>
                    <div className="flex items-center gap-2 text-[13px] font-black text-[#f4eefb]/70 mb-2">
                      <PenLine size={14} className="text-primary" /> تمرين الكتابة
                    </div>
                    <p className="text-[13.5px] mb-1">{lesson.writing.prompt}</p>
                    {lesson.writing.tips?.length > 0 && (
                      <ul className="mb-2 space-y-0.5">
                        {lesson.writing.tips.map((t, i) => (
                          <li key={i} className="text-[12px] text-[#f4eefb]/50">• {t}</li>
                        ))}
                      </ul>
                    )}
                    <TA value={myWriting} onChange={setMyWriting} rows={4} placeholder="Write your answer in English…" />
                    <div className="mt-2">
                      <Btn onClick={checkWriting} disabled={checking} className="!py-2.5 !text-[13px]">
                        <Sparkles size={15} /> {checking ? 'بيصحح…' : 'صحّح كتابتي'}
                      </Btn>
                    </div>

                    {feedback && (
                      <div className="mt-3 space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="font-display text-2xl font-black text-primary">{feedback.score}</span>
                          <span className="text-[12px] text-[#f4eefb]/50">من 100</span>
                        </div>
                        {(feedback.corrections || []).map((c, i) => (
                          <div key={i} className="rounded-xl bg-white/[0.05] px-3 py-2 text-[12.5px]">
                            <span className="line-through text-[#f2789f]" dir="ltr">{c.wrong}</span>
                            <span className="mx-1.5">→</span>
                            <span className="text-[#60d6bd] font-bold" dir="ltr">{c.right}</span>
                            <div className="text-[11.5px] text-[#f4eefb]/55 mt-0.5">{c.why}</div>
                          </div>
                        ))}
                        {feedback.rewritten && (
                          <div className="rounded-xl border border-[#60d6bd]/25 bg-[#60d6bd]/[0.08] px-3 py-2 text-[12.5px]" dir="ltr" style={{ textAlign: 'left' }}>
                            {feedback.rewritten}
                          </div>
                        )}
                        {feedback.nextTip && <div className="text-[12.5px] text-[#f4eefb]/65">💡 {feedback.nextTip}</div>}
                      </div>
                    )}
                  </Card>
                )}

                <Btn variant="soft" onClick={() => generate(skill)} className="w-full">
                  <RotateCcw size={15} /> درس تاني في نفس المهارة
                </Btn>
              </>
            )}

            {!lesson && !busy && (
              <Empty
                icon={Languages}
                title="اختار مهارة تبدأ بيها"
                sub="اضغط على قراءة أو استماع أو كتابة أو محادثة، وهنبني لك درس على مستواك بالظبط."
              />
            )}
          </div>
        </div>
      )}

      {tab === 'talk' && (
        <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-3.5 flex flex-col" style={{ height: 'calc(var(--visual-height, 100dvh) - 300px)', minHeight: 420 }}>
          <div className="shrink-0 flex items-center gap-2 mb-2">
            <div className="grid place-items-center w-9 h-9 rounded-2xl bg-[#f2789f]/15 text-[#f2789f]">
              <Mic size={17} />
            </div>
            <div>
              <div className="font-display font-extrabold text-[14.5px]">Coach Mizo — محادثة إنجليزي</div>
              <div className="text-[11px] text-[#f4eefb]/45">اتكلم بالمايك وهو هيرد عليك ويكتب لك الصح</div>
            </div>
          </div>
          <div className="flex-1 min-h-0">
            <ChatBox
              collection="engMsgs"
              system={`${COACH}\nThe learner's level is ${level}.`}
              greeting="Hi! I'm Coach Mizo 🙌 Let's talk in English — press the mic and say anything, mistakes are totally fine. What did you do today? (اضغط المايك واتكلم عادي جدًا)"
              suggestions={['Tell me about your day', 'Help me practise for school', 'Explain the difference between past simple and present perfect']}
              voice="rachel"
              placeholder="Type in English, or press the mic…"
            />
          </div>
        </div>
      )}
    </div>
  )
}

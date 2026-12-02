import { useEffect, useRef, useState } from 'react'
import { ai } from '../lib/ai'
import { db } from '../lib/db'
import { audio } from '../lib/audio'
import { Btn } from './Ui'
import { Send, Mic, Volume2, Square } from 'lucide-react'

export default function ChatBox({
  collection,
  system,
  greeting,
  suggestions = [],
  voice = 'hamida',
  placeholder = 'اكتب سؤالك…',
}) {
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [recording, setRecording] = useState(false)
  const [err, setErr] = useState('')
  const [speakingId, setSpeakingId] = useState(null)
  const recorderRef = useRef(null)
  const endRef = useRef(null)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    db.select(collection, {}, { order: 'createdAt' })
      .then((rows) => mounted.current && setMessages(rows || []))
      .catch(() => {})
      .finally(() => mounted.current && setLoading(false))
    return () => { mounted.current = false }
  }, [collection])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, sending])

  async function send(textArg) {
    const text = (textArg ?? input).trim()
    if (!text || sending) return
    setInput('')
    setErr('')
    setSending(true)
    const optimistic = { id: `tmp-${Date.now()}`, role: 'user', content: text }
    const history = [...messages, optimistic]
    setMessages(history)
    try {
      db.insert(collection, { role: 'user', content: text }).catch(() => {})
      const reply = await ai.chat({
        system,
        messages: history.slice(-24).map((m) => ({ role: m.role, content: m.content })),
      })
      const asst = { id: `tmp-a-${Date.now()}`, role: 'assistant', content: reply.text }
      setMessages((prev) => [...prev, asst])
      db.insert(collection, { role: 'assistant', content: reply.text }).catch(() => {})
    } catch (e) {
      setErr('الرد مظبطش، جرّب تبعت تاني.')
    } finally {
      setSending(false)
    }
  }

  async function toggleRecord() {
    if (recording) {
      setRecording(false)
      try {
        const rec = recorderRef.current
        recorderRef.current = null
        if (!rec) return
        const { text } = await rec.stop()
        if (text && text.trim()) send(text.trim())
      } catch (e) {
        setErr('مش سامع التسجيل، جرّب تاني.')
      }
      return
    }
    if (!audio.isSupported) {
      setErr('الميكروفون مش متاح على الجهاز ده.')
      return
    }
    try {
      setErr('')
      recorderRef.current = await audio.record()
      setRecording(true)
    } catch (e) {
      setErr('محتاج إذن الميكروفون.')
    }
  }

  async function speak(msg) {
    if (speakingId === msg.id) return
    const player = new Audio()
    setSpeakingId(msg.id)
    try {
      const { url } = await audio.speak(msg.content, { voice })
      player.src = url
      await player.play()
      player.onended = () => setSpeakingId(null)
    } catch (e) {
      setSpeakingId(null)
      setErr('الصوت مطلعش، جرّب تاني.')
    }
  }

  const shown = messages.length === 0 && greeting
    ? [{ id: 'greeting', role: 'assistant', content: greeting, virtual: true }]
    : messages

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pb-3">
        {loading && <div className="text-center text-[13px] text-[#f4eefb]/40 py-6">بيفتح الدفتر…</div>}

        {shown.map((m) => (
          <div key={m.id} className={m.role === 'user' ? 'flex justify-start' : 'flex justify-end'}>
            <div className={`max-w-[86%] ${m.role === 'user' ? 'order-1' : ''}`}>
              <div
                className={`rounded-3xl px-4 py-3 text-[15px] leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-primary text-[#1c1330] font-semibold rounded-br-lg'
                    : 'bg-white/[0.06] border border-white/10 rounded-bl-lg'
                }`}
              >
                {m.content}
              </div>
              {m.role === 'assistant' && msgHasVoice(m) && (
                <button
                  type="button"
                  onClick={() => speak(m)}
                  className="mt-1.5 inline-flex items-center gap-1.5 text-[12px] text-[#f4eefb]/45 hover:text-primary"
                >
                  <Volume2 size={13} /> {speakingId === m.id ? 'بيتكلم…' : 'اسمع الرد'}
                </button>
              )}
            </div>
          </div>
        ))}

        {sending && (
          <div className="flex justify-end">
            <div className="rounded-3xl bg-white/[0.06] border border-white/10 px-4 py-3 text-[15px] text-[#f4eefb]/50">
              بيفكر…
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {shown.length <= 1 && suggestions.length > 0 && (
        <div className="flex flex-wrap gap-2 pb-3">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => send(s)}
              className="rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-2 text-[12.5px] text-[#f4eefb]/75 hover:bg-white/10 text-right"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {err && <div className="pb-2 text-[12.5px] text-[#f2789f]">{err}</div>}

      <div className="shrink-0 flex items-end gap-2 border-t border-white/10 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.4rem)]">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              send()
            }
          }}
          rows={1}
          placeholder={recording ? 'بيسمعك… اتكلم' : placeholder}
          className="flex-1 max-h-28 resize-none rounded-2xl bg-black/30 border border-white/10 px-4 py-3 text-[15px] outline-none focus:border-primary/60 placeholder:text-[#f4eefb]/30"
        />
        <button
          type="button"
          onClick={toggleRecord}
          className={`grid place-items-center w-12 h-12 rounded-2xl border transition ${
            recording ? 'bg-[#f2789f] text-white border-[#f2789f] animate-pulse' : 'bg-white/[0.06] border-white/15 text-[#f4eefb]/70'
          }`}
          aria-label="ميكروفون"
        >
          {recording ? <Square size={18} /> : <Mic size={18} />}
        </button>
        <Btn onClick={() => send()} disabled={sending || !input.trim()} className="!px-4 !py-3">
          <Send size={17} />
        </Btn>
      </div>
    </div>
  )
}

function msgHasVoice(m) {
  return m.role === 'assistant' && !m.virtual
}

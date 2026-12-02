import { useEffect, useState } from 'react'
import { db } from '../lib/db'
import { Card, Btn, PageHeader, Empty, Input, TA, ErrorNote } from '../components/Ui'
import { NotebookPen, Plus, Check, ChevronRight, ChevronLeft, Trash2, Target } from 'lucide-react'

function isoDate(d) {
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export default function Journal() {
  const [date, setDate] = useState(isoDate(new Date()))
  const [tasks, setTasks] = useState([])
  const [text, setText] = useState('')
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    setLoading(true)
    Promise.all([
      db.select('tasks', { date }, { order: 'createdAt' }),
      db.get('dayNotes', date).catch(() => null),
    ])
      .then(([rows, noteRow]) => {
        if (!alive) return
        setTasks(rows || [])
        setNote(noteRow?.text || '')
      })
      .catch(() => {})
      .finally(() => alive && setLoading(false))
    return () => { alive = false }
  }, [date])

  function shift(days) {
    const d = new Date(date + 'T12:00:00')
    d.setDate(d.getDate() + days)
    setDate(isoDate(d))
  }

  async function add() {
    const t = text.trim()
    if (!t) return
    setText('')
    setErr('')
    try {
      const row = await db.insert('tasks', { text: t, date, done: false })
      setTasks((v) => [...v, row])
    } catch (e) {
      setErr(e?.say || 'المهمة متسجلتش، جرّب تاني.')
    }
  }

  async function toggle(task) {
    try {
      await db.update('tasks', task.id, { done: !task.done })
      setTasks((v) => v.map((x) => (x.id === task.id ? { ...x, done: !x.done } : x)))
    } catch (e) {
      setErr('التحديث مظبطش.')
    }
  }

  async function remove(id) {
    try {
      await db.delete('tasks', id)
      setTasks((v) => v.filter((x) => x.id !== id))
    } catch (e) { /* لا شيء */ }
  }

  function saveNote(v) {
    setNote(v)
    db.upsert('dayNotes', { text: v, date }, date).catch(() => {})
  }

  const done = tasks.filter((t) => t.done).length
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0
  const isToday = date === isoDate(new Date())

  return (
    <div className="rise">
      <PageHeader icon={NotebookPen} title="الدفتر اليومي" sub="اكتب مهامك النهاردة وعَلّم على اللي خلصته، وملاحظات اليوم." />

      <div className="grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] gap-4 items-start">
        <div className="space-y-3">
          <Card>
            <div className="flex items-center justify-between gap-2">
              <button type="button" onClick={() => shift(-1)} className="p-2 text-[#f4eefb]/50 hover:text-primary" aria-label="اليوم السابق">
                <ChevronRight size={18} />
              </button>
              <div className="text-center">
                <div className="font-display font-extrabold text-[15px]">
                  {new Date(date + 'T12:00:00').toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' })}
                </div>
                {isToday && <div className="text-[11px] text-primary font-bold">النهاردة</div>}
              </div>
              <button type="button" onClick={() => shift(1)} className="p-2 text-[#f4eefb]/50 hover:text-primary" aria-label="اليوم التالي">
                <ChevronLeft size={18} />
              </button>
            </div>

            <div className="mt-3 h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full bg-secondary transition-all" style={{ width: `${pct}%` }} />
            </div>
            <div className="mt-1.5 text-[11.5px] text-[#f4eefb]/45 text-center">
              خلصت {done} من {tasks.length} مهمة
            </div>
          </Card>

          <Card>
            <div className="flex gap-2">
              <Input value={text} onChange={setText} placeholder="مثال: أراجع ١٠ كلمات إنجليزي + أحل ٥ مسائل" />
              <Btn onClick={add} className="!px-4 shrink-0" aria-label="ضيف مهمة">
                <Plus size={18} />
              </Btn>
            </div>
            <ErrorNote>{err}</ErrorNote>

            <div className="mt-3 space-y-2">
              {loading && <div className="text-[13px] text-[#f4eefb]/40 text-center py-4">بيفتح…</div>}

              {!loading && tasks.length === 0 && (
                <Empty icon={Target} title="مفيش مهام لليوم" sub="اكتب أول مهمة فوق ودوس + — خليها صغيرة ومحددة." />
              )}

              {tasks.map((t) => (
                <div
                  key={t.id}
                  className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 transition ${
                    t.done ? 'border-secondary/30 bg-secondary/[0.08]' : 'border-white/10 bg-white/[0.04]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggle(t)}
                    className={`shrink-0 grid place-items-center w-6 h-6 rounded-lg border transition ${
                      t.done ? 'bg-secondary border-secondary text-[#06231c]' : 'border-white/25 text-transparent'
                    }`}
                    aria-label="تم"
                  >
                    <Check size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggle(t)}
                    className={`flex-1 text-right text-[13.5px] leading-snug ${t.done ? 'line-through text-[#f4eefb]/40' : ''}`}
                  >
                    {t.text}
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(t.id)}
                    className="shrink-0 text-[#f4eefb]/25 hover:text-[#f2789f]"
                    aria-label="حذف"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <Card>
          <div className="text-[13px] font-black text-[#f4eefb]/70 mb-2">ملاحظات اليوم</div>
          <TA
            value={note}
            onChange={saveNote}
            rows={10}
            placeholder="إيه اللي فهمته النهاردة؟ إيه اللي لخبطك؟ إيه أول حاجة تعملها بكرة؟"
          />
          <p className="text-[11.5px] text-[#f4eefb]/35 mt-2">بيتحفظ لوحده أول ما تكتب.</p>
        </Card>
      </div>
    </div>
  )
}

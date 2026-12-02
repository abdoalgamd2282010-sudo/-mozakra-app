import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { db } from '../lib/db'
import { NAV } from '../nav'
import { Card, Btn, Stat } from '../components/Ui'
import { Sparkles, ArrowLeft, Network, NotebookPen } from 'lucide-react'

const TIPS = [
  'المعلومة اللي بتتكتب بإيدك بتثبت أكتر من اللي بتتقرا ٣ مرات.',
  '٢٥ دقيقة مذاكرة + ٥ راحة أحسن من ساعتين متقطعين.',
  'اختبر نفسك قبل ما تراجع — المحاولة الصعبة هي اللي بتثبّت.',
  'اشرح الدرس لحد بصوت عالي؛ لو عرفت تشرحه يبقى فهمته.',
  'الملخص اللي بتعمله بنفسك بيساوي ١٠ صفحات من الكتاب.',
]

export default function Home() {
  const [stats, setStats] = useState({ maps: 0, cards: 0, exams: 0, tasks: 0 })
  const [tasks, setTasks] = useState([])
  const [tip] = useState(() => TIPS[Math.floor(Math.random() * TIPS.length)])

  useEffect(() => {
    let alive = true
    async function load() {
      try {
        const [maps, cards, exams, all] = await Promise.all([
          db.count('maps'),
          db.count('cards'),
          db.count('examResults'),
          db.select('tasks', {}, { order: '-createdAt', limit: 50 }),
        ])
        if (!alive) return
        setTasks(all || [])
        setStats({
          maps,
          cards,
          exams,
          tasks: (all || []).filter((t) => !t.done).length,
        })
      } catch (e) {
        /* أول مرة مفيش داتا */
      }
    }
    load()
    return () => { alive = false }
  }, [])

  const today = new Date().toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' })
  const sections = NAV.filter((n) => n.to !== '/')

  return (
    <div className="rise space-y-5 md:space-y-7">
      {/* هيرو */}
      <div className="relative overflow-hidden rounded-[28px] border border-white/10 bg-gradient-to-bl from-[#241a44] via-[#1a1330] to-[#0f0b1e] p-5 md:p-8">
        <div className="absolute -top-16 -left-10 w-52 h-52 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute -bottom-20 -right-10 w-56 h-56 rounded-full bg-secondary/15 blur-3xl" />
        <div className="relative">
          <div className="text-[12px] text-primary font-bold mb-1">{today}</div>
          <h2 className="font-display text-2xl md:text-4xl font-black leading-tight">
            يلا نخلّي المذاكرة<br className="md:hidden" /> أسهل من كده بكتير
          </h2>
          <p className="text-[13.5px] md:text-[15px] text-[#f4eefb]/60 mt-2 max-w-lg leading-relaxed">
            ارفع أي ملف أو صورة، واختار: خريطة ذهنية، بطاقات، امتحان مصحح، شرائح، أو شرح على السبورة.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/tutor">
              <Btn variant="primary" className="!py-2.5 !text-[13.5px]">
                <Sparkles size={16} /> اسأل المساعد
              </Btn>
            </Link>
            <Link to="/mindmap">
              <Btn variant="soft" className="!py-2.5 !text-[13.5px]">
                <Network size={16} /> اعمل خريطة من ملف
              </Btn>
            </Link>
          </div>
        </div>
      </div>

      {/* أرقام */}
      <div className="grid grid-cols-4 gap-2 md:gap-3">
        <Stat value={stats.maps} label="خرائط" />
        <Stat value={stats.cards} label="بطاقات" color="text-secondary" />
        <Stat value={stats.exams} label="امتحانات" color="text-[#f2789f]" />
        <Stat value={stats.tasks} label="مهمة مفتوحة" color="text-[#9b8cff]" />
      </div>

      {/* كل الأقسام */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display text-lg md:text-xl font-extrabold">الأقسام</h3>
          <span className="text-[12px] text-[#f4eefb]/40">{sections.length} قسم</span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 md:gap-3">
          {sections.map((s, i) => {
            const Icon = s.icon
            return (
              <Link
                key={s.to}
                to={s.to}
                style={{ animationDelay: `${i * 35}ms` }}
                className="rise group rounded-3xl border border-white/10 bg-white/[0.045] p-4 hover:bg-white/[0.08] hover:border-primary/40 transition"
              >
                <div className="w-10 h-10 grid place-items-center rounded-2xl bg-primary/12 text-primary group-hover:bg-primary group-hover:text-[#1c1330] transition">
                  <Icon size={19} />
                </div>
                <div className="mt-2.5 font-bold text-[13.5px] leading-snug">{s.label}</div>
                <div className="mt-1 flex items-center gap-1 text-[11px] text-[#f4eefb]/35">
                  افتح <ArrowLeft size={11} />
                </div>
              </Link>
            )
          })}
        </div>
      </div>

      {/* نصيحة + مهام */}
      <div className="grid md:grid-cols-2 gap-3">
        <Card className="!bg-primary/[0.07] !border-primary/25">
          <div className="text-[12px] font-black text-primary mb-1">نصيحة النهاردة</div>
          <p className="text-[14.5px] leading-relaxed text-[#f4eefb]/85">{tip}</p>
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-[13px] font-black text-[#f4eefb]/70">
              <NotebookPen size={15} className="text-secondary" /> مهامك
            </div>
            <Link to="/journal" className="text-[12px] font-bold text-primary hover:underline">
              افتح الدفتر
            </Link>
          </div>
          {tasks.filter((t) => !t.done).slice(0, 3).map((t) => (
            <div key={t.id} className="flex items-center gap-2 py-1.5 text-[13.5px] text-[#f4eefb]/75">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary shrink-0" />
              <span className="truncate">{t.text}</span>
            </div>
          ))}
          {tasks.filter((t) => !t.done).length === 0 && (
            <p className="text-[13px] text-[#f4eefb]/40 py-1">
              مفيش مهام لسه. اكتب مهامك النهاردة في الدفتر وخليها تتابعك.
            </p>
          )}
        </Card>
      </div>
    </div>
  )
}

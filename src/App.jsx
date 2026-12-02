import { useEffect, useRef, useState } from 'react'
import { HashRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom'
import { auth } from './lib/auth'

import Home from './pages/Home'
import MindMap from './pages/MindMap'
import Flashcards from './pages/Flashcards'
import Exams from './pages/Exams'
import Slides from './pages/Slides'
import Teacher from './pages/Teacher'
import Tutor from './pages/Tutor'
import EnglishCourse from './pages/EnglishCourse'
import English1 from './pages/English1'
import Vocab from './pages/Vocab'
import Planner from './pages/Planner'
import Journal from './pages/Journal'
import Problems from './pages/Problems'

import { NAV, TABS } from './nav'
import { UserRound } from 'lucide-react'

function ScrollReset({ scrollRef }) {
  const { pathname } = useLocation()
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }, [pathname, scrollRef])
  return null
}

function AccountButton() {
  const [user, setUser] = useState(auth.getCurrentUser())
  useEffect(() => auth.onAuthChange(setUser), [])
  return (
    <button
      type="button"
      onClick={() => auth.signIn()}
      className="flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] pl-1 pr-3 py-1 hover:bg-white/10"
    >
      <span className="grid place-items-center w-7 h-7 rounded-full bg-primary/20 text-primary overflow-hidden">
        {user?.avatarUrl ? (
          <img src={user.avatarUrl} alt="" className="w-full h-full object-cover" />
        ) : (
          <UserRound size={15} />
        )}
      </span>
      <span className="text-[12px] font-bold text-[#f4eefb]/75 max-w-[110px] truncate">
        {user ? (user.displayName || 'حسابي') : 'دخول'}
      </span>
    </button>
  )
}

function Shell() {
  const scrollRef = useRef(null)
  const { pathname } = useLocation()
  const active = NAV.find((n) => n.to === pathname)

  return (
    <div className="h-full flex bg-[#0e0b1a] text-[#f4eefb]">
      {/* سايدبار للشاشات الكبيرة */}
      <aside className="hidden md:flex w-64 shrink-0 flex-col border-l border-white/10 bg-black/20">
        <div className="px-5 py-5 border-b border-white/10">
          <div className="font-display text-2xl font-black">
            المذاكرة<span className="text-primary">.</span>
          </div>
          <div className="text-[11px] text-[#f4eefb]/40 mt-0.5">رفيقك من الملف للدرجة</div>
        </div>
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV.map((item) => {
            const Icon = item.icon
            const isOn = pathname === item.to
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-[13.5px] font-bold transition ${
                  isOn ? 'bg-primary text-[#1c1330]' : 'text-[#f4eefb]/60 hover:bg-white/[0.06] hover:text-[#f4eefb]'
                }`}
              >
                <Icon size={17} className="shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            )
          })}
        </nav>
        <div className="p-3 border-t border-white/10">
          <AccountButton />
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="shrink-0 pt-[env(safe-area-inset-top,0px)] bg-[#0e0b1a]/90 backdrop-blur border-b border-white/10">
          <div className="mx-auto w-full max-w-6xl px-4 md:px-8 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0 md:hidden">
              <span className="font-display text-lg font-black">المذاكرة</span>
              <span className="text-primary font-black">.</span>
              {active && active.to !== '/' && (
                <span className="text-[12px] text-[#f4eefb]/40 truncate">/ {active.label}</span>
              )}
            </div>
            <div className="hidden md:block text-[13px] font-bold text-[#f4eefb]/50">
              {active ? active.label : 'المذاكرة'}
            </div>
            <div className="md:hidden">
              <AccountButton />
            </div>
          </div>
        </header>

        <main ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto">
          <div className="mx-auto w-full max-w-6xl px-4 md:px-8 py-5 md:py-8 pb-[calc(6.5rem+env(safe-area-inset-bottom,0px))] md:pb-12">
            <ScrollReset scrollRef={scrollRef} />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/mindmap" element={<MindMap />} />
              <Route path="/flashcards" element={<Flashcards />} />
              <Route path="/exams" element={<Exams />} />
              <Route path="/slides" element={<Slides />} />
              <Route path="/teacher" element={<Teacher />} />
              <Route path="/tutor" element={<Tutor />} />
              <Route path="/english" element={<EnglishCourse />} />
              <Route path="/english1" element={<English1 />} />
              <Route path="/vocab" element={<Vocab />} />
              <Route path="/planner" element={<Planner />} />
              <Route path="/journal" element={<Journal />} />
              <Route path="/problems" element={<Problems />} />
              <Route path="*" element={<Home />} />
            </Routes>
          </div>
        </main>

        {/* شريط سفلي للموبايل */}
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#0b0817]/95 backdrop-blur border-t border-white/10 pb-[env(safe-area-inset-bottom,0px)]">
          <div className="flex items-stretch">
            {TABS.map((t) => {
              const Icon = t.icon
              const isOn = pathname === t.to
              return (
                <NavLink
                  key={t.to}
                  to={t.to}
                  className={`flex-1 flex flex-col items-center gap-1 py-2.5 transition ${
                    isOn ? 'text-primary' : 'text-[#f4eefb]/45'
                  }`}
                >
                  <Icon size={20} />
                  <span className="text-[10.5px] font-bold">{t.label}</span>
                </NavLink>
              )
            })}
          </div>
        </nav>
      </div>
    </div>
  )
}

export default function App() {
  useEffect(() => {
    document.documentElement.lang = 'ar'
    document.documentElement.dir = 'rtl'
    document.title = 'المذاكرة'
  }, [])

  return (
    <HashRouter>
      <Shell />
    </HashRouter>
  )
}

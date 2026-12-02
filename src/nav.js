import {
  Home as HomeIcon, Sparkles, Network, Layers, ClipboardCheck, Presentation,
  MonitorPlay, GraduationCap, Languages, BookOpen, CalendarDays, NotebookPen,
  LifeBuoy,
} from 'lucide-react'

export const NAV = [
  { to: '/', label: 'الرئيسية', icon: HomeIcon },
  { to: '/tutor', label: 'المساعد الذكي', icon: Sparkles },
  { to: '/mindmap', label: 'خرائط ذهنية', icon: Network },
  { to: '/flashcards', label: 'بطاقات تعليمية', icon: Layers },
  { to: '/exams', label: 'امتحانات مصححة', icon: ClipboardCheck },
  { to: '/slides', label: 'شرائح الدروس', icon: Presentation },
  { to: '/teacher', label: 'سبورة الشرح', icon: MonitorPlay },
  { to: '/english1', label: 'إنجليزي أولى ثانوي', icon: GraduationCap },
  { to: '/english', label: 'كورس الإنجليزي A2→B2', icon: Languages },
  { to: '/vocab', label: 'كلمات وملازم', icon: BookOpen },
  { to: '/planner', label: 'نظام المذاكرة', icon: CalendarDays },
  { to: '/journal', label: 'الدفتر اليومي', icon: NotebookPen },
  { to: '/problems', label: 'مشكلتي', icon: LifeBuoy },
]

export const TABS = [
  { to: '/', label: 'الرئيسية', icon: HomeIcon },
  { to: '/tutor', label: 'المساعد', icon: Sparkles },
  { to: '/exams', label: 'امتحانات', icon: ClipboardCheck },
  { to: '/english', label: 'الإنجليزي', icon: Languages },
  { to: '/journal', label: 'الدفتر', icon: NotebookPen },
]

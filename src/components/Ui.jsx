import React from 'react'

export function Card({ children, className = '' }) {
  return (
    <div className={`rounded-3xl bg-white/[0.045] border border-white/10 p-4 md:p-5 ${className}`}>
      {children}
    </div>
  )
}

export function Btn({ children, onClick, variant = 'primary', className = '', disabled, type = 'button' }) {
  const styles = {
    primary: 'bg-primary text-[#1c1330] font-extrabold glow hover:brightness-105',
    mint: 'bg-[#60d6bd] text-[#06231c] font-extrabold hover:brightness-105',
    soft: 'bg-white/10 text-[#f4eefb] font-bold hover:bg-white/15',
    ghost: 'bg-transparent text-[#f4eefb]/70 font-bold hover:text-[#f4eefb]',
    outline: 'bg-transparent border border-white/20 text-[#f4eefb] font-bold hover:bg-white/5',
    danger: 'bg-[#f2789f]/15 text-[#f2789f] font-bold hover:bg-[#f2789f]/25',
  }
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-[15px] transition disabled:opacity-40 disabled:cursor-not-allowed min-h-[46px] ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  )
}

export function PageHeader({ title, sub, icon: Icon, children }) {
  return (
    <div className="mb-5 md:mb-7">
      <div className="flex items-start gap-3">
        {Icon && (
          <div className="shrink-0 grid place-items-center w-11 h-11 rounded-2xl bg-primary/15 text-primary">
            <Icon size={22} />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-[22px] md:text-3xl font-extrabold leading-tight">{title}</h1>
          {sub && <p className="text-sm text-[#f4eefb]/55 mt-1 leading-relaxed">{sub}</p>}
        </div>
      </div>
      {children && <div className="mt-4">{children}</div>}
    </div>
  )
}

export function Label({ children }) {
  return <div className="text-[13px] font-bold text-[#f4eefb]/60 mb-2">{children}</div>
}

export function TA({ value, onChange, placeholder, rows = 4, className = '' }) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      className={`w-full rounded-2xl bg-black/25 border border-white/10 px-4 py-3 text-[15px] outline-none focus:border-primary/60 placeholder:text-[#f4eefb]/30 resize-y ${className}`}
    />
  )
}

export function Input({ value, onChange, placeholder, type = 'text', className = '' }) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      type={type}
      className={`w-full rounded-2xl bg-black/25 border border-white/10 px-4 py-3 text-[15px] outline-none focus:border-primary/60 placeholder:text-[#f4eefb]/30 ${className}`}
    />
  )
}

export function Chips({ options, value, onChange, multi = false }) {
  function toggle(v) {
    if (!multi) return onChange(v)
    const arr = Array.isArray(value) ? value : []
    onChange(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])
  }
  const active = (v) => (multi ? (value || []).includes(v) : value === v)
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value ?? o}
          type="button"
          onClick={() => toggle(o.value ?? o)}
          className={`rounded-full px-4 py-2 text-[13px] font-bold border transition ${
            active(o.value ?? o)
              ? 'bg-primary text-[#1c1330] border-primary'
              : 'bg-white/[0.04] border-white/15 text-[#f4eefb]/75 hover:bg-white/10'
          }`}
        >
          {o.label ?? o}
        </button>
      ))}
    </div>
  )
}

export function Loader({ label = 'شغّال على الحكاية…' }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white/[0.04] border border-white/10 px-4 py-4 text-[15px] text-[#f4eefb]/70">
      <span className="relative flex w-5 h-5">
        <span className="absolute inset-0 rounded-full border-2 border-primary/30" />
        <span className="absolute inset-0 rounded-full border-2 border-transparent border-t-primary animate-spin" />
      </span>
      {label}
    </div>
  )
}

export function Empty({ icon: Icon, title, sub }) {
  return (
    <div className="text-center rounded-3xl border border-dashed border-white/15 px-6 py-10">
      {Icon && (
        <div className="mx-auto mb-3 w-12 h-12 grid place-items-center rounded-2xl bg-white/5 text-primary">
          <Icon size={24} />
        </div>
      )}
      <div className="font-display font-bold text-lg">{title}</div>
      {sub && <div className="text-sm text-[#f4eefb]/50 mt-1.5 max-w-sm mx-auto leading-relaxed">{sub}</div>}
    </div>
  )
}

export function ErrorNote({ children }) {
  if (!children) return null
  return (
    <div className="rounded-2xl bg-[#f2789f]/10 border border-[#f2789f]/30 px-4 py-3 text-[14px] text-[#f2789f]">
      {children}
    </div>
  )
}

export function TabRow({ tabs, value, onChange }) {
  return (
    <div className="flex gap-1.5 overflow-x-auto rounded-2xl bg-black/30 p-1.5 border border-white/10">
      {tabs.map((t) => (
        <button
          key={t.value}
          type="button"
          onClick={() => onChange(t.value)}
          className={`shrink-0 rounded-xl px-3.5 py-2 text-[13px] font-bold transition ${
            value === t.value ? 'bg-primary text-[#1c1330]' : 'text-[#f4eefb]/60 hover:text-[#f4eefb]'
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}

export function Stat({ value, label, color = 'text-primary' }) {
  return (
    <div className="rounded-2xl bg-white/[0.045] border border-white/10 px-3 py-3 text-center">
      <div className={`font-display text-xl font-extrabold ${color}`}>{value}</div>
      <div className="text-[11px] text-[#f4eefb]/50 mt-0.5">{label}</div>
    </div>
  )
}

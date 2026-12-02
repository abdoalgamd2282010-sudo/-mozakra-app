import { useRef, useState } from 'react'
import { storage } from '../lib/storage'
import { ai } from '../lib/ai'
import { Btn, Label, TA } from './Ui'
import { Upload, FileText, Camera, X } from 'lucide-react'

const READ_PROMPT =
  'استخرج كل المحتوى العلمي الموجود في هذا الملف: كل النصوص والعناوين والنقاط والأمثلة والجداول والقواعد، ' +
  'بنفس التنظيم والترتيب، ومن غير أي تلخيص أو حذف. لو فيه رسومات اكتب وصف قصير لها بين قوسين.'

/**
 * صندوق المادة: المستخدم يكتب أو يلصق، أو يرفع PDF / صورة / ملف نصي.
 * onChange(text) — النص المستخرج.
 */
export default function Material({ value, onChange, placeholder, rows = 5, label = 'المادة العلمية', hint }) {
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState('')
  const [fileName, setFileName] = useState('')
  const fileRef = useRef(null)
  const camRef = useRef(null)

  async function read(file) {
    if (!file) return
    setErr('')
    setFileName(file.name)
    const isImage = file.type.startsWith('image/')
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
    try {
      setBusy('بنرفع الملف…')
      const { url } = await storage.upload(file, file.name)
      let text = ''
      if (isImage) {
        setBusy('بنقرا الصورة… (ممكن تاخد لحظة)')
        const res = await ai.run(READ_PROMPT, { images: [url] })
        text = res.text
      } else if (isPdf) {
        setBusy('بنقرا الـ PDF… (ممكن تاخد لحظة)')
        const res = await ai.run(READ_PROMPT, { pdfs: [url] })
        text = res.text
      } else {
        text = await file.text()
      }
      const clean = (text || '').trim()
      if (!clean) {
        setErr('المستخرج فاضي. جرّب صورة أوضح أو ملف تاني.')
        return
      }
      onChange(`${value ? value.trim() + '\n\n' : ''}${clean}`)
    } catch (e) {
      setErr(e?.say || e?.message || 'مش عارف أقرا الملف ده. جرّب صورة أوضح أو PDF.')
    } finally {
      setBusy('')
      if (fileRef.current) fileRef.current.value = ''
      if (camRef.current) camRef.current.value = ''
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <Label>{label}</Label>
        {fileName && (
          <span className="flex items-center gap-1.5 text-[11px] text-[#f4eefb]/45 max-w-[60%]">
            <FileText size={12} className="shrink-0" />
            <span className="truncate">{fileName}</span>
            <button
              type="button"
              onClick={() => setFileName('')}
              className="shrink-0 text-[#f4eefb]/40 hover:text-white"
              aria-label="إخفاء اسم الملف"
            >
              <X size={12} />
            </button>
          </span>
        )}
      </div>

      <TA value={value} onChange={onChange} placeholder={placeholder} rows={rows} />

      <div className="mt-2.5 flex flex-wrap gap-2">
        <input
          ref={fileRef}
          type="file"
          accept=".pdf,.txt,.md,image/*"
          className="hidden"
          onChange={(e) => read(e.target.files?.[0])}
        />
        <input
          ref={camRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => read(e.target.files?.[0])}
        />
        <Btn variant="soft" onClick={() => fileRef.current?.click()} disabled={!!busy} className="!py-2 !min-h-[40px] !text-[13px]">
          <Upload size={15} /> ارفع ملف (PDF / صورة)
        </Btn>
        <Btn variant="ghost" onClick={() => camRef.current?.click()} disabled={!!busy} className="!py-2 !min-h-[40px] !text-[13px]">
          <Camera size={15} /> صوّر الورقة
        </Btn>
      </div>

      {busy && <div className="mt-2.5 text-[13px] text-primary">{busy}</div>}
      {err && <div className="mt-2.5 text-[13px] text-[#f2789f]">{err}</div>}
      {hint && !err && <div className="mt-2 text-[12px] text-[#f4eefb]/40 leading-relaxed">{hint}</div>}
    </div>
  )
}

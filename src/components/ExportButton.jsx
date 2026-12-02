import { useState } from 'react'
import { docs } from '../lib/docs'
import { download } from '../lib/download'
import { Btn } from './Ui'
import { Download } from 'lucide-react'

/** ينزّل PDF مبني من بيانات (spec) */
export async function saveSpecPdf(spec, filename) {
  const file = await docs.pdf({ dir: 'rtl', ...spec }, { filename })
  await download.saveFile(file, filename)
}

/**
 * زر تنزيل: run بترجع ملف (file ref) أو بتنفّذ التنزيل بنفسها.
 * fromElement=true → ياخد ref عنصر على الشاشة ويعمله PDF مطابق.
 */
export default function ExportButton({ run, elementRef, filename = 'mozakerah.pdf', label = 'نزّل PDF', variant = 'soft', className = '' }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function go() {
    if (busy) return
    setBusy(true)
    setErr('')
    try {
      if (elementRef) {
        const file = await docs.pdfFromElement(elementRef, { filename, size: 'A4', fit: 'page', margin: '10mm' })
        await download.saveFile(file, filename)
      } else {
        await run()
      }
    } catch (e) {
      setErr('التنزيل مظبطش، جرّب تاني.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={className}>
      <Btn variant={variant} onClick={go} disabled={busy} className="!py-2.5 !min-h-[42px] !text-[13px]">
        <Download size={15} /> {busy ? 'بيتحمّل…' : label}
      </Btn>
      {err && <div className="mt-1.5 text-[12px] text-[#f2789f]">{err}</div>}
    </div>
  )
}

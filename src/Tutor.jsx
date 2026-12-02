import { useState } from 'react'
import { Sparkles, Paperclip, X } from 'lucide-react'
import ChatBox from '../components/ChatBox'
import MaterialBox from '../components/Material'
import { Btn } from '../components/Ui'

const BASE = `انت "أستاذ مُذاكِر" — مدرس مصري خبير لكل المواد، بتتكلم بالعامية المصرية البسيطة جدًا وبود ودعم.
قواعدك:
- اشرح أي فكرة بأبسط مثال من الحياة، وقارن بين المفاهيم اللي بتتلخبط (الفرق بين ده وده في نقاط أو جدول).
- لو الطالب غلط، صحّح له بلطف وقوله إيه اللي فهمه غلط بالظبط.
- استخدم أمثلة من المنهج المصري (ثانوي/إعدادي) واذكر إزاي السؤال ده بييجي في الامتحان.
- متكتبش إجابات طويلة أوي؛ نظّم الرد في نقاط قصيرة وعناوين صغيرة.
- آخر كل رد اقترح خطوة واحدة عملية يعملها الطالب دلوقتي.
- لو السؤال مش واضح اسأله سؤال توضيحي واحد بس.`

const SUGGESTIONS = [
  'اشرح لي الفرق بين since و for بأمثلة',
  'إزاي أحفظ الكلمات الإنجليزي بسرعة؟',
  'فسّر لي الانقسام الميتوزي ببساطة',
  'إزاي أحل أسئلة الاختيار من متعدد؟',
]

const GREETING =
  'أهلًا يا بطل 👋 أنا أستاذ مُذاكِر. اسألني أي حاجة في المنهج — وأنا هشرحلك بالمصري وبمثال من حياتك. عايز نبدأ بإيه؟'

export default function Tutor() {
  const [open, setOpen] = useState(false)
  const [material, setMaterial] = useState('')

  const system = material.trim()
    ? `${BASE}\n\nالطالب رفع المادة دي، خليك ملتزم بيها في الشرح:\n"""\n${material.slice(0, 6000)}\n"""`
    : BASE

  return (
    <div
      className="rise flex flex-col"
      style={{ height: 'calc(var(--visual-height, 100dvh) - 195px)', minHeight: 430 }}
    >
      <div className="shrink-0 mb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="grid place-items-center w-10 h-10 rounded-2xl bg-primary/15 text-primary">
              <Sparkles size={19} />
            </div>
            <div>
              <h1 className="font-display text-lg font-extrabold leading-tight">أستاذ مُذاكِر</h1>
              <p className="text-[11.5px] text-[#f4eefb]/45">اسأل أي حاجة في منهجك — ويشرحلك بالمصري</p>
            </div>
          </div>
          <Btn variant="soft" onClick={() => setOpen((v) => !v)} className="!py-2 !min-h-[38px] !text-[12px]">
            {open ? <X size={14} /> : <Paperclip size={14} />} {open ? 'إغلاق' : 'مادة'}
          </Btn>
        </div>

        {open && (
          <div className="mt-3 rounded-3xl border border-white/10 bg-white/[0.04] p-3.5">
            <MaterialBox
              value={material}
              onChange={setMaterial}
              label="اربط المساعد بمادة أو ملف (اختياري)"
              placeholder="الصق الدرس أو ارفع ملف PDF/صورة، والمساعد هيجاوب من نفس المحتوى…"
              rows={3}
              hint="لو سيبتها فاضية هيسأل من معرفته بالمناهج المصرية."
            />
          </div>
        )}
      </div>

      <div className="flex-1 min-h-0">
        <ChatBox
          collection="tutorMsgs"
          system={system}
          greeting={GREETING}
          suggestions={SUGGESTIONS}
          voice="hamida"
          placeholder="اكتب سؤالك أو دوس المايك…"
        />
      </div>
    </div>
  )
}

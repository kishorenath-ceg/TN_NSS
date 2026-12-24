import { CheckCircle2, FileUp } from 'lucide-react'
import { useId, useRef } from 'react'

interface FilePickerButtonProps {
  label: string
  accept?: string
  multiple?: boolean
  files: File[]
  onChange: (files: File[]) => void
  variant?: 'navy' | 'crimson' | 'gold'
  required?: boolean
}

export function FilePickerButton({
  label,
  accept,
  multiple = false,
  files,
  onChange,
  variant = 'navy',
  required = false,
}: FilePickerButtonProps) {
  const id = useId()
  const inputRef = useRef<HTMLInputElement | null>(null)

  const btnStyle =
    variant === 'crimson'
      ? 'bg-[#b91c1c] text-white hover:bg-[#991b1b]'
      : variant === 'gold'
        ? 'bg-[#f59e0b] text-[#0b2247] hover:bg-[#d97706] hover:text-white'
        : 'bg-[#0b2247] text-white hover:bg-[#133468]'

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={accept}
        multiple={multiple}
        required={required && files.length === 0}
        onChange={(e) => onChange(Array.from(e.target.files || []))}
        className="sr-only"
      />
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold shadow-sm transition hover:scale-[1.01] ${btnStyle}`}
        >
          <FileUp size={17} /> {label}
        </button>

        {files.length > 0 ? (
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-sm font-semibold text-emerald-900">
            <CheckCircle2 size={16} className="text-emerald-700" />
            {files.length === 1
              ? files[0].name
              : `${files.length} files selected`}
          </span>
        ) : (
          <span className="text-sm text-slate-500">No file selected yet</span>
        )}
      </div>
    </div>
  )
}

import type { TextareaHTMLAttributes } from 'react'

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string
}

/** Themed textarea matching the Input atom's look and feel. */
export default function TextArea({ label, ...props }: TextAreaProps) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-muted">{label}</span>
      <textarea
        {...props}
        className="w-full rounded-xl border border-line bg-tile px-3 py-2.5 text-sm text-strong outline-none transition-colors focus:border-primary-500"
      />
    </label>
  )
}

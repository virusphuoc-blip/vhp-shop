import { APP_NAME, CONTACT_EMAIL, COPYRIGHT, VERSION_LABEL } from '../version'

export function PlatformFooter() {
  return (
    <footer className="mt-12 border-t border-slate-200 bg-white px-4 py-6 text-center text-xs text-slate-600">
      <p>{COPYRIGHT}</p>
      <p className="mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
        <span>
          {APP_NAME} · {VERSION_LABEL}
        </span>
        <span aria-hidden="true" className="text-slate-300">|</span>
        <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-indigo-700 hover:underline">
          {CONTACT_EMAIL}
        </a>
      </p>
    </footer>
  )
}

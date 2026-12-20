import Link from 'next/link'

export function Logo({ withText = true }: { withText?: boolean }) {
  return (
    <Link href="/" aria-label="Beslenme Takip" className="inline-flex items-center gap-2.5">
      <svg
        className="rounded-[14px] bg-brand-600"
        width="38"
        height="38"
        viewBox="0 0 40 40"
        aria-hidden="true"
      >
        <rect width="40" height="40" rx="14" fill="#154837" />
        <path d="M19 31C6 29 6 19 6 14c11 0 16 7 13 17" fill="#aee680" />
        <path d="M22 30C19 15 23 9 34 7c1 12-1 20-12 23" fill="#e1fc9e" />
      </svg>
      {withText && (
        <span className="text-[19px] font-extrabold tracking-[-.05em] text-[#183d30]">
          Beslenme Takip
        </span>
      )}
    </Link>
  )
}

// Line icons for the About page values. The navy part follows the text colour and
// the small accent is always yellow.

function Icon({ className, size = '0 0 24 24', width = 1.6, children }) {
  return (
    <svg
      viewBox={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  )
}

export function HoodieIcon({ className }) {
  return (
    <Icon className={className} size="0 0 48 48" width={2.6}>
      <path d="M17 12c0-5 3-8 7-8s7 3 7 8" />
      <path d="M17 12c-5 1-8 4-9 9L5 36l6 2 3-9v15h20V29l3 9 6-2-3-15c-1-5-4-8-9-9" />
      <path d="M17 12c1 4 4 6 7 6s6-2 7-6M21 18v7M27 18v7M18 44l2-9h8l2 9" />
    </Icon>
  )
}

export function HangerIcon({ className }) {
  return (
    <Icon className={className} width={1.5}>
      <path d="M12 9.5V8.6c0-.9 2.2-1.3 2.2-3.2a2.2 2.2 0 0 0-4.4-.2" />
      <path d="M12 9.5 2.8 15.4c-1.1.7-.6 2.4.7 2.4h17c1.3 0 1.8-1.7.7-2.4z" />
    </Icon>
  )
}

export function ShieldIcon({ className }) {
  return (
    <Icon className={className}>
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="m9 12 2 2 4-4" className="stroke-[#FDB714]" />
    </Icon>
  )
}

export function PeopleIcon({ className }) {
  return (
    <Icon className={className}>
      <circle cx="9" cy="7" r="4" />
      <path d="M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75M22 21v-2a4 4 0 0 0-3-3.87" className="stroke-[#FDB714]" />
    </Icon>
  )
}

export function SparkIcon({ className }) {
  return (
    <Icon className={className}>
      <path d="M9.5 7 11.6 12.4 17 14.5l-5.4 2.1L9.5 22l-2.1-5.4L2 14.5l5.4-2.1z" />
      <path
        d="M18 2l1.2 3.3 3.3 1.2-3.3 1.2L18 11l-1.2-3.3-3.3-1.2 3.3-1.2z"
        className="stroke-[#FDB714]"
      />
    </Icon>
  )
}

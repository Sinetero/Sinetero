import Image from 'next/image'

// The SINETERO logo. `full` includes the lettering, `mark` is the S shape only.
// Use `onDark` on navy backgrounds, where the black half turns white.
const LOGOS = {
  full: { name: 'logo', width: 576, height: 600 },
  mark: { name: 'logo-mark', width: 384, height: 400 },
}

export default function Logo({ onDark = false, markOnly = false, className = 'h-14', priority }) {
  const logo = markOnly ? LOGOS.mark : LOGOS.full

  return (
    <Image
      src={`/images/brand/${logo.name}${onDark ? '-light' : ''}.png`}
      alt="SINETERO"
      width={logo.width}
      height={logo.height}
      priority={priority}
      unoptimized
      className={`w-auto shrink-0 ${className}`}
    />
  )
}

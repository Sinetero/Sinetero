// Decorative drawings used on the contact page.

// Back and front colours of the wave, as [colour, opacity].
const WAVE_TONES = {
  navy: [['#182C48', 1], ['#FDB714', 0.22]],
  footer: [['#FDB714', 0.9], ['#041B27', 1]],
}

export function Wave({ tone = 'navy', className = '' }) {
  const [back, front] = WAVE_TONES[tone]
  return (
    <svg
      viewBox="0 0 1440 160"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`pointer-events-none block w-full ${className}`}
    >
      <path
        d="M0 96C180 40 330 140 560 104C800 66 920 12 1140 50C1280 74 1370 60 1440 36V160H0Z"
        fill={back[0]}
        opacity={back[1]}
      />
      <path
        d="M0 128C220 84 400 160 660 130C900 102 1050 70 1240 96C1340 110 1400 100 1440 88V160H0Z"
        fill={front[0]}
        opacity={front[1]}
      />
    </svg>
  )
}

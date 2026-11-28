/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx}',
    './components/**/*.{js,jsx}',
    './context/**/*.{js,jsx}',
  ],

  theme: {
    extend: {
      colors: {
        // SINETERO brand: deep navy + signal yellow
        black: '#0B1727',
        dark: '#0F1D30',
        charcoal: '#152741',
        ink: '#0B1727',
        navy: { DEFAULT: '#0B1727', soft: '#182C48' },

        gold: {
          DEFAULT: '#FDB714',
          bright: '#FDB714',
          light: '#FFC94A',
          dark: '#E5A100',
          soft: '#FFF0C7',
        },
        royal: { DEFAULT: '#2F66AD', light: '#7AA5DD', dark: '#1F4B86', soft: '#E4EDF9' },
        orange: { light: '#FFB445', dark: '#C77400', soft: '#FFF3DB' },

        brand: '#FDB714',
        accent: '#2F66AD',
        highlight: '#EE9209',

        white: '#FFFFFF',
        offwhite: '#F2F3F5',
        light: '#E8EAEE',

        card: '#FFFFFF',
        cardDark: '#13243B',
        border: '#E2E5EA',
        borderDark: '#243B5A',

        panel: '#FFFFFF',
        cream: { DEFAULT: '#F8F8F7', deep: '#EEEFF1', line: '#E2E5EA' },

        muted: '#5F6B7A',
        mutedDark: '#A7B0BD',
      },

      // Yellow text on white is unreadable, so `text-gold` uses a deeper shade.
      // Use `text-gold-bright` on dark backgrounds.
      textColor: {
        gold: {
          DEFAULT: '#9A6400',
          bright: '#FDB714',
          light: '#B97D00',
          dark: '#7A4F00',
        },
        orange: { DEFAULT: '#A85F00' },
      },

      fontFamily: {
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
        body: ['var(--font-body)', 'system-ui', 'sans-serif'],
        marker: ['var(--font-display)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-body)', 'system-ui', 'sans-serif'],
      },

      maxWidth: {
        wrap: '1600px',
      },

      // About 1px larger than Tailwind's defaults, so text reads comfortably.
      // Headlines (3xl and up) keep their usual sizes.
      fontSize: {
        xs: ['0.8125rem', { lineHeight: '1.15rem' }], // 13px
        sm: ['0.9375rem', { lineHeight: '1.4rem' }], // 15px
        base: ['1.0625rem', { lineHeight: '1.65rem' }], // 17px
        lg: ['1.1875rem', { lineHeight: '1.85rem' }], // 19px
        xl: ['1.3125rem', { lineHeight: '1.9rem' }], // 21px
        '2xl': ['1.5625rem', { lineHeight: '2.1rem' }], // 25px
      },

      boxShadow: {
        soft: '0 24px 50px -22px rgba(11, 23, 39, 0.35)',
        card: '0 14px 34px -18px rgba(11, 23, 39, 0.28)',
        gold: '0 10px 30px -10px rgba(253, 183, 20, 0.6)',
      },

      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(28px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        floatSlow: {
          '0%,100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-14px)' },
        },
        bounceArrow: {
          '0%,100%': { transform: 'translateX(0)' },
          '50%': { transform: 'translateX(5px)' },
        },
        heroZoom: {
          '0%': { transform: 'scale(1.07)' },
          '100%': { transform: 'scale(1)' },
        },
        hoodie3d: {
          '0%,100%': { transform: 'translateY(0) rotateY(-18deg)' },
          '25%,75%': { transform: 'translateY(-12px) rotateY(0deg)' },
          '50%': { transform: 'translateY(0) rotateY(18deg)' },
        },
        heroSway: {
          '0%,100%': { transform: 'rotateY(-5deg)' },
          '50%': { transform: 'rotateY(5deg)' },
        },
        hoodieShadow: {
          '0%,100%': { transform: 'scale(1)', opacity: '1' },
          '50%': { transform: 'scale(0.75)', opacity: '0.6' },
        },
      },

      animation: {
        fadeUp: 'fadeUp 0.9s cubic-bezier(.22,1,.36,1) forwards',
        marquee: 'marquee 30s linear infinite',
        floatSlow: 'floatSlow 6s ease-in-out infinite',
        bounceArrow: 'bounceArrow 1.5s ease-in-out infinite',
        'hero-zoom': 'heroZoom 2.4s cubic-bezier(.22,1,.36,1) both',
        'hero-sway': 'heroSway 8s ease-in-out infinite',
        'hoodie-3d': 'hoodie3d 7s ease-in-out infinite',
        'hoodie-shadow': 'hoodieShadow 3.5s ease-in-out infinite',
      },
    },
  },

  plugins: [],
}

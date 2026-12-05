import Link from 'next/link'
import {
  Award,
  Check,
  CirclePlay,
  Expand,
  Eye,
  Feather,
  Flower2,
  Infinity as InfinityIcon,
  Instagram,
  Layers,
  Leaf,
  LayoutGrid,
  PackageSearch,
  Shirt,
  ShieldCheck,
  Star,
  Target,
  Truck,
  Zap,
  Banknote,
} from 'lucide-react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import Logo from '@/components/Logo'
import Reveal from '@/components/Reveal'
import SmartImage from '@/components/SmartImage'
import Button from '@/components/ui/Button'
import CategorySlider from '@/components/about/CategorySlider'
import {
  HangerIcon,
  HoodieIcon,
  PeopleIcon,
  ShieldIcon,
  SparkIcon,
} from '@/components/about/ValueIcons'
import { readAboutPage } from '@/lib/aboutSection'
import { createAdminClient } from '@/lib/supabase/admin'
import { isRazorpayEnabled } from '@/lib/razorpay'
import { formatPrice } from '@/lib/store'
import { getStoreContact } from '@/lib/storeContactServer'
import { getLiveValues } from '@/lib/liveValues'
import { fillLiveText, hasMissingValue } from '@/lib/liveText'

export const dynamic = 'force-dynamic'

// The text and photos are edited in the dashboard (About Page).
const readContent = async (supabase) => {
  const { data, error } = await supabase
    .from('settings')
    .select('announcements, shipping')
    .eq('id', 'site_settings')
    .maybeSingle()
  if (error) console.error('Could not read the About page content:', error)
  return { about: readAboutPage(data), shipping: data?.shipping }
}

export async function generateMetadata() {
  const { about } = await readContent(createAdminClient())
  return {
    title: about.seo.title,
    description: about.seo.description,
    alternates: { canonical: '/about' },
  }
}

// Icons stay the same; they follow the order of the entries.
const PROMISE_ICONS = [Award, Layers, Zap]

const STAT_ICONS = [HangerIcon, LayoutGrid, Expand, Banknote]

const STORY_ICONS = [Flower2, Layers, Shirt]

// Where each background picture sits inside its card.
const PURPOSE_LOOK = [
  {
    Icon: Target,
    frame: 'bottom-0 right-0 h-full w-4/5',
    picture: '!object-contain object-right-bottom opacity-40 md:opacity-75',
  },
  {
    Icon: Eye,
    frame: 'bottom-0 right-0 h-[92%] w-[46%]',
    picture: '!object-contain object-right-bottom opacity-25 md:opacity-100',
  },
]

const VALUE_ICONS = [HoodieIcon, ShieldIcon, PeopleIcon, SparkIcon]

const FABRIC_ICONS = [Flower2, Feather, Layers]

const CLOSING_ICONS = [Feather, InfinityIcon, Star]

const PERK_ICONS = [Truck, ShieldCheck, Award, PackageSearch]

// A centred heading with a short yellow line on each side of the small label.
function SectionTitle({ eyebrow, children }) {
  const line = <span className="h-1 w-12 rounded-full bg-gold-bright" />
  return (
    <div className="text-center">
      <p className="flex items-center justify-center gap-4 text-xs font-bold uppercase tracking-[0.3em] text-ink">
        {line}
        {eyebrow}
        {line}
      </p>
      <h2 className="mt-3 font-display text-4xl font-extrabold leading-tight tracking-tight text-ink md:text-5xl 2xl:text-6xl">
        {children}
      </h2>
    </div>
  )
}

export default async function AboutPage() {
  const supabase = createAdminClient()
  const [{ about, shipping }, products, categoryRows, live, site] = await Promise.all([
    readContent(supabase),
    supabase.from('products').select('id', { count: 'exact', head: true }).eq('is_active', true),
    supabase.from('categories').select('*').order('created_at', { ascending: false }),
    getLiveValues(supabase),
    getStoreContact(),
  ])
  const { hero, story, purpose, values, fabric, sustainability, closing } = about

  const categories = (categoryRows.data || []).filter((c) => c.is_active !== false)
  const freeShippingFrom = shipping?.free_threshold ?? 1999

  // Cards typed in the dashboard win; otherwise show live facts about the store.
  // Words such as {products} become the shop's current figures.
  const typedStats = about.stats.items
    .filter((item) => item.value)
    .map((item) => [fillLiveText(item.value, live), fillLiveText(item.label, live)])
    .filter(([value, label]) => !hasMissingValue(`${value} ${label}`))
  const stats = typedStats.length
    ? typedStats
    : [
        products.count > 0 && [`${products.count}+`, 'Styles in the store'],
        categories.length > 0 && [String(categories.length), 'Categories to explore'],
        ['S - XXL', 'Size range'],
        ['COD', 'Cash on delivery'],
      ].filter(Boolean)

  // An empty text under the first two points shows the live store facts.
  const liveDetails = [
    `On orders above ${formatPrice(freeShippingFrom)}`,
    isRazorpayEnabled() ? 'Multiple payment options' : 'Cash on delivery available',
  ]
  const perks = about.perks.items.map((item, i) => {
    const detail = fillLiveText(item.detail, live)
    return [PERK_ICONS[i], item.title, detail && !hasMissingValue(detail) ? detail : liveDetails[i]]
  })

  return (
    <div className="min-h-screen overflow-hidden bg-cream pt-[calc(66px+var(--announcement-h,0px))] md:pt-[calc(76px+var(--announcement-h,0px))]">
      <Header />
      <main>
        {/* Hero */}
        {hero.visible && (
        <section className="pt-3 md:pt-5">
          <div className="relative overflow-hidden rounded-t-2xl bg-[#F6F4F2] md:rounded-t-3xl">
            {/* The photo sits on the right and blends into the text side */}
            <div className="relative aspect-[4/3] overflow-hidden lg:absolute lg:inset-y-0 lg:right-0 lg:aspect-auto lg:w-[66%]">
              <SmartImage
                src={hero.image}
                alt="SINETERO clothing collection"
                priority
                highRes
                className="object-[74%_center] xl:object-center"
              />
              {/* Many soft steps, so there is no visible edge where the photo starts */}
              <div className="absolute inset-0 bg-[linear-gradient(0deg,#F6F4F2_0%,rgba(246,244,242,0.5)_10%,transparent_24%)] lg:bg-[linear-gradient(90deg,#F6F4F2_0%,rgba(246,244,242,0.92)_7%,rgba(246,244,242,0.72)_15%,rgba(246,244,242,0.45)_23%,rgba(246,244,242,0.18)_31%,transparent_40%)]" />
            </div>

            <div className="relative mx-auto flex max-w-wrap flex-col justify-center px-5 pb-10 pt-2 md:px-10 lg:min-h-[640px] lg:px-16 lg:py-14 xl:px-28 2xl:min-h-[750px]">
              <div className="lg:max-w-[600px] 2xl:max-w-[720px]">
                <p className="flex animate-fade-in-up items-center gap-4 text-xs font-extrabold uppercase tracking-[0.3em] text-ink">
                  <span className="h-[3px] w-14 rounded-full bg-gold-bright" />
                  {hero.eyebrow}
                </p>
                <h1 className="mt-5 animate-fade-in-up font-display text-[42px] font-extrabold leading-[1.04] tracking-tight text-ink [animation-delay:90ms] sm:text-6xl xl:text-[72px] 2xl:text-[90px]">
                  <span className="block">{hero.title}</span>
                  <span className="block sm:whitespace-nowrap">
                    {hero.title_second}{' '}
                    <span className="italic text-gold-bright">{hero.accent}</span>
                  </span>
                </h1>
                <p className="mt-5 max-w-lg animate-fade-in-up leading-relaxed text-ink/70 [animation-delay:180ms] md:text-lg 2xl:max-w-xl 2xl:text-xl">
                  {hero.text}
                </p>

                <ul className="mt-8 flex animate-fade-in-up flex-wrap gap-x-6 gap-y-3 [animation-delay:240ms]">
                  {hero.promises.map(({ title }, i) => {
                    const Icon = PROMISE_ICONS[i]
                    return title ? (
                      <li
                        key={i}
                        className="flex items-center gap-3 py-1 text-sm font-bold text-ink sm:border-l sm:border-ink/15 sm:pl-6 sm:first:border-l-0 sm:first:pl-0 2xl:text-base"
                      >
                        <Icon className="h-8 w-8 shrink-0" strokeWidth={1.5} />
                        <span className="whitespace-nowrap">{title}</span>
                      </li>
                    ) : null
                  })}
                </ul>

                <div className="mt-9 flex animate-fade-in-up flex-wrap gap-5 [animation-delay:300ms]">
                  {hero.button_text && (
                    <Button
                      href={hero.button_link}
                      arrow={false}
                      className="!px-8 !py-4 shadow-gold 2xl:text-base"
                    >
                      {hero.button_text}
                    </Button>
                  )}
                  {hero.story_button && story.visible && (
                    <a
                      href="#story"
                      className="inline-flex items-center gap-3 rounded-lg border border-ink/70 px-9 py-4 text-sm font-bold text-ink transition-all hover:-translate-y-0.5 hover:bg-ink hover:text-white 2xl:text-base"
                    >
                      <CirclePlay className="h-5 w-5" />
                      {hero.story_button}
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
        )}

        {/* Numbers */}
        {about.stats.visible && (
        <section className="mx-auto max-w-wrap px-4 pt-6 md:px-10 md:pt-10 xl:px-20">
          <dl className="grid gap-3 sm:grid-cols-2 md:gap-5 lg:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
            {stats.map(([value, label], i) => {
              const Icon = STAT_ICONS[i % STAT_ICONS.length]
              return (
                <Reveal key={label} delay={i * 80}>
                  <div className="flex h-full items-center gap-5 rounded-2xl border border-border bg-white px-6 py-6 shadow-soft lg:gap-4 lg:px-5 xl:gap-8 xl:px-10">
                    <Icon className="h-11 w-11 shrink-0 text-ink xl:h-12 xl:w-12" strokeWidth={1.5} />
                    <div>
                      <dt className="whitespace-nowrap font-display text-3xl font-extrabold leading-tight text-ink 2xl:text-4xl">
                        {value}
                      </dt>
                      <dd className="text-sm font-medium text-muted 2xl:text-base">{label}</dd>
                      <span className="mt-3 block h-1 w-10 rounded-full bg-gold" />
                    </div>
                  </div>
                </Reveal>
              )
            })}
          </dl>
        </section>
        )}

        {/* Story */}
        {story.visible && (
        <section id="story" className="sn-section scroll-mt-24 !pt-16 md:!pt-[88px]">
          <div className="relative grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            {/* Faint S mark behind the heading */}
            <div aria-hidden="true" className="pointer-events-none absolute -right-6 -top-10 hidden opacity-5 grayscale lg:block">
              <Logo markOnly className="h-64" />
            </div>

            <Reveal>
              <div className="relative">
                <div className="absolute -left-3 -top-3 h-3/5 w-1/4 rounded-2xl bg-gold md:-left-4 md:-top-4" />
                <div className="absolute -bottom-3 -right-3 h-1/4 w-1/4 rounded-2xl border-2 border-gold md:-bottom-4 md:-right-4" />
                <div className="relative aspect-[3/2] overflow-hidden rounded-2xl bg-ink shadow-card">
                  <SmartImage
                    src={story.image}
                    alt="SINETERO story"
                    highRes
                    className="origin-right scale-110 object-right"
                  />
                </div>
              </div>
            </Reveal>

            <Reveal delay={120} className="relative">
              <p className="flex items-center gap-4 text-xs font-extrabold uppercase tracking-[0.3em] text-ink">
                <span className="h-0.5 w-12 rounded-full bg-gold-bright" />
                {story.eyebrow}
              </p>
              <h2 className="mt-4 font-display text-4xl font-extrabold leading-tight tracking-tight text-ink md:text-5xl 2xl:text-6xl">
                {story.title} <span className="text-gold-bright">{story.accent}</span>
              </h2>
              <p className="mt-5 leading-relaxed text-muted md:text-[17px]">{story.paragraph_one}</p>
              <p className="mt-3 leading-relaxed text-muted md:text-[17px]">{story.paragraph_two}</p>

              <ul className="mt-8 grid gap-4 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-border">
                {story.points.map(({ first, second }, i) => {
                  const Icon = STORY_ICONS[i]
                  return first || second ? (
                    <li key={i} className="flex items-center gap-3 sm:px-4 sm:first:pl-0">
                      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#FFF0C7] text-gold-dark">
                        <Icon className="h-7 w-7" strokeWidth={1.7} />
                      </span>
                      <span className="text-sm font-extrabold leading-snug text-ink">
                        <span className="block">{first}</span>
                        <span className="block">{second}</span>
                      </span>
                    </li>
                  ) : null
                })}
              </ul>
            </Reveal>
          </div>
        </section>
        )}

        {/* Mission and vision */}
        {purpose.visible && (
        <section className="sn-section !pt-16 md:!pt-[88px]">
          <div className="grid gap-4 md:grid-cols-2 md:gap-6">
            {purpose.cards.map(({ title, text, image }, i) => {
              const { Icon, frame, picture } = PURPOSE_LOOK[i]
              return (
                <Reveal key={i} delay={i * 110} className="h-full">
                  <div className="relative h-full min-h-[280px] overflow-hidden rounded-2xl bg-ink p-7 text-white shadow-card md:p-10">
                    <div aria-hidden="true" className={`absolute ${frame}`}>
                      <SmartImage src={image} alt="" sizes="520px" className={picture} />
                    </div>
                    <div className="relative md:max-w-[56%]">
                      <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-gold text-ink">
                        <Icon className="h-7 w-7" />
                      </span>
                      <h2 className="mt-5 font-display text-2xl font-extrabold md:text-3xl">
                        {title}
                      </h2>
                      <span className="mt-2 block h-1 w-16 rounded-full bg-gold" />
                      <p className="mt-4 leading-relaxed text-white/80">{text}</p>
                    </div>
                  </div>
                </Reveal>
              )
            })}
          </div>
        </section>
        )}

        {/* Values */}
        {values.visible && (
        <section id="values" className="sn-section scroll-mt-24 !pt-16 md:!pt-[88px]">
          <SectionTitle eyebrow={values.eyebrow}>
            {values.title} <span className="text-gold-bright">{values.accent}</span>
          </SectionTitle>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
            {values.items.map(({ title, text }, i) => {
              const Icon = VALUE_ICONS[i]
              const featured = i === 0
              return (
                <Reveal key={i} delay={i * 80} className="h-full">
                  <div
                    className={`relative flex h-full flex-col overflow-hidden rounded-2xl border p-6 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-card md:p-8 ${
                      featured
                        ? 'border-ink bg-ink text-white'
                        : 'border-border bg-white text-ink shadow-soft'
                    }`}
                  >
                    {featured && (
                      <>
                        <div aria-hidden="true" className="absolute inset-y-0 right-0 w-1/2">
                          <SmartImage
                            src={values.image}
                            alt=""
                            sizes="640px"
                            className="object-left opacity-50"
                          />
                        </div>
                        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/80 to-transparent" />
                      </>
                    )}
                    <div className="relative flex flex-1 flex-col">
                      <Icon className="h-14 w-14" />
                      <h3 className="mt-4 font-display text-xl font-extrabold md:text-2xl">
                        {title}
                      </h3>
                      <p
                        className={`mt-2 leading-relaxed ${featured ? 'text-white/85' : 'text-muted'}`}
                      >
                        {text}
                      </p>
                      <span className="mt-auto block pt-5">
                        <span className="block h-1 w-12 rounded-full bg-gold" />
                      </span>
                    </div>
                  </div>
                </Reveal>
              )
            })}
          </div>
        </section>
        )}

        {/* Fabric */}
        {fabric.visible && (
        <section className="sn-section !pt-16 md:!pt-[88px]">
          <SectionTitle eyebrow={fabric.eyebrow}>
            {fabric.title} <span className="text-gold-bright">{fabric.accent}</span>
          </SectionTitle>
          <div className="mt-8 grid gap-4 md:grid-cols-3 lg:gap-5">
            {fabric.tiles.map((tile, i) => {
              const Icon = FABRIC_ICONS[i % FABRIC_ICONS.length]
              return (
                <Reveal key={i} delay={i * 90}>
                  <article className="group relative h-64 overflow-hidden rounded-2xl bg-ink md:h-72 2xl:h-80">
                    <SmartImage
                      src={tile.image}
                      alt=""
                      sizes="(max-width: 768px) 100vw, 520px"
                      className="transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-ink via-ink/70 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 flex items-center gap-4 p-5 lg:px-7 lg:py-6">
                      <Icon
                        className="h-10 w-10 shrink-0 text-white lg:h-12 lg:w-12"
                        strokeWidth={1.4}
                      />
                      <span className="h-14 w-px shrink-0 bg-white/35" />
                      <div>
                        <h3 className="font-display text-lg font-extrabold text-white lg:text-2xl">
                          {tile.title}
                        </h3>
                        <p className="mt-0.5 text-sm text-white/85">{tile.text}</p>
                      </div>
                    </div>
                  </article>
                </Reveal>
              )
            })}
          </div>
        </section>
        )}

        {about.categories.visible && (
          <CategorySlider categories={categories} content={about.categories} />
        )}

        {/* Sustainability */}
        {sustainability.visible && (
        <section id="sustainability" className="sn-section scroll-mt-24 !pt-14 md:!pt-20">
          <Reveal>
            <div className="relative overflow-hidden rounded-3xl bg-ink text-white shadow-card">
              {/* Fabric photo, cut on a slant with a yellow edge on wide screens */}
              <div className="relative h-56 sm:h-72 lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-1/2">
                <div className="absolute inset-0 hidden bg-gold lg:block lg:[clip-path:polygon(22%_0,100%_0,100%_100%,4%_100%)]" />
                <div className="absolute inset-0 lg:[clip-path:polygon(calc(22%_+_24px)_0,100%_0,100%_100%,calc(4%_+_24px)_100%)]">
                  <SmartImage
                    src={sustainability.image}
                    alt={sustainability.eyebrow || 'Sustainability'}
                    sizes="(max-width: 1024px) 100vw, 800px"
                  />
                </div>
              </div>

              <div className="relative p-7 md:p-12 lg:min-h-[400px] lg:w-[54%] lg:py-14">
                <p className="flex items-center gap-3 text-xs font-extrabold uppercase tracking-[0.3em]">
                  <Leaf className="h-7 w-7 text-gold-bright" />
                  {sustainability.eyebrow}
                </p>
                <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">
                  {sustainability.title}{' '}
                  <span className="text-gold-bright">{sustainability.accent}</span>
                </h2>
                <p className="mt-5 max-w-xl leading-relaxed text-white/85 md:text-lg">
                  {sustainability.text}
                </p>
                <ul className="mt-7 space-y-4 border-l-2 border-gold/60 pl-6 md:pl-8">
                  {sustainability.tips
                    .filter((tip) => tip.text)
                    .map((tip, i) => (
                      <li key={i} className="flex items-center gap-4 text-sm font-bold md:text-base">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gold text-ink">
                          <Check className="h-4 w-4" strokeWidth={3.5} />
                        </span>
                        {tip.text}
                      </li>
                    ))}
                </ul>
              </div>
            </div>
          </Reveal>
        </section>
        )}

        {/* Why shop with us */}
        {about.perks.visible && (
        <section className="sn-section !pt-16 md:!pt-[88px]">
          <ul className="grid gap-y-6 rounded-2xl bg-ink p-6 shadow-card sm:grid-cols-2 md:py-9 lg:grid-cols-4 lg:divide-x lg:divide-white/10 lg:px-4">
            {perks.map(([Icon, title, detail], i) => (
              <li
                key={i}
                className="flex items-center gap-5 lg:justify-center lg:px-4"
              >
                <Icon className="h-10 w-10 shrink-0 text-gold-bright" strokeWidth={1.6} />
                <span>
                  <span className="block text-sm font-extrabold text-white">{title}</span>
                  <span className="mt-0.5 block text-sm text-white/70">{detail}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
        )}

        {/* Closing call to action */}
        {closing.visible && (
        <section className="sn-section !pt-10 md:!pt-14">
          <Reveal>
            <div className="relative overflow-hidden rounded-3xl bg-ink text-white shadow-card">
              {/* The yellow side, cut on a slant on wide screens */}
              <div className="absolute inset-y-0 right-0 hidden w-[52%] bg-gold lg:block lg:[clip-path:polygon(35%_0,100%_0,100%_100%,0_100%)]" />

              <div className="relative grid lg:grid-cols-[1.15fr_1fr]">
                <div className="flex flex-col justify-center p-7 md:p-12 lg:py-14 xl:pl-20">
                  <p className="flex items-center gap-4 text-xs font-bold uppercase tracking-[0.2em] md:text-sm">
                    <span className="h-1 w-10 rounded-full bg-gold-bright" />
                    {closing.eyebrow}
                  </p>
                  <h2 className="mt-5 font-display text-[40px] font-extrabold leading-[1.06] tracking-tight md:text-6xl 2xl:text-7xl">
                    <span className="block">{closing.title}</span>
                    <span className="block">
                      <span className="text-gold-bright">{closing.accent}</span> {closing.title_end}
                    </span>
                  </h2>
                  <p className="mt-5 max-w-md leading-relaxed text-white/75 md:text-xl">
                    {closing.text}
                  </p>

                  <div className="mt-8 flex flex-wrap gap-4">
                    {closing.button_text && (
                      <Button href={closing.button_link} className="!px-8 !py-4">
                        {closing.button_text}
                      </Button>
                    )}
                    {closing.show_instagram && site.instagram && (
                      <Link
                        href={`https://www.instagram.com/${site.instagram}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group inline-flex items-center gap-3 rounded-lg border-2 border-white/80 px-6 py-3.5 text-sm font-bold transition-all hover:-translate-y-0.5 hover:bg-white hover:text-ink"
                      >
                        <Instagram className="h-5 w-5" />
                        Follow @{site.instagram}
                      </Link>
                    )}
                  </div>

                  <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-3">
                    {closing.points.map(({ title }, i) => {
                      const Icon = CLOSING_ICONS[i]
                      return title ? (
                        <li
                          key={i}
                          className="flex items-center gap-3 py-1 text-sm font-semibold sm:border-l sm:border-white/20 sm:pl-6 sm:first:border-l-0 sm:first:pl-0"
                        >
                          <Icon className="h-7 w-7 shrink-0 text-gold-bright" strokeWidth={1.7} />
                          {title}
                        </li>
                      ) : null
                    })}
                  </ul>
                </div>

                {/* Hoodie standing on a stone block */}
                <div className="flex flex-col items-center justify-end bg-gold px-6 pt-8 lg:bg-transparent">
                  <div className="relative z-10 aspect-[900/1076] w-full max-w-[260px] md:max-w-[320px] xl:max-w-[370px]">
                    <SmartImage
                      src={closing.image}
                      alt="SINETERO product"
                      sizes="(max-width: 768px) 260px, 370px"
                      className="!object-contain object-bottom drop-shadow-[0_18px_20px_rgba(11,23,39,0.35)]"
                    />
                  </div>
                  <div aria-hidden="true" className="-mt-3 w-full max-w-[480px]">
                    <div className="h-4 bg-[#F1EADF] [clip-path:polygon(4%_0,96%_0,100%_100%,0_100%)]" />
                    <div className="h-10 bg-[#D9CDBB] md:h-12" />
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </section>
        )}
      </main>
      <Footer />
    </div>
  )
}

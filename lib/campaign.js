// Rules for the email sent to newsletter subscribers. Shared by the form and
// the server, which checks everything again before sending.
export const CAMPAIGN_FIELDS = {
  subject: ['Subject', 150],
  badgeText: ['Small label', 40],
  headline: ['Headline', 120],
  bodyText: ['Message', 3000],
  offerCode: ['Coupon code', 30],
  ctaText: ['Button text', 40],
  ctaUrl: ['Button link', 500],
}

const REQUIRED = ['subject', 'headline', 'bodyText', 'ctaUrl']
const LINK = /^https:\/\/[^\s"'<>\\]+$/
const CODE = /^[A-Za-z0-9_-]+$/

// Returns { campaign } when it can be sent, otherwise { error }.
export function cleanCampaign(input) {
  const campaign = {}
  for (const [name, [label, max]] of Object.entries(CAMPAIGN_FIELDS)) {
    const value = String(input?.[name] ?? '').trim()
    if (value.length > max) return { error: `${label} is longer than ${max} characters.` }
    campaign[name] = value
  }

  const missing = REQUIRED.find((name) => !campaign[name])
  if (missing) return { error: `${CAMPAIGN_FIELDS[missing][0]} is needed.` }
  if (!LINK.test(campaign.ctaUrl)) return { error: 'The button link must start with https://' }
  if (campaign.offerCode && !CODE.test(campaign.offerCode)) {
    return { error: 'The coupon code can only have letters, numbers, - and _.' }
  }

  campaign.ctaText ||= 'Shop Now'
  return { campaign }
}

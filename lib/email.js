import { escapeHtml } from './validation'
import { emailLogo } from './brand'
import { getStoreContact } from './storeContactServer'

// Links in emails point at this site, from server config.
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '')

function getBrevoConfig() {
  const apiKey = process.env.BREVO_API_KEY
  const senderEmail = process.env.BREVO_SENDER_EMAIL || 'noreply@sinetero.com'
  const senderName = process.env.BREVO_SENDER_NAME || 'SINETERO'

  if (!apiKey) {
    throw new Error('Email service is not configured. Set BREVO_API_KEY.')
  }

  return { apiKey, senderEmail, senderName }
}

export async function sendTransactionalEmail(input) {
  const { apiKey, senderEmail, senderName } = getBrevoConfig()

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'api-key': apiKey,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      sender: { name: senderName, email: senderEmail },
      to: [{ email: input.to.email, name: input.to.name || undefined }],
      subject: input.subject,
      htmlContent: input.htmlContent,
    }),
  })

  if (!response.ok) {
    const body = await response.text()
    throw new Error(`Brevo email request failed with status ${response.status}: ${body}`)
  }

  return response.json().catch(() => ({ success: true }))
}

/**
 * Send 6-Digit OTP Email for Login or Registration
 */
export async function sendOtpEmail({ toEmail, otp, mode, name }) {
  const isRegister = mode === 'REGISTER'
  const subject = isRegister
    ? `${otp} is your SINETERO registration code`
    : `${otp} is your SINETERO login code`

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${escapeHtml(subject)}</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: #0B1727; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #ffffff;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #0B1727; padding: 40px 16px;">
        <tr>
          <td align="center">
            <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 480px; background-color: #0A1422; border-radius: 16px; border: 1px solid #1C3250; overflow: hidden; box-shadow: 0 20px 40px rgba(0,0,0,0.5);">
              
              <!-- Brand Header -->
              <tr>
                <td style="padding: 32px 32px 24px; text-align: center; border-bottom: 1px solid #182C48;">
                  ${emailLogo()}
                  <p style="margin: 4px 0 0; font-size: 11px; text-transform: uppercase; letter-spacing: 3px; color: #8a909a; font-weight: 700;">Streetwear & Lifestyle</p>
                </td>
              </tr>

              <!-- Main Content -->
              <tr>
                <td style="padding: 32px 32px 20px; text-align: center;">
                  <h2 style="margin: 0 0 12px; font-size: 20px; font-weight: 700; color: #ffffff;">
                    ${isRegister ? 'Welcome to SINETERO!' : 'Verification Code'}
                  </h2>
                  <p style="margin: 0 0 28px; font-size: 14px; line-height: 1.6; color: #9da3af;">
                    ${name ? `Hey <strong style="color: #ffffff;">${escapeHtml(name)}</strong>,<br/>` : ''}
                    ${
                      isRegister
                        ? 'Use the 6-digit code below to complete your SINETERO registration and activate your account.'
                        : 'Enter the 6-digit code below to securely sign in to your SINETERO account.'
                    }
                  </p>

                  <!-- OTP Digit Display Box -->
                  <div style="margin: 0 auto 28px; display: inline-block; background-color: #1b1e24; border: 2px solid #FDB714; border-radius: 12px; padding: 16px 32px; letter-spacing: 10px; font-size: 32px; font-weight: 900; color: #FDB714; font-family: monospace;">
                    ${otp}
                  </div>

                  <!-- Validity Note -->
                  <p style="margin: 0 0 16px; font-size: 12px; color: #6e7683; line-height: 1.5;">
                    This code is valid for <strong style="color: #e5e7eb;">10 minutes</strong>. Never share this code with anyone.
                  </p>
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="padding: 24px 32px; text-align: center; border-top: 1px solid #182C48; background-color: #081120;">
                  <p style="margin: 0 0 6px; font-size: 11px; color: #5a616d;">
                    If you did not request this verification, you can safely ignore this email.
                  </p>
                  <p style="margin: 0; font-size: 11px; color: #444a54;">
                    &copy; ${new Date().getFullYear()} SINETERO Store. All rights reserved.
                  </p>
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `

  await sendTransactionalEmail({
    to: { email: toEmail, name: name || undefined },
    subject,
    htmlContent,
  })
}

/**
 * Send Password Reset Link Email
 */
export async function sendPasswordResetEmail({ toEmail, resetUrl, name }) {
  const subject = 'Reset your SINETERO password'

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${escapeHtml(subject)}</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: #0B1727; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #ffffff;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #0B1727; padding: 40px 16px;">
        <tr>
          <td align="center">
            <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 480px; background-color: #0A1422; border-radius: 16px; border: 1px solid #1C3250; overflow: hidden; box-shadow: 0 20px 40px rgba(0,0,0,0.5);">

              <!-- Brand Header -->
              <tr>
                <td style="padding: 32px 32px 24px; text-align: center; border-bottom: 1px solid #182C48;">
                  ${emailLogo()}
                  <p style="margin: 4px 0 0; font-size: 11px; text-transform: uppercase; letter-spacing: 3px; color: #8a909a; font-weight: 700;">Streetwear & Lifestyle</p>
                </td>
              </tr>

              <!-- Main Content -->
              <tr>
                <td style="padding: 32px 32px 24px; text-align: center;">
                  <h2 style="margin: 0 0 12px; font-size: 20px; font-weight: 700; color: #ffffff;">
                    Reset Your Password
                  </h2>
                  <p style="margin: 0 0 28px; font-size: 14px; line-height: 1.6; color: #9da3af;">
                    ${name ? `Hey <strong style="color: #ffffff;">${escapeHtml(name)}</strong>,<br/>` : ''}
                    We received a request to reset the password for your SINETERO account. Click the button below to choose a new password.
                  </p>

                  <div style="text-align: center; margin-bottom: 20px;">
                    <a href="${resetUrl}" style="display: inline-block; background-color: #FDB714; color: #0B1727; text-decoration: none; padding: 14px 34px; border-radius: 8px; font-weight: 800; font-size: 14px; letter-spacing: 1px; text-transform: uppercase;">
                      RESET PASSWORD
                    </a>
                  </div>

                  <p style="margin: 0 0 16px; font-size: 12px; color: #6e7683; line-height: 1.5;">
                    This link is valid for <strong style="color: #e5e7eb;">30 minutes</strong>. If you did not request a password reset, you can safely ignore this email — your password will stay the same.
                  </p>

                  <p style="margin: 0; font-size: 11px; color: #4a515c; word-break: break-all;">
                    Or paste this link in your browser:<br/>
                    <a href="${resetUrl}" style="color: #2F66AD;">${resetUrl}</a>
                  </p>
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="padding: 24px 32px; text-align: center; border-top: 1px solid #182C48; background-color: #081120;">
                  <p style="margin: 0; font-size: 11px; color: #444a54;">
                    &copy; ${new Date().getFullYear()} SINETERO Store. All rights reserved.
                  </p>
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `

  await sendTransactionalEmail({
    to: { email: toEmail, name: name || undefined },
    subject,
    htmlContent,
  })
}

/**
 * Send Welcome Email upon Registration
 */
export async function sendWelcomeEmail({ toEmail, fullName }) {
  const subject = `Welcome to the SINETERO Family, ${fullName}!`
  const { email: helpEmail } = await getStoreContact()

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${escapeHtml(subject)}</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: #0B1727; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #ffffff;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #0B1727; padding: 40px 16px;">
        <tr>
          <td align="center">
            <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 500px; background-color: #0A1422; border-radius: 16px; border: 1px solid #1C3250; overflow: hidden; box-shadow: 0 20px 40px rgba(0,0,0,0.5);">
              
              <!-- Brand Header -->
              <tr>
                <td style="padding: 36px 32px 24px; text-align: center; border-bottom: 1px solid #182C48;">
                  ${emailLogo()}
                  <p style="margin: 4px 0 0; font-size: 11px; text-transform: uppercase; letter-spacing: 3px; color: #8a909a; font-weight: 700;">Modern Streetwear</p>
                </td>
              </tr>

              <!-- Main Content -->
              <tr>
                <td style="padding: 32px 32px 24px;">
                  <h2 style="margin: 0 0 12px; font-size: 22px; font-weight: 800; color: #ffffff; text-align: center;">
                    You're Officially In!
                  </h2>
                  <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.6; color: #9da3af; text-align: center;">
                    Hey <strong style="color: #ffffff;">${escapeHtml(fullName)}</strong>, thank you for joining SINETERO. Your account is active and ready for premium streetwear drops.
                  </p>

                  <div style="background-color: #1a1d24; border: 1px solid #2a2f3a; border-radius: 12px; padding: 20px; margin-bottom: 28px;">
                    <p style="margin: 0 0 10px; font-size: 13px; font-weight: 700; color: #ffffff;">Here is what you get with your SINETERO account:</p>
                    <ul style="margin: 0; padding-left: 20px; font-size: 13px; color: #9da3af; line-height: 1.8;">
                      <li>Live Order & AWB Courier Tracking</li>
                      <li>Faster One-Click Checkout & Saved Addresses</li>
                      <li>Exclusive VIP early access to limited edition drops</li>
                      <li>Friendly help with orders and sizing</li>
                    </ul>
                  </div>

                  <div style="text-align: center; margin-bottom: 12px;">
                    <a href="${SITE_URL}/shop" style="display: inline-block; background-color: #FDB714; color: #0B1727; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 800; font-size: 14px; letter-spacing: 0.5px;">
                      EXPLORE NEW DROPS
                    </a>
                  </div>
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="padding: 24px 32px; text-align: center; border-top: 1px solid #182C48; background-color: #081120;">
                  <p style="margin: 0 0 6px; font-size: 11px; color: #5a616d;">
                    ${helpEmail ? `Need help with an order? Email us anytime at ${escapeHtml(helpEmail)}` : ''}
                  </p>
                  <p style="margin: 0; font-size: 11px; color: #444a54;">
                    &copy; ${new Date().getFullYear()} SINETERO Store. All rights reserved.
                  </p>
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `

  try {
    await sendTransactionalEmail({
      to: { email: toEmail, name: fullName },
      subject,
      htmlContent,
    })
  } catch (err) {
    console.error('Welcome email dispatch error:', err)
  }
}

/**
 * Send VIP Welcome Email to new Newsletter Subscribers
 */
export async function sendNewsletterWelcomeEmail({ toEmail }) {
  const subject = 'Welcome to SINETERO'

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${escapeHtml(subject)}</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: #0B1727; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #ffffff;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #0B1727; padding: 40px 16px;">
        <tr>
          <td align="center">
            <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 520px; background-color: #0A1422; border-radius: 16px; border: 1px solid #1C3250; overflow: hidden; box-shadow: 0 20px 40px rgba(0,0,0,0.6);">
              
              <!-- Brand Header -->
              <tr>
                <td style="padding: 36px 32px 20px; text-align: center; border-bottom: 1px solid #182C48;">
                  <span style="display: inline-block; padding: 4px 12px; background: rgba(253, 183, 20,0.15); border: 1px solid rgba(253, 183, 20,0.3); border-radius: 20px; font-size: 11px; font-weight: 800; color: #FDB714; letter-spacing: 2px; text-transform: uppercase; margin-bottom: 10px;">
                    VIP ACCESS GRANTED
                  </span>
                  <div style="margin-top: 6px;">${emailLogo()}</div>
                  <p style="margin: 6px 0 0; font-size: 12px; text-transform: uppercase; letter-spacing: 3px; color: #8a909a; font-weight: 700;">
                    MODERN STREETWEAR
                  </p>
                </td>
              </tr>

              <!-- Main Content -->
              <tr>
                <td style="padding: 32px 32px 24px;">
                  <h2 style="margin: 0 0 12px; font-size: 22px; font-weight: 800; color: #ffffff; text-align: center;">
                    You&apos;re On The Insider List
                  </h2>
                  <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.6; color: #9da3af; text-align: center;">
                    Thank you for subscribing to SINETERO. You&apos;ll be the first to know whenever a new collection or update goes live.
                  </p>

                  <!-- CTA Button -->
                  <div style="text-align: center; margin-bottom: 12px;">
                    <a href="${SITE_URL}/shop" style="display: inline-block; background-color: #FDB714; color: #0B1727; text-decoration: none; padding: 14px 34px; border-radius: 8px; font-weight: 800; font-size: 14px; letter-spacing: 1px; text-transform: uppercase;">
                      EXPLORE NEW DROPS NOW
                    </a>
                  </div>
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="padding: 24px 32px; text-align: center; border-top: 1px solid #182C48; background-color: #081120;">
                  <p style="margin: 0 0 6px; font-size: 11px; color: #5a616d;">
                    You are receiving this email because you subscribed on our website.
                  </p>
                  <p style="margin: 0; font-size: 11px; color: #444a54;">
                    &copy; ${new Date().getFullYear()} SINETERO Store. All rights reserved.
                  </p>
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `

  try {
    await sendTransactionalEmail({
      to: { email: toEmail },
      subject,
      htmlContent,
    })
  } catch (err) {
    console.error('Newsletter welcome email dispatch error:', err)
  }
}

/**
 * Send Broadcast / Campaign Email to Subscribers
 */
export async function sendNewsletterCampaignEmail({
  toEmail,
  subject,
  headline,
  bodyText,
  badgeText = '',
  ctaText = 'SHOP NOW',
  ctaUrl = `${SITE_URL}/shop`,
  offerCode,
}) {
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${escapeHtml(subject)}</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: #0B1727; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #ffffff;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #0B1727; padding: 40px 16px;">
        <tr>
          <td align="center">
            <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 520px; background-color: #0A1422; border-radius: 16px; border: 1px solid #1C3250; overflow: hidden; box-shadow: 0 20px 40px rgba(0,0,0,0.6);">

              <!-- Brand Header -->
              <tr>
                <td style="padding: 32px 32px 20px; text-align: center; border-bottom: 1px solid #182C48;">
                  ${
                    badgeText
                      ? `<span style="display: inline-block; padding: 4px 12px; background: rgba(253, 183, 20,0.15); border: 1px solid rgba(253, 183, 20,0.3); border-radius: 20px; font-size: 11px; font-weight: 800; color: #FDB714; letter-spacing: 2px; text-transform: uppercase; margin-bottom: 10px;">${escapeHtml(badgeText)}</span>`
                      : ''
                  }
                  <div style="margin-top: 6px;">${emailLogo()}</div>
                </td>
              </tr>

              <!-- Main Content -->
              <tr>
                <td style="padding: 32px 32px 24px;">
                  <h2 style="margin: 0 0 16px; font-size: 24px; font-weight: 800; color: #ffffff; text-align: center; line-height: 1.3;">
                    ${escapeHtml(headline)}
                  </h2>
                  <div style="margin: 0 0 24px; font-size: 14px; line-height: 1.7; color: #9da3af; white-space: pre-line;">${escapeHtml(bodyText)}</div>

                  ${
                    offerCode
                      ? `
                  <div style="background: linear-gradient(135deg, rgba(253, 183, 20,0.15) 0%, rgba(47, 102, 173,0.15) 100%); border: 1.5px dashed #FDB714; border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 24px;">
                    <p style="margin: 0 0 6px; font-size: 11px; font-weight: 800; color: #2F66AD; letter-spacing: 2px; text-transform: uppercase;">
                      DISCOUNT CODE
                    </p>
                    <div style="display: inline-block; background-color: #FDB714; color: #0B1727; font-size: 18px; font-weight: 900; letter-spacing: 3px; padding: 8px 20px; border-radius: 6px;">
                      ${escapeHtml(offerCode)}
                    </div>
                  </div>
                  `
                      : ''
                  }

                  <!-- CTA Button -->
                  <div style="text-align: center; margin-bottom: 12px;">
                    <a href="${escapeHtml(ctaUrl)}" style="display: inline-block; background-color: #FDB714; color: #0B1727; text-decoration: none; padding: 14px 34px; border-radius: 8px; font-weight: 800; font-size: 14px; letter-spacing: 1px; text-transform: uppercase;">
                      ${escapeHtml(ctaText)}
                    </a>
                  </div>
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="padding: 24px 32px; text-align: center; border-top: 1px solid #182C48; background-color: #081120;">
                  <p style="margin: 0 0 6px; font-size: 11px; color: #5a616d;">
                    You are receiving this exclusive update as a SINETERO VIP subscriber.
                  </p>
                  <p style="margin: 0; font-size: 11px; color: #444a54;">
                    &copy; ${new Date().getFullYear()} SINETERO Store. All rights reserved.
                  </p>
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `

  await sendTransactionalEmail({
    to: { email: toEmail },
    subject,
    htmlContent,
  })
}

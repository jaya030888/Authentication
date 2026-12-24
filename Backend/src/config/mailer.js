import nodemailer from 'nodemailer';

let cachedTransporter = null;
let usingEthereal = false;

/**
 * Create or return a cached Nodemailer transporter.
 * Uses configured SMTP env vars when present; otherwise falls back to an Ethereal test account.
 */
async function getTransporter() {
  if (cachedTransporter) {
    return cachedTransporter;
  }

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;

  if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
    const port = Number(SMTP_PORT) || 587;
    cachedTransporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port,
      secure: port === 465,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
      },
    });
    usingEthereal = false;
    return cachedTransporter;
  }

  const testAccount = await nodemailer.createTestAccount();
  cachedTransporter = nodemailer.createTransport({
    host: testAccount.smtp.host,
    port: testAccount.smtp.port,
    secure: testAccount.smtp.secure,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });
  usingEthereal = true;
  console.log(`Nodemailer using Ethereal test account: ${testAccount.user}`);
  return cachedTransporter;
}

/**
 * Send an email and return its messageId and optional Ethereal preview URL.
 */
async function sendMail({ to, subject, html, text }) {
  const transporter = await getTransporter();
  const from = process.env.EMAIL_FROM || 'AuthVault <no-reply@authvault.local>';

  const info = await transporter.sendMail({
    from,
    to,
    subject,
    text,
    html,
  });

  const previewUrl = usingEthereal ? nodemailer.getTestMessageUrl(info) || null : null;
  if (previewUrl) {
    console.log(`Email preview URL (${to}): ${previewUrl}`);
  }

  return {
    messageId: info.messageId,
    previewUrl,
  };
}

export async function sendVerificationEmail({ to, name, verificationUrl }) {
  return sendMail({
    to,
    subject: 'Verify your AuthVault email address',
    text: `Hi ${name},\n\nPlease verify your email address by opening this link:\n${verificationUrl}\n\nThis link expires in 24 hours.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0f172a;">
        <h2 style="margin-bottom: 12px;">Verify your email address</h2>
        <p>Hi ${name},</p>
        <p>Thanks for signing up for <strong>AuthVault</strong>. Click the button below to verify your email address and activate your account.</p>
        <p style="margin: 24px 0;">
          <a href="${verificationUrl}" style="background: #6366f1; color: #ffffff; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: 600;">
            Verify Email
          </a>
        </p>
        <p style="font-size: 13px; color: #475569;">Or copy this link into your browser:<br />${verificationUrl}</p>
        <p style="font-size: 12px; color: #64748b;">This link expires in 24 hours.</p>
      </div>
    `,
  });
}

export async function sendPasswordResetEmail({ to, name, resetUrl }) {
  return sendMail({
    to,
    subject: 'Reset your AuthVault password',
    text: `Hi ${name},\n\nYou requested a password reset. Open this link to set a new password:\n${resetUrl}\n\nThis link expires in 15 minutes. If you did not request this, you can ignore this email.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0f172a;">
        <h2 style="margin-bottom: 12px;">Reset your password</h2>
        <p>Hi ${name},</p>
        <p>We received a request to reset your <strong>AuthVault</strong> password. Click the button below to choose a new password.</p>
        <p style="margin: 24px 0;">
          <a href="${resetUrl}" style="background: #6366f1; color: #ffffff; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: 600;">
            Reset Password
          </a>
        </p>
        <p style="font-size: 13px; color: #475569;">Or copy this link into your browser:<br />${resetUrl}</p>
        <p style="font-size: 12px; color: #64748b;">This link expires in 15 minutes. If you did not request a password reset, you can safely ignore this email.</p>
      </div>
    `,
  });
}

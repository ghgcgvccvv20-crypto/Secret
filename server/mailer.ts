import nodemailer from 'nodemailer';

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
}

export async function sendVerificationEmail(
  to: string,
  code: string
): Promise<void> {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT || 465);
  const secure =
    process.env.SMTP_SECURE !== undefined
      ? process.env.SMTP_SECURE.toLowerCase() === 'true'
      : port === 465;
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const from = process.env.SMTP_FROM?.trim() || user;

  if (!host || !user || !pass || !from) {
    throw new Error('SMTP is not configured');
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });

  await transporter.sendMail({
    from: `"Телегра" <${from}>`,
    to,
    subject: `Код подтверждения Телегра: ${code}`,
    text: `Ваш одноразовый код для входа в Телегра: ${code}\nКод действует 10 минут. Никому не сообщайте его.`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 460px; margin: 0 auto; padding: 24px; background: #f4f6f9; border-radius: 16px;">
        <div style="background: #ffffff; padding: 24px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <h2 style="margin: 0 0 12px; color: #0f172a; font-size: 18px;">Код входа в Телегра</h2>
          <p style="margin: 0 0 16px; color: #475569; font-size: 14px; line-height: 1.5;">
            Введите этот 6-значный код для подтверждения электронной почты:
          </p>
          <div style="background: #eef8fe; color: #0284c7; font-family: monospace; font-size: 28px; font-weight: 700; letter-spacing: 6px; text-align: center; padding: 14px; border-radius: 10px;">
            ${code}
          </div>
          <p style="margin: 16px 0 0; color: #64748b; font-size: 12px;">
            Код действует 10 минут. Если вы не запрашивали вход, просто проигнорируйте это письмо.
          </p>
        </div>
      </div>
    `,
  });
}

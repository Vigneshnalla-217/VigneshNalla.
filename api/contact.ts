import process from 'node:process';
import nodemailer from 'nodemailer';

const TARGET_EMAIL = 'vigneshnalla28@gmail.com';

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254;
}

export async function POST(request: Request): Promise<Response> {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ delivered: false, error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const name = sanitizeText(body?.name, 100);
  const email = sanitizeText(body?.email, 254);
  const subject = sanitizeText(body?.subject, 160);
  const message = sanitizeText(body?.message, 4000);

  if (name.length < 2) {
    return Response.json(
      { delivered: false, error: 'Please enter your name (at least 2 characters).' },
      { status: 400 }
    );
  }
  if (!isValidEmail(email)) {
    return Response.json(
      { delivered: false, error: 'Please enter a valid email address.' },
      { status: 400 }
    );
  }
  if (subject.length < 2) {
    return Response.json({ delivered: false, error: 'Please enter a subject.' }, { status: 400 });
  }
  if (message.length < 10) {
    return Response.json(
      { delivered: false, error: 'Please write a message of at least 10 characters.' },
      { status: 400 }
    );
  }

  const gmailUser = process.env.GMAIL_USER?.trim();
  const gmailAppPassword = process.env.GMAIL_APP_PASSWORD?.trim();
  const resendApiKey = process.env.RESEND_API_KEY?.trim();

  if (!gmailUser && !resendApiKey) {
    return Response.json(
      {
        delivered: false,
        configured: false,
        error:
          'Direct Gmail notification credentials are not configured on this server yet. Use your email app below to send this message directly to Vignesh.',
      },
      { status: 503 }
    );
  }

  if (gmailUser && gmailAppPassword) {
    try {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user: gmailUser, pass: gmailAppPassword },
      });

      await transporter.sendMail({
        from: `"Portfolio Contact" <${gmailUser}>`,
        to: TARGET_EMAIL,
        replyTo: email,
        subject: `[vigneshnalla.com] ${subject}`,
        text: `New portfolio contact submission\n\nVisitor Name: ${name}\nVisitor Email: ${email}\nSubject: ${subject}\n\nMessage:\n${message}`,
      });

      return Response.json(
        { delivered: true, message: `Your message has been delivered to ${TARGET_EMAIL}.` },
        { status: 200 }
      );
    } catch {
      if (!resendApiKey) {
        return Response.json(
          {
            delivered: false,
            configured: true,
            error: 'Gmail notification delivery failed. Please use your email app below.',
          },
          { status: 502 }
        );
      }
    }
  }

  if (resendApiKey) {
    try {
      const fromAddress =
        process.env.CONTACT_FROM_EMAIL?.trim() || 'Portfolio Contact <onboarding@resend.dev>';
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [TARGET_EMAIL],
          reply_to: email,
          subject: `[vigneshnalla.com] ${subject}`,
          text: `New portfolio contact submission\n\nVisitor Name: ${name}\nVisitor Email: ${email}\nSubject: ${subject}\n\nMessage:\n${message}`,
        }),
      });

      if (!response.ok) {
        return Response.json(
          {
            delivered: false,
            configured: true,
            error: 'The email provider could not deliver the message right now. Please try your email app below.',
          },
          { status: 502 }
        );
      }

      return Response.json(
        { delivered: true, message: `Your message has been delivered to ${TARGET_EMAIL}.` },
        { status: 200 }
      );
    } catch {
      return Response.json(
        {
          delivered: false,
          configured: true,
          error: 'Network error while sending notification. Please try your email app below.',
        },
        { status: 502 }
      );
    }
  }

  return Response.json({ delivered: false, configured: false }, { status: 503 });
}

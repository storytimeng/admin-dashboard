import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import nodemailer from "nodemailer";
import type SMTPTransport from "nodemailer/lib/smtp-transport";

export const runtime = "nodejs";
export const maxDuration = 10;

interface RelayPayload {
  smtp: {
    host: string;
    port?: number;
    secure?: boolean;
    user: string;
    pass: string;
  };
  mail: {
    from: string;
    to: string;
    subject: string;
    html?: string;
    text?: string;
    attachments?: Array<{
      filename: string;
      contentBase64: string;
      contentType?: string;
    }>;
  };
}

const MAX_CLOCK_SKEW_MS = 5 * 60 * 1000;

function verifyHmacSignature(
  secret: string,
  timestamp: string | null,
  signature: string | null,
  rawBody: string,
): boolean {
  if (!timestamp || !signature) return false;

  const tsMs = Number(timestamp);
  if (!Number.isFinite(tsMs) || Math.abs(Date.now() - tsMs) > MAX_CLOCK_SKEW_MS) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");

  const sigBuf = Buffer.from(signature, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length) return false;

  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export async function POST(request: NextRequest) {
  const secret = process.env.MAIL_RELAY_SECRET?.trim();
  if (!secret) {
    return NextResponse.json(
      { ok: false, error: "MAIL_RELAY_SECRET is not configured on relay" },
      { status: 503 },
    );
  }

  const rawBody = await request.text();
  const timestamp = request.headers.get("x-relay-timestamp");
  const signature = request.headers.get("x-relay-signature");

  if (!verifyHmacSignature(secret, timestamp, signature, rawBody)) {
    return NextResponse.json(
      { ok: false, error: "Invalid or expired relay signature" },
      { status: 401 },
    );
  }

  let payload: RelayPayload;
  try {
    payload = JSON.parse(rawBody) as RelayPayload;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload" },
      { status: 400 },
    );
  }

  const { smtp, mail } = payload;
  if (
    !smtp?.host ||
    !smtp?.user ||
    !smtp?.pass ||
    !mail?.from ||
    !mail?.to ||
    !mail?.subject
  ) {
    return NextResponse.json(
      { ok: false, error: "Missing required smtp or mail fields" },
      { status: 400 },
    );
  }

  try {
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port || 587,
      secure: Boolean(smtp.secure),
      auth: {
        user: smtp.user,
        pass: smtp.pass,
      },
      // Force IPv4 and short timeouts so serverless function completes well within 10s
      family: 4,
      connectionTimeout: 8_000,
      greetingTimeout: 8_000,
      socketTimeout: 8_000,
    } as SMTPTransport.Options);

    await transporter.sendMail({
      from: mail.from,
      to: mail.to,
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      attachments: mail.attachments?.map((a) => ({
        filename: a.filename,
        content: Buffer.from(a.contentBase64, "base64"),
        contentType: a.contentType,
      })),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "SMTP relay failed";
    return NextResponse.json(
      { ok: false, error: message },
      { status: 502 },
    );
  }
}

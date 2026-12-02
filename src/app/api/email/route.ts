import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL) return NextResponse.json({ error: "Email service is not configured" }, { status: 503 });
  try {
    const { to, subject, text, pdf, filename } = await request.json() as { to: string; subject: string; text: string; pdf?: string; filename?: string };
    if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to) || !subject || !text || (pdf !== undefined && (!pdf || pdf.length > 5_000_000))) return NextResponse.json({ error: "Invalid email data" }, { status: 400 });
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.RESEND_FROM_EMAIL, to: [to], subject, text, ...(pdf ? { attachments: [{ filename: filename || "registration.pdf", content: pdf }] } : {}) }),
    });
    if (!response.ok) return NextResponse.json({ error: "Email provider rejected the message" }, { status: 502 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not send email" }, { status: 500 });
  }
}

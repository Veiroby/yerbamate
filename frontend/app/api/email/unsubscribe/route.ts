import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyCartReminderUnsubscribe } from "@/lib/email-unsubscribe";

export const dynamic = "force-dynamic";

function page(title: string, body: string, status = 200) {
  const html = `<!DOCTYPE html>
<html lang="lv">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title></head>
<body style="margin:0;background:#f6f3ea;color:#233d32;font-family:Georgia,serif;">
  <main style="max-width:32rem;margin:4rem auto;padding:2rem;">
    <h1 style="font-weight:500;font-size:2rem;margin:0 0 1rem;">${title}</h1>
    <p style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#667065;">${body}</p>
    <p style="font-family:Arial,sans-serif;font-size:14px;"><a href="/lv" style="color:#233d32;">yerbatea.lv</a></p>
  </main>
</body>
</html>`;
  return new NextResponse(html, {
    status,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

async function unsubscribe(token: string) {
  const verified = verifyCartReminderUnsubscribe(token);
  if (!verified) {
    return page(
      "Saite nav derīga",
      "This unsubscribe link is invalid or has expired. / Šī atteikšanās saite nav derīga vai ir beigusies.",
      400,
    );
  }
  await prisma.emailPreference.upsert({
    where: { email: verified.email },
    create: { email: verified.email, cartRemindersOptOut: true },
    update: { cartRemindersOptOut: true },
  });
  return page(
    "Atgādinājumi apturēti",
    "You will no longer receive cart reminders at this address. Order emails are unchanged. / Turpmāk uz šo adresi nesūtīsim groza atgādinājumus. Pasūtījumu e-pasti nemainās.",
  );
}

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  try {
    return await unsubscribe(token);
  } catch (err) {
    console.error("[unsubscribe]", err);
    return page("Kļūda", "We could not save your preference. Please try again later.", 500);
  }
}

import "server-only";
import { sendEmail } from "@/lib/email";
import { WHEEL_PRIZE_REPLY_TO } from "@/lib/wheel/config";
import { renderWheelPrizeEmail, type WheelPrizeEmailInput } from "@/lib/wheel/render-prize-email";

/** Sends the winner email. Call only when outcome.type is not "none". */
export async function sendWheelPrizeEmail(
  input: WheelPrizeEmailInput & { to: string },
): Promise<{ ok: boolean; error?: string }> {
  const rendered = renderWheelPrizeEmail(input);
  if ("error" in rendered) return { ok: false, error: rendered.error };
  return sendEmail({
    to: input.to,
    subject: rendered.subject,
    html: rendered.html,
    replyTo: WHEEL_PRIZE_REPLY_TO,
  });
}

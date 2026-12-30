/** Emails are sent by Brevo, over HTTPS because some hosts block mail ports. */
export const canSendEmail = () =>
  Boolean(process.env.BREVO_API_KEY && process.env.EMAIL_FROM);

export async function sendEmail({ to, subject, html }) {
  const url = process.env.BREVO_API_URL || "https://api.brevo.com";
  const response = await fetch(`${url}/v3/smtp/email`, {
    method: "POST",
    headers: {
      "api-key": process.env.BREVO_API_KEY,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      sender: { name: "Edenrise", email: process.env.EMAIL_FROM },
      to: [{ email: to }],
      subject,
      htmlContent: html,
    }),
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok)
    throw new Error(`Brevo answered ${response.status}: ${await response.text()}`);
}

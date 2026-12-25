/** The parts of an email that a template produces. The recipient is added by the service. */
export interface EmailContent {
  subject: string;
  html: string;
  text: string;
}

interface ActionEmail {
  subject: string;
  name: string;
  intro: string;
  buttonLabel: string;
  link: string;
  expiry: string;
  ignoreNote: string;
}

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/** Makes a value safe inside HTML text and quoted attributes. */
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char] ?? char);
}

/** Shared layout for "click this button" emails, as HTML and plain text. */
export function renderActionEmail(email: ActionEmail): EmailContent {
  const link = escapeHtml(email.link);
  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f4f4f5;font-family:Arial,sans-serif;color:#18181b">
    <div style="max-width:480px;margin:0 auto;padding:32px;background:#ffffff;border-radius:8px">
      <p>Hi ${escapeHtml(email.name)},</p>
      <p>${escapeHtml(email.intro)}</p>
      <p style="margin:24px 0">
        <a href="${link}" style="display:inline-block;padding:12px 20px;background:#18181b;color:#ffffff;text-decoration:none;border-radius:6px">${escapeHtml(email.buttonLabel)}</a>
      </p>
      <p>${escapeHtml(email.expiry)}</p>
      <p style="font-size:13px;color:#52525b">If the button doesn't work, copy this link into your browser:<br>${link}</p>
      <p style="font-size:13px;color:#52525b">${escapeHtml(email.ignoreNote)}</p>
    </div>
  </body>
</html>`;

  const text = [
    `Hi ${email.name},`,
    email.intro,
    `${email.buttonLabel}: ${email.link}`,
    email.expiry,
    email.ignoreNote,
  ].join('\n\n');

  return { subject: email.subject, html, text };
}

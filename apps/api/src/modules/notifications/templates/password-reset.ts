import { renderActionEmail } from './layout.js';
import type { EmailContent } from './layout.js';

export function passwordResetTemplate(input: { name: string; link: string }): EmailContent {
  return renderActionEmail({
    ...input,
    subject: 'Reset your password',
    intro: 'We received a request to reset your password.',
    buttonLabel: 'Choose a new password',
    expiry: 'This link works once and expires in 1 hour.',
    ignoreNote: "If you didn't ask for this, ignore this email. Your password stays the same.",
  });
}

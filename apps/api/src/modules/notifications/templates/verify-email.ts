import { renderActionEmail } from './layout.js';
import type { EmailContent } from './layout.js';

export function verifyEmailTemplate(input: { name: string; link: string }): EmailContent {
  return renderActionEmail({
    ...input,
    subject: 'Verify your email address',
    intro: 'Thanks for signing up. Please confirm that this is your email address.',
    buttonLabel: 'Verify email',
    expiry: 'This link works once and expires in 24 hours.',
    ignoreNote: "If you didn't sign up, you can ignore this email.",
  });
}

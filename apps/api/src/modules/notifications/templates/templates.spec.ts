import { passwordResetTemplate } from './password-reset.js';
import { verifyEmailTemplate } from './verify-email.js';

const link = 'https://portal.test/page?token=abc123';

describe.each([
  ['verify email', verifyEmailTemplate, '24 hours'],
  ['password reset', passwordResetTemplate, '1 hour'],
])('%s template', (_name, template, expiry) => {
  it('puts the link and expiry in both the HTML and the text version', () => {
    const email = template({ name: 'Maya', link });

    expect(email.html).toContain(`href="${link}"`);
    expect(email.text).toContain(link);
    expect(email.html).toContain(expiry);
    expect(email.text).toContain(expiry);
  });

  it('escapes HTML in the name', () => {
    const email = template({ name: '<img src=x onerror="alert(1)">', link });

    expect(email.html).not.toContain('<img');
    expect(email.html).toContain('&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
  });
});

/** One email, ready to deliver. The sender is always MAIL_FROM, so it isn't a field here. */
export interface MailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

/**
 * The contract for delivering one email. Features depend on this, never on Nodemailer.
 * An abstract class, not an interface: it still exists at runtime, so Nest can inject it.
 */
export abstract class MailSender {
  /** Rejects when the email can't be handed over. The caller decides what to do then. */
  abstract send(message: MailMessage): Promise<void>;
}

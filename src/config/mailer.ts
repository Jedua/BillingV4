import nodemailer from "nodemailer";
import { env } from "./env";

export const mailer = nodemailer.createTransport({
  host: env.mail.host,
  port: env.mail.port,
  secure: env.mail.secure, // false en 587 (STARTTLS)
  auth: {
    user: env.mail.user,
    pass: env.mail.pass,
  },
});

export async function sendInvoiceEmail(opts: {
  to: string; cc?: string; subject: string; text?: string; html?: string;
  attachments?: { filename: string; content: Buffer | string; contentType?: string }[];
}) {
  return mailer.sendMail({
    from: env.mail.from,
    to: opts.to,
    cc: opts.cc,
    subject: opts.subject,
    text: opts.text,
    html: opts.html,
    attachments: opts.attachments,
  });
}

import nodemailer from 'nodemailer';

export class MailerService {
  private transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: Number(process.env.SMTP_PORT) || 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  async sendInvoice(to: string, xmlBuffer: Buffer, pdfBuffer: Buffer, invoiceUuid: string) {
    try {
      console.log(`Enviando factura ${invoiceUuid} a ${to}...`);

      const info = await this.transporter.sendMail({
        from: `"Facturación Virwo" <${process.env.SMTP_USER}>`,
        to: to,
        subject: `Factura ${invoiceUuid} - Virwo`,
        text: `Adjunto encontrarás los archivos XML y PDF de tu factura con folio ${invoiceUuid}.`,
        html: `
          <div style="font-family: Arial, sans-serif; color: #333;">
            <h2>¡Gracias por tu compra!</h2>
            <p>Adjunto encontrarás tu factura electrónica (CFDI 4.0).</p>
            <p><strong>Folio Fiscal:</strong> ${invoiceUuid}</p>
            <hr/>
            <p style="font-size: 12px; color: #777;">Este es un mensaje automático, por favor no respondas a este correo.</p>
          </div>
        `,
        attachments: [
          {
            filename: `${invoiceUuid}.xml`,
            content: xmlBuffer
          },
          {
            filename: `${invoiceUuid}.pdf`,
            content: pdfBuffer
          }
        ]
      });
      return true;

    } catch (error: any) {
      console.error("❌ Error enviando email:", error);
      throw new Error(`Falla SMTP: ${error.message}`);
    }
  }
}
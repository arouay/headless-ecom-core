import { injectable, inject } from 'tsyringe';
import PDFDocument from 'pdfkit';
import { OrderService } from './order.service';
import type { OrderWithItems } from './order.model';
import { OrderStatus } from './order.model';
import { BadRequestError } from '../../shared/errors/AppError';
import type { UUID } from '../../shared/types/common';

type SupportedLocale = 'en' | 'fr' | 'de' | 'es' | 'it' | 'nl';

const INVOICE_LABELS: Record<SupportedLocale, Record<string, string>> = {
  en: {
    invoice: 'INVOICE',
    invoiceNumber: 'Invoice Number',
    date: 'Date',
    orderNumber: 'Order Number',
    billTo: 'BILL TO',
    product: 'PRODUCT',
    qty: 'QTY',
    unitPrice: 'UNIT PRICE',
    total: 'TOTAL',
    subtotal: 'Subtotal',
    discount: 'Discount',
    shipping: 'Shipping',
    vat: 'VAT',
    paid: 'PAID',
    thanks: 'Thank you for your purchase.',
  },
  fr: {
    invoice: 'FACTURE',
    invoiceNumber: 'Numéro de facture',
    date: 'Date',
    orderNumber: 'Numéro de commande',
    billTo: 'FACTURER À',
    product: 'PRODUIT',
    qty: 'QTÉ',
    unitPrice: 'PRIX UNIT.',
    total: 'TOTAL',
    subtotal: 'Sous-total',
    discount: 'Remise',
    shipping: 'Livraison',
    vat: 'TVA',
    paid: 'PAYÉ',
    thanks: 'Merci pour votre achat.',
  },
  de: {
    invoice: 'RECHNUNG',
    invoiceNumber: 'Rechnungsnummer',
    date: 'Datum',
    orderNumber: 'Bestellnummer',
    billTo: 'RECHNUNG AN',
    product: 'PRODUKT',
    qty: 'MENGE',
    unitPrice: 'EINZELPREIS',
    total: 'GESAMT',
    subtotal: 'Zwischensumme',
    discount: 'Rabatt',
    shipping: 'Versand',
    vat: 'MwSt.',
    paid: 'BEZAHLT',
    thanks: 'Vielen Dank für Ihren Einkauf.',
  },
  es: {
    invoice: 'FACTURA',
    invoiceNumber: 'Número de factura',
    date: 'Fecha',
    orderNumber: 'Número de pedido',
    billTo: 'FACTURAR A',
    product: 'PRODUCTO',
    qty: 'CANT.',
    unitPrice: 'PRECIO UNIT.',
    total: 'TOTAL',
    subtotal: 'Subtotal',
    discount: 'Descuento',
    shipping: 'Envío',
    vat: 'IVA',
    paid: 'PAGADO',
    thanks: 'Gracias por su compra.',
  },
  it: {
    invoice: 'FATTURA',
    invoiceNumber: 'Numero fattura',
    date: 'Data',
    orderNumber: 'Numero ordine',
    billTo: 'FATTURARE A',
    product: 'PRODOTTO',
    qty: 'QTÀ',
    unitPrice: 'PREZZO UNIT.',
    total: 'TOTALE',
    subtotal: 'Subtotale',
    discount: 'Sconto',
    shipping: 'Spedizione',
    vat: 'IVA',
    paid: 'PAGATO',
    thanks: 'Grazie per il vostro acquisto.',
  },
  nl: {
    invoice: 'FACTUUR',
    invoiceNumber: 'Factuurnummer',
    date: 'Datum',
    orderNumber: 'Bestelnummer',
    billTo: 'FACTUREREN AAN',
    product: 'PRODUCT',
    qty: 'AANT.',
    unitPrice: 'EENHEIDSPRIJS',
    total: 'TOTAAL',
    subtotal: 'Subtotaal',
    discount: 'Korting',
    shipping: 'Verzending',
    vat: 'BTW',
    paid: 'BETAALD',
    thanks: 'Bedankt voor uw aankoop.',
  },
};

const INVOICEABLE_STATUSES = [
  OrderStatus.CONFIRMED,
  OrderStatus.PROCESSING,
  OrderStatus.SHIPPED,
  OrderStatus.DELIVERED,
];

@injectable()
export class InvoiceService {
  constructor(@inject(OrderService) private orderService: OrderService) {}

  async generateInvoicePdf(orderId: UUID, customerId?: UUID, locale?: string, currency?: string): Promise<Buffer> {
    const order = await this.orderService.getById(orderId, customerId);

    if (!INVOICEABLE_STATUSES.includes(order.status as OrderStatus)) {
      throw new BadRequestError('Invoice is only available for confirmed orders');
    }

    const lang = (locale && locale in INVOICE_LABELS ? locale : 'en') as SupportedLocale;
    const cur = currency || 'EUR';
    return this.buildPdf(order, lang, cur);
  }

  private buildPdf(order: OrderWithItems, locale: SupportedLocale, currency: string): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const l = INVOICE_LABELS[locale];
      const fmt = (amount: number | string) => {
        const num = typeof amount === 'string' ? parseFloat(amount) : amount;
        return new Intl.NumberFormat(locale, { style: 'currency', currency: currency.toUpperCase() }).format(num);
      };

      const dateLocaleMap: Record<SupportedLocale, string> = {
        en: 'en-GB',
        fr: 'fr-FR',
        de: 'de-DE',
        es: 'es-ES',
        it: 'it-IT',
        nl: 'nl-NL',
      };

      // -- Header --
      doc.fontSize(24).font('Helvetica-Bold').text('ZOWEVI', 50, 50);
      doc.fontSize(8).font('Helvetica').fillColor('#888888').text('TIMELESS ELEGANCE', 50, 78);

      doc.fillColor('#000000');
      doc.fontSize(20).font('Helvetica-Bold').text(l.invoice, 400, 50, { align: 'right' });

      // -- Invoice meta --
      const metaTop = 110;
      doc.fontSize(9).font('Helvetica').fillColor('#666666');
      doc.text(l.invoiceNumber, 400, metaTop, { align: 'right' });
      doc
        .font('Helvetica-Bold')
        .fillColor('#000000')
        .text(`INV-${order.order_number}`, 400, metaTop + 14, { align: 'right' });

      doc
        .font('Helvetica')
        .fillColor('#666666')
        .text(l.date, 400, metaTop + 34, { align: 'right' });
      doc
        .font('Helvetica-Bold')
        .fillColor('#000000')
        .text(
          new Date(order.created_at).toLocaleDateString(dateLocaleMap[locale], {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
          }),
          400,
          metaTop + 48,
          { align: 'right' },
        );

      doc
        .font('Helvetica')
        .fillColor('#666666')
        .text(l.orderNumber, 400, metaTop + 68, { align: 'right' });
      doc
        .font('Helvetica-Bold')
        .fillColor('#000000')
        .text(`#${order.order_number}`, 400, metaTop + 82, { align: 'right' });

      // -- Billing address --
      doc.fontSize(9).font('Helvetica-Bold').fillColor('#666666').text(l.billTo, 50, metaTop);
      doc.fillColor('#000000').fontSize(10).font('Helvetica');

      const ba = order.billing_address as any;
      const billingLines = [
        ba?.first_name && ba?.last_name ? `${ba.first_name} ${ba.last_name}` : null,
        ba?.company,
        ba?.address_line1,
        ba?.address_line2,
        [ba?.city, ba?.province, ba?.postal_code].filter(Boolean).join(', '),
        ba?.country_code,
      ].filter(Boolean);

      let addressY = metaTop + 16;
      for (const line of billingLines) {
        doc.text(line as string, 50, addressY);
        addressY += 14;
      }

      if (order.customer_email) {
        doc
          .fontSize(9)
          .fillColor('#666666')
          .text(order.customer_email, 50, addressY + 4);
      }

      // -- Divider --
      const tableTop = 240;
      doc
        .moveTo(50, tableTop - 10)
        .lineTo(545, tableTop - 10)
        .strokeColor('#e0e0e0')
        .stroke();

      // -- Table header --
      doc.fontSize(8).font('Helvetica-Bold').fillColor('#666666');
      doc.text(l.product, 50, tableTop);
      doc.text(l.qty, 330, tableTop, { width: 50, align: 'center' });
      doc.text(l.unitPrice, 390, tableTop, { width: 70, align: 'right' });
      doc.text(l.total, 475, tableTop, { width: 70, align: 'right' });

      doc
        .moveTo(50, tableTop + 16)
        .lineTo(545, tableTop + 16)
        .strokeColor('#e0e0e0')
        .stroke();

      // -- Table rows --
      let rowY = tableTop + 26;
      doc.font('Helvetica').fillColor('#000000').fontSize(9);

      for (const item of order.items) {
        const name = item.variant_name ? `${item.product_name} — ${item.variant_name}` : item.product_name;

        doc.text(name, 50, rowY, { width: 270 });
        doc.text(String(item.quantity), 330, rowY, { width: 50, align: 'center' });
        doc.text(fmt(item.unit_price), 390, rowY, { width: 70, align: 'right' });
        doc.text(fmt(item.total), 475, rowY, { width: 70, align: 'right' });

        rowY += 20;

        if (rowY > 700) {
          doc.addPage();
          rowY = 50;
        }
      }

      // -- Totals --
      const totalsTop = rowY + 20;
      doc.moveTo(350, totalsTop).lineTo(545, totalsTop).strokeColor('#e0e0e0').stroke();

      let totalY = totalsTop + 10;
      doc.fontSize(9).font('Helvetica').fillColor('#666666');

      doc.text(l.subtotal, 350, totalY);
      doc.fillColor('#000000').text(fmt(order.subtotal), 475, totalY, { width: 70, align: 'right' });
      totalY += 18;

      if (Number(order.discount_amount) > 0) {
        doc.fillColor('#666666').text(l.discount, 350, totalY);
        doc.fillColor('#16a34a').text(`-${fmt(order.discount_amount)}`, 475, totalY, { width: 70, align: 'right' });
        totalY += 18;
      }

      if (Number(order.shipping_total) > 0) {
        doc.fillColor('#666666').text(l.shipping, 350, totalY);
        doc.fillColor('#000000').text(fmt(order.shipping_total), 475, totalY, { width: 70, align: 'right' });
        totalY += 18;
      }

      if (Number(order.tax_amount) > 0) {
        doc.fillColor('#666666').text(l.vat, 350, totalY);
        doc.fillColor('#000000').text(fmt(order.tax_amount), 475, totalY, { width: 70, align: 'right' });
        totalY += 18;
      }

      doc.moveTo(350, totalY).lineTo(545, totalY).strokeColor('#e0e0e0').stroke();
      totalY += 10;

      doc.fontSize(12).font('Helvetica-Bold').fillColor('#000000');
      doc.text(l.total, 350, totalY);
      doc.text(fmt(order.grand_total), 475, totalY, { width: 70, align: 'right' });

      // -- Payment status --
      totalY += 30;
      doc.fontSize(9).font('Helvetica').fillColor('#16a34a').text(l.paid, 475, totalY, { width: 70, align: 'right' });

      // -- Footer --
      const footerY = 760;
      doc.moveTo(50, footerY).lineTo(545, footerY).strokeColor('#e0e0e0').stroke();

      doc.fontSize(8).font('Helvetica').fillColor('#999999');
      doc.text('ZOWEVI — Timeless Elegance', 50, footerY + 10);
      doc.text('hello@zowevi.com', 50, footerY + 22);
      doc.text(l.thanks, 400, footerY + 10, { align: 'right' });

      doc.end();
    });
  }
}

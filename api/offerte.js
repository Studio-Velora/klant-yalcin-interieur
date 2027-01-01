import { jsPDF } from 'jspdf';

function buildPdf(data) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pw = 210, lm = 20, rm = 20, cw = pw - lm - rm;
  let y = 20;

  // Header bar
  doc.setFillColor(32, 31, 29);
  doc.rect(0, 0, pw, 38, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(255, 255, 255);
  doc.text('Yalcin', lm, 18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(160, 157, 152);
  doc.text('TAPIJT & WONINGINRICHTING', lm, 25);
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text('Apeldoornselaan 243, 2573 LJ Den Haag', pw - rm, 16, { align: 'right' });
  doc.text('070 390 7020  |  info@yalcininterieur.nl', pw - rm, 22, { align: 'right' });
  doc.text('KvK 90498763  |  BTW NL004983491B94', pw - rm, 28, { align: 'right' });

  y = 50;

  // Offerte title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(181, 97, 58);
  doc.text('Offerte', lm, y);

  if (data.offerteNr) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(data.offerteNr, pw - rm, y, { align: 'right' });
  }

  y += 4;
  doc.setFontSize(9);
  doc.setTextColor(120, 120, 120);
  const datum = new Date().toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
  doc.text('Datum: ' + datum, lm, y + 6);
  y += 16;

  // Client info box
  doc.setFillColor(248, 246, 242);
  doc.roundedRect(lm, y, cw, 28, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(181, 97, 58);
  doc.text('KLANTGEGEVENS', lm + 6, y + 7);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(32, 31, 29);
  doc.text(data.naam || '', lm + 6, y + 14);
  doc.text((data.email || '') + '   |   ' + (data.telefoon || ''), lm + 6, y + 20);
  if (data.plaats) doc.text(data.plaats, lm + 6, y + 26);
  y += 36;

  // Products or services
  if (data.producten && data.producten.length > 0) {
    doc.setFillColor(248, 246, 242);
    doc.roundedRect(lm, y, cw, 8, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(181, 97, 58);
    doc.text('PRODUCT', lm + 6, y + 5.5);
    doc.text('AANTAL', lm + cw * 0.6, y + 5.5);
    doc.text('PRIJS', pw - rm - 6, y + 5.5, { align: 'right' });
    y += 12;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(32, 31, 29);
    data.producten.forEach(p => {
      if (y > 260) { doc.addPage(); y = 20; }
      doc.text(String(p.title || '').substring(0, 40), lm + 6, y);
      doc.text(String(p.qty || ''), lm + cw * 0.6, y);
      doc.text(String(p.prijs || ''), pw - rm - 6, y, { align: 'right' });
      y += 7;
    });

    // Total line
    doc.setDrawColor(235, 231, 224);
    doc.line(lm, y, pw - rm, y);
    y += 7;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Totaal (incl. btw)', lm + 6, y);
    doc.setTextColor(181, 97, 58);
    doc.text(data.totaal || '', pw - rm - 6, y, { align: 'right' });
    y += 12;
  }

  if (data.diensten) {
    doc.setFillColor(248, 246, 242);
    doc.roundedRect(lm, y, cw, 8, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(181, 97, 58);
    doc.text('AANGEVRAAGDE DIENSTEN', lm + 6, y + 5.5);
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(32, 31, 29);
    const lines = doc.splitTextToSize(data.diensten, cw - 12);
    doc.text(lines, lm + 6, y);
    y += lines.length * 5 + 6;
  }

  if (data.details) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(80, 80, 80);
    const detailLines = doc.splitTextToSize(data.details, cw - 12);
    doc.text(detailLines, lm + 6, y);
    y += detailLines.length * 4.5 + 8;
  }

  if (data.opmerking) {
    doc.setFillColor(248, 246, 242);
    doc.roundedRect(lm, y, cw, 8, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(181, 97, 58);
    doc.text('OPMERKING', lm + 6, y + 5.5);
    y += 12;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(32, 31, 29);
    const opmLines = doc.splitTextToSize(data.opmerking, cw - 12);
    doc.text(opmLines, lm + 6, y);
    y += opmLines.length * 5 + 8;
  }

  // Footer
  const fy = 280;
  doc.setDrawColor(235, 231, 224);
  doc.line(lm, fy, pw - rm, fy);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(120, 120, 120);
  doc.text('Yalcin Tapijt & Woninginrichting  |  Apeldoornselaan 243, 2573 LJ Den Haag  |  070 390 7020  |  info@yalcininterieur.nl', pw / 2, fy + 6, { align: 'center' });

  return Buffer.from(doc.output('arraybuffer'));
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const RESEND_KEY = process.env.RESEND_API_KEY;
  if (!RESEND_KEY) return res.status(500).json({ error: 'Server config error' });

  const data = req.body;
  if (!data || !data.email || !data.naam) return res.status(400).json({ error: 'Missing fields' });

  const TO = 'info@yalcininterieur.nl';
  const FROM = 'Yalcin Woninginrichting <info@yalcininterieur.nl>';

  let pdfAttachment = null;
  try {
    const pdfBuffer = buildPdf(data);
    pdfAttachment = {
      filename: (data.offerteNr || 'offerte') + '.pdf',
      content: pdfBuffer.toString('base64')
    };
  } catch (e) {
    // PDF generation failed, continue without attachment
  }

  const attachments = pdfAttachment ? [pdfAttachment] : [];

  try {
    const notifResult = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + RESEND_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: FROM,
        to: [TO],
        reply_to: data.email,
        subject: data.subject || 'Nieuwe offerteaanvraag',
        html: data.notificationHtml,
        attachments
      })
    });
    if (!notifResult.ok) {
      const err = await notifResult.text();
      return res.status(500).json({ error: 'Notification failed', detail: err });
    }

    if (data.autoresponseHtml) {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + RESEND_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: FROM,
          to: [data.email],
          subject: data.autoresponseSubject || 'Uw offerteaanvraag bij Yalcin Woninginrichting',
          html: data.autoresponseHtml,
          attachments
        })
      });
    }

    return res.status(200).json({ success: true });
  } catch (e) {
    return res.status(500).json({ error: 'Server error' });
  }
}

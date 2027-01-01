import { jsPDF } from 'jspdf';
import { createClient } from '@supabase/supabase-js';

const BEDRIJF = {
  naam: 'Yalcin Tapijt & Woninginrichting',
  adres: 'Apeldoornselaan 243',
  postcode: '2573 LJ',
  plaats: '\'s-Gravenhage',
  tel: '070-390 70 20',
  email: 'info@yalcininterieur.nl',
  website: 'yalcininterieur.nl',
  kvk: '27259012',
  btw: 'NL002303149B50',
  iban: 'NL92ABNA0431399905',
  btwPercentage: 21
};

function fmt(n) {
  return n.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function buildPdf(data) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pw = 210, lm = 22, rm = 22, cw = pw - lm - rm;
  const clay = [181, 97, 58];
  const ink = [28, 27, 25];
  const grey = [110, 108, 104];
  const lightBg = [248, 246, 242];
  const border = [228, 224, 218];
  const rx = pw - rm;
  let y = 0;

  // --- HEADER ---
  doc.setFillColor(...ink);
  doc.rect(0, 0, pw, 38, 'F');
  doc.setFillColor(...clay);
  doc.rect(0, 38, pw, 2.5, 'F');

  doc.setFont('times', 'bold');
  doc.setFontSize(24);
  doc.setTextColor(255, 255, 255);
  doc.text('Yalcin', lm, 18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(138, 134, 130);
  doc.text('TAPIJT & WONINGINRICHTING', lm, 24);

  doc.setFontSize(7.5);
  doc.setTextColor(180, 178, 174);
  doc.text(BEDRIJF.adres + ', ' + BEDRIJF.postcode + ' ' + BEDRIJF.plaats, rx, 13, { align: 'right' });
  doc.text('Tel: ' + BEDRIJF.tel + '  |  ' + BEDRIJF.email, rx, 19, { align: 'right' });
  doc.text('KvK: ' + BEDRIJF.kvk + '  |  BTW: ' + BEDRIJF.btw, rx, 25, { align: 'right' });
  doc.text('IBAN: ' + BEDRIJF.iban, rx, 31, { align: 'right' });

  y = 52;

  // --- OFFERTE TITEL ---
  doc.setFont('times', 'bold');
  doc.setFontSize(24);
  doc.setTextColor(...clay);
  doc.text('Offerte', lm, y);

  // --- META rechts, netjes uitgelijnd ---
  const datum = new Date().toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
  const geldig = new Date(Date.now() + 30 * 86400000).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });

  const labelX = rx - 58;
  const valX = rx;
  let my = y - 10;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);

  if (data.offerteNr) {
    doc.setTextColor(...grey);
    doc.text('Offertenr:', labelX, my, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...ink);
    doc.text(data.offerteNr, valX, my, { align: 'right' });
    my += 6;
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...grey);
  doc.text('Datum:', labelX, my, { align: 'right' });
  doc.setTextColor(...ink);
  doc.text(datum, valX, my, { align: 'right' });
  my += 6;

  doc.setTextColor(...grey);
  doc.text('Geldig tot:', labelX, my, { align: 'right' });
  doc.setTextColor(...ink);
  doc.text(geldig, valX, my, { align: 'right' });

  y += 16;

  // --- KLANTGEGEVENS ---
  doc.setDrawColor(...clay);
  doc.setLineWidth(0.6);
  doc.line(lm, y, lm, y + (data.plaats ? 26 : 20));
  doc.setLineWidth(0.2);

  doc.setFillColor(...lightBg);
  doc.rect(lm + 1, y, cw * 0.55, data.plaats ? 28 : 22, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...clay);
  doc.text('AAN', lm + 8, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...ink);
  doc.text(data.naam || '', lm + 8, y + 13);

  doc.setFontSize(9);
  doc.setTextColor(...grey);
  const contactLine = [data.email, data.telefoon].filter(Boolean).join('  |  ');
  if (contactLine) doc.text(contactLine, lm + 8, y + 19);
  if (data.plaats) doc.text(data.plaats, lm + 8, y + 25);

  y += (data.plaats ? 36 : 30);

  // --- PRODUCTTABEL ---
  if (data.producten && data.producten.length > 0) {
    const colW = { desc: cw * 0.44, qty: cw * 0.10, unit: cw * 0.16, btw: cw * 0.10, totaal: cw * 0.20 };
    const colX = {
      desc: lm,
      qty: lm + colW.desc,
      unit: lm + colW.desc + colW.qty,
      btw: lm + colW.desc + colW.qty + colW.unit,
      totaal: lm + colW.desc + colW.qty + colW.unit + colW.btw
    };

    doc.setFillColor(...ink);
    doc.rect(lm, y, cw, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...clay);
    doc.text('OMSCHRIJVING', colX.desc + 6, y + 5.5);
    doc.text('AANTAL', colX.qty + 4, y + 5.5);
    doc.text('PRIJS/STUK', colX.unit + 4, y + 5.5);
    doc.text('BTW', colX.btw + 4, y + 5.5);
    doc.setTextColor(255, 255, 255);
    doc.text('TOTAAL', colX.totaal + colW.totaal - 6, y + 5.5, { align: 'right' });
    y += 12;

    let subtotalIncl = 0;
    let rowEven = false;
    data.producten.forEach(p => {
      if (y > 252) { doc.addPage(); y = 20; }
      const totaal = (p.prijsTotaal != null) ? p.prijsTotaal : 0;
      const perStuk = (p.prijsPerStuk != null) ? p.prijsPerStuk : 0;
      subtotalIncl += totaal;

      if (rowEven) {
        doc.setFillColor(252, 251, 249);
        doc.rect(lm, y - 4, cw, 10, 'F');
      }
      rowEven = !rowEven;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(...ink);
      doc.text(String(p.title || '').substring(0, 38), colX.desc + 6, y);
      doc.setTextColor(...grey);
      doc.text(String(p.qty || ''), colX.qty + 4, y);
      doc.text('\u20AC ' + fmt(perStuk), colX.unit + 4, y);
      doc.text('21%', colX.btw + 4, y);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...ink);
      doc.text('\u20AC ' + fmt(totaal), colX.totaal + colW.totaal - 6, y, { align: 'right' });

      doc.setDrawColor(...border);
      y += 4;
      doc.line(lm, y, rx, y);
      y += 7;
    });

    // BTW berekening
    const exclBtw = subtotalIncl / (1 + BEDRIJF.btwPercentage / 100);
    const btwBedrag = subtotalIncl - exclBtw;

    y += 6;

    const sumLabelX = rx - 50;
    const sumValX = rx - 6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...grey);
    doc.text('Subtotaal excl. BTW', sumLabelX, y, { align: 'right' });
    doc.setTextColor(...ink);
    doc.text('\u20AC ' + fmt(exclBtw), sumValX, y, { align: 'right' });
    y += 6;

    doc.setTextColor(...grey);
    doc.text('BTW 21%', sumLabelX, y, { align: 'right' });
    doc.setTextColor(...ink);
    doc.text('\u20AC ' + fmt(btwBedrag), sumValX, y, { align: 'right' });
    y += 5;

    doc.setDrawColor(...border);
    doc.line(sumLabelX - 30, y, rx, y);
    y += 8;

    const totBoxW = rx - sumLabelX + 36;
    doc.setFillColor(...clay);
    doc.roundedRect(sumLabelX - 30, y - 5, totBoxW, 14, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(255, 255, 255);
    doc.text('Totaal incl. BTW', sumLabelX, y + 3, { align: 'right' });
    doc.setFontSize(13);
    doc.text('\u20AC ' + fmt(subtotalIncl), sumValX, y + 3, { align: 'right' });
    y += 20;
  }

  // --- DIENSTEN ---
  if (data.diensten) {
    doc.setFillColor(...lightBg);
    doc.rect(lm, y, cw, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...clay);
    doc.text('AANGEVRAAGDE DIENSTEN', lm + 6, y + 5.5);
    y += 13;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...ink);
    const lines = doc.splitTextToSize(data.diensten, cw - 14);
    doc.text(lines, lm + 7, y);
    y += lines.length * 5 + 6;
  }

  if (data.details) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...grey);
    const detailLines = doc.splitTextToSize(data.details, cw - 14);
    doc.text(detailLines, lm + 7, y);
    y += detailLines.length * 4.5 + 8;
  }

  if (data.opmerking) {
    doc.setFillColor(...lightBg);
    doc.rect(lm, y, cw, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...clay);
    doc.text('OPMERKING', lm + 6, y + 5.5);
    y += 12;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...ink);
    const opmLines = doc.splitTextToSize(data.opmerking, cw - 14);
    doc.text(opmLines, lm + 7, y);
    y += opmLines.length * 4.5 + 8;
  }

  // --- VOORWAARDEN ---
  const voorwY = Math.max(y + 10, 232);
  if (voorwY < 260) {
    doc.setDrawColor(...border);
    doc.line(lm, voorwY, rx, voorwY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...grey);
    doc.text('Alle genoemde prijzen zijn inclusief 21% BTW, tenzij anders vermeld.', lm, voorwY + 6);
    doc.text('Deze offerte is 30 dagen geldig. Tussentijdse prijswijzigingen voorbehouden.', lm, voorwY + 11);
    doc.text('Op al onze leveringen en diensten zijn onze algemene voorwaarden van toepassing.', lm, voorwY + 16);
  }

  // --- FOOTER ---
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFillColor(...ink);
    doc.rect(0, 282, pw, 15, 'F');
    doc.setFillColor(...clay);
    doc.rect(0, 281, pw, 1.5, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(148, 145, 140);
    doc.text(BEDRIJF.naam + '  |  ' + BEDRIJF.adres + ', ' + BEDRIJF.postcode + ' ' + BEDRIJF.plaats + '  |  ' + BEDRIJF.tel + '  |  ' + BEDRIJF.email, pw / 2, 287, { align: 'center' });
    doc.text('KvK: ' + BEDRIJF.kvk + '  |  BTW: ' + BEDRIJF.btw + '  |  IBAN: ' + BEDRIJF.iban, pw / 2, 292, { align: 'center' });
  }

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

    // Opslaan in Supabase
    const sbUrl = process.env.SUPABASE_URL;
    const sbKey = process.env.SUPABASE_ANON_KEY;
    if (sbUrl && sbKey) {
      try {
        const supabase = createClient(sbUrl, sbKey);
        await supabase.from('aanvragen').insert({
          offerte_nr: data.offerteNr || null,
          type: data.producten ? 'webshop' : 'wizard',
          naam: data.naam,
          email: data.email,
          telefoon: data.telefoon || null,
          plaats: data.plaats || null,
          producten: data.producten || null,
          diensten: data.diensten || null,
          opmerking: data.opmerking || null,
          totaal: data.totaal || null
        });
      } catch (_) { /* database save failed, email already sent */ }
    }

    return res.status(200).json({ success: true });
  } catch (e) {
    return res.status(500).json({ error: 'Server error' });
  }
}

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
  const pw = 210, lm = 20, rm = 20, cw = pw - lm - rm;
  const clay = [181, 97, 58];
  const ink = [32, 31, 29];
  const grey = [120, 120, 120];
  const lightBg = [248, 246, 242];
  const border = [235, 231, 224];
  let y = 0;

  // --- HEADER ---
  doc.setFillColor(...ink);
  doc.rect(0, 0, pw, 40, 'F');
  doc.setFillColor(...clay);
  doc.rect(0, 40, pw, 3, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  doc.setTextColor(255, 255, 255);
  doc.text('Yalcin', lm, 20);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(160, 157, 152);
  doc.text('TAPIJT & WONINGINRICHTING', lm, 27);

  doc.setFontSize(8);
  doc.setTextColor(200, 200, 200);
  const rx = pw - rm;
  doc.text(BEDRIJF.adres + ', ' + BEDRIJF.postcode + ' ' + BEDRIJF.plaats, rx, 14, { align: 'right' });
  doc.text('Tel: ' + BEDRIJF.tel + '  |  ' + BEDRIJF.email, rx, 20, { align: 'right' });
  doc.text('KvK: ' + BEDRIJF.kvk + '  |  BTW: ' + BEDRIJF.btw, rx, 26, { align: 'right' });
  doc.text('IBAN: ' + BEDRIJF.iban, rx, 32, { align: 'right' });

  y = 52;

  // --- OFFERTE TITEL + META ---
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(...clay);
  doc.text('Offerte', lm, y);

  const datum = new Date().toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
  const geldig = new Date(Date.now() + 30 * 86400000).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...grey);
  const metaX = pw - rm;
  if (data.offerteNr) {
    doc.text('Offertenr:', metaX - 40, y - 8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...ink);
    doc.text(data.offerteNr, metaX, y - 8, { align: 'right' });
  }
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...grey);
  doc.text('Datum:', metaX - 40, y - 2);
  doc.setTextColor(...ink);
  doc.text(datum, metaX, y - 2, { align: 'right' });
  doc.setTextColor(...grey);
  doc.text('Geldig tot:', metaX - 40, y + 4);
  doc.setTextColor(...ink);
  doc.text(geldig, metaX, y + 4, { align: 'right' });

  y += 14;

  // --- KLANTGEGEVENS ---
  doc.setFillColor(...lightBg);
  const klantH = data.plaats ? 30 : 24;
  doc.roundedRect(lm, y, cw * 0.55, klantH, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...clay);
  doc.text('AAN', lm + 6, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...ink);
  doc.text(data.naam || '', lm + 6, y + 13);
  if (data.email) doc.text(data.email + (data.telefoon ? '  |  ' + data.telefoon : ''), lm + 6, y + 19);
  if (data.plaats) {
    doc.text(data.plaats, lm + 6, y + 25);
  }
  y += klantH + 10;

  // --- PRODUCTTABEL (webshop offerte) ---
  if (data.producten && data.producten.length > 0) {
    const colW = { desc: cw * 0.45, qty: cw * 0.1, unit: cw * 0.15, btw: cw * 0.1, totaal: cw * 0.2 };
    const colX = {
      desc: lm,
      qty: lm + colW.desc,
      unit: lm + colW.desc + colW.qty,
      btw: lm + colW.desc + colW.qty + colW.unit,
      totaal: lm + colW.desc + colW.qty + colW.unit + colW.btw
    };

    // Table header
    doc.setFillColor(...lightBg);
    doc.rect(lm, y, cw, 9, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...clay);
    doc.text('OMSCHRIJVING', colX.desc + 6, y + 6);
    doc.text('AANTAL', colX.qty + 2, y + 6);
    doc.text('PRIJS/STUK', colX.unit + 2, y + 6);
    doc.text('BTW', colX.btw + 2, y + 6);
    doc.text('TOTAAL', colX.totaal + colW.totaal - 6, y + 6, { align: 'right' });
    y += 12;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...ink);

    let subtotalIncl = 0;
    data.producten.forEach(p => {
      if (y > 255) { doc.addPage(); y = 20; }
      const totaal = (p.prijsTotaal != null) ? p.prijsTotaal : 0;
      const perStuk = (p.prijsPerStuk != null) ? p.prijsPerStuk : 0;
      subtotalIncl += totaal;

      doc.setTextColor(...ink);
      doc.text(String(p.title || '').substring(0, 35), colX.desc + 6, y);
      doc.text(String(p.qty || ''), colX.qty + 2, y);
      doc.text('\u20AC ' + fmt(perStuk), colX.unit + 2, y);
      doc.setTextColor(...grey);
      doc.text('21%', colX.btw + 2, y);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...ink);
      doc.text('\u20AC ' + fmt(totaal), colX.totaal + colW.totaal - 6, y, { align: 'right' });
      doc.setFont('helvetica', 'normal');

      doc.setDrawColor(...border);
      y += 3;
      doc.line(lm, y, pw - rm, y);
      y += 6;
    });

    // BTW berekening
    const exclBtw = subtotalIncl / (1 + BEDRIJF.btwPercentage / 100);
    const btwBedrag = subtotalIncl - exclBtw;

    y += 4;
    doc.setDrawColor(...ink);
    doc.setLineWidth(0.5);
    doc.line(colX.btw, y, pw - rm, y);
    doc.setLineWidth(0.2);
    y += 8;

    // Subtotaal excl. BTW
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...grey);
    doc.text('Subtotaal excl. BTW', colX.btw - 2, y, { align: 'right' });
    doc.setTextColor(...ink);
    doc.text('\u20AC ' + fmt(exclBtw), pw - rm - 6, y, { align: 'right' });
    y += 7;

    // BTW bedrag
    doc.setTextColor(...grey);
    doc.text('BTW 21%', colX.btw - 2, y, { align: 'right' });
    doc.setTextColor(...ink);
    doc.text('\u20AC ' + fmt(btwBedrag), pw - rm - 6, y, { align: 'right' });
    y += 4;

    doc.setDrawColor(...border);
    doc.line(colX.btw - 20, y, pw - rm, y);
    y += 8;

    // Totaal incl. BTW
    doc.setFillColor(...clay);
    doc.roundedRect(colX.btw - 20, y - 5, pw - rm - colX.btw + 26, 14, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(255, 255, 255);
    doc.text('Totaal incl. BTW', colX.btw - 2, y + 3, { align: 'right' });
    doc.setFontSize(13);
    doc.text('\u20AC ' + fmt(subtotalIncl), pw - rm - 6, y + 3, { align: 'right' });
    y += 18;
  }

  // --- DIENSTEN (offerte wizard) ---
  if (data.diensten) {
    doc.setFillColor(...lightBg);
    doc.rect(lm, y, cw, 9, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...clay);
    doc.text('AANGEVRAAGDE DIENSTEN', lm + 6, y + 6);
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(...ink);
    const lines = doc.splitTextToSize(data.diensten, cw - 12);
    doc.text(lines, lm + 6, y);
    y += lines.length * 5 + 6;
  }

  if (data.details) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...grey);
    const detailLines = doc.splitTextToSize(data.details, cw - 12);
    doc.text(detailLines, lm + 6, y);
    y += detailLines.length * 4.5 + 8;
  }

  if (data.opmerking) {
    doc.setFillColor(...lightBg);
    doc.rect(lm, y, cw, 9, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...clay);
    doc.text('OPMERKING', lm + 6, y + 6);
    y += 13;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...ink);
    const opmLines = doc.splitTextToSize(data.opmerking, cw - 12);
    doc.text(opmLines, lm + 6, y);
    y += opmLines.length * 4.5 + 8;
  }

  // --- VOORWAARDEN ---
  if (y < 245) {
    y = Math.max(y + 8, 220);
    doc.setDrawColor(...border);
    doc.line(lm, y, pw - rm, y);
    y += 8;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...grey);
    doc.text('Alle genoemde prijzen zijn inclusief 21% BTW, tenzij anders vermeld.', lm, y);
    y += 5;
    doc.text('Deze offerte is 30 dagen geldig. Tussentijdse prijswijzigingen voorbehouden.', lm, y);
    y += 5;
    doc.text('Op al onze leveringen en diensten zijn onze algemene voorwaarden van toepassing.', lm, y);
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
    doc.setFontSize(7);
    doc.setTextColor(160, 157, 152);
    doc.text(BEDRIJF.naam + '  |  ' + BEDRIJF.adres + ', ' + BEDRIJF.postcode + ' ' + BEDRIJF.plaats + '  |  ' + BEDRIJF.tel + '  |  ' + BEDRIJF.email, pw / 2, 288, { align: 'center' });
    doc.text('KvK: ' + BEDRIJF.kvk + '  |  BTW: ' + BEDRIJF.btw + '  |  IBAN: ' + BEDRIJF.iban, pw / 2, 293, { align: 'center' });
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

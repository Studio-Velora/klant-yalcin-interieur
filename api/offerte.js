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
  const ink = [40, 38, 36];
  const grey = [130, 128, 124];
  const border = [215, 210, 204];
  const rx = pw - rm;
  let y = 18;

  // --- HEADER (wit, geen donker vlak) ---
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(...ink);
  doc.text('Yalcin', lm, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...grey);
  doc.text('TAPIJT & WONINGINRICHTING', lm, y + 6);

  doc.setFontSize(8);
  doc.setTextColor(...grey);
  doc.text(BEDRIJF.adres + ', ' + BEDRIJF.postcode + ' ' + BEDRIJF.plaats, rx, y - 5, { align: 'right' });
  doc.text('Tel: ' + BEDRIJF.tel + '  |  ' + BEDRIJF.email, rx, y + 1, { align: 'right' });
  doc.text('KvK: ' + BEDRIJF.kvk + '  |  BTW: ' + BEDRIJF.btw, rx, y + 7, { align: 'right' });
  doc.text('IBAN: ' + BEDRIJF.iban, rx, y + 13, { align: 'right' });

  // Dunne lijn onder header
  y += 20;
  doc.setDrawColor(...clay);
  doc.setLineWidth(0.8);
  doc.line(lm, y, rx, y);
  doc.setLineWidth(0.2);
  y += 14;

  // --- OFFERTE TITEL + META ---
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(...clay);
  doc.text('Offerte', lm, y);

  const datum = new Date().toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
  const geldig = new Date(Date.now() + 30 * 86400000).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });

  // Meta rechts: labels rechts uitgelijnd bij vaste positie, waarden rechts bij rx
  const mLabelEnd = rx - 55;
  let my = y - 8;

  if (data.offerteNr) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...grey);
    doc.text('Offertenr:', mLabelEnd, my, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...ink);
    doc.text(data.offerteNr, rx, my, { align: 'right' });
    my += 6;
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...grey);
  doc.text('Datum:', mLabelEnd, my, { align: 'right' });
  doc.setTextColor(...ink);
  doc.text(datum, rx, my, { align: 'right' });
  my += 6;

  doc.setTextColor(...grey);
  doc.text('Geldig tot:', mLabelEnd, my, { align: 'right' });
  doc.setTextColor(...ink);
  doc.text(geldig, rx, my, { align: 'right' });

  y += 16;

  // --- KLANTGEGEVENS ---
  doc.setDrawColor(...border);
  doc.setLineWidth(0.3);
  doc.rect(lm, y, cw * 0.55, data.plaats ? 28 : 22);
  doc.setLineWidth(0.2);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...clay);
  doc.text('AAN', lm + 6, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...ink);
  doc.text(data.naam || '', lm + 6, y + 13);

  doc.setFontSize(9);
  doc.setTextColor(...grey);
  const contactLine = [data.email, data.telefoon].filter(Boolean).join('  |  ');
  if (contactLine) doc.text(contactLine, lm + 6, y + 19);
  if (data.plaats) doc.text(data.plaats, lm + 6, y + 25);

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

    // Tabel-header: lichtgrijs, geen donker vlak
    doc.setDrawColor(...border);
    doc.line(lm, y, rx, y);
    y += 7;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...clay);
    doc.text('OMSCHRIJVING', colX.desc + 4, y);
    doc.text('AANTAL', colX.qty + 2, y);
    doc.text('PRIJS/STUK', colX.unit + 2, y);
    doc.text('BTW', colX.btw + 2, y);
    doc.text('TOTAAL', colX.totaal + colW.totaal - 4, y, { align: 'right' });
    y += 3;
    doc.line(lm, y, rx, y);
    y += 7;

    let subtotalIncl = 0;
    data.producten.forEach(p => {
      if (y > 252) { doc.addPage(); y = 20; }
      const totaal = (p.prijsTotaal != null) ? p.prijsTotaal : 0;
      const perStuk = (p.prijsPerStuk != null) ? p.prijsPerStuk : 0;
      subtotalIncl += totaal;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(...ink);
      doc.text(String(p.title || '').substring(0, 38), colX.desc + 4, y);
      doc.setTextColor(...grey);
      doc.text(String(p.qty || ''), colX.qty + 2, y);
      doc.text('\u20AC ' + fmt(perStuk), colX.unit + 2, y);
      doc.text('21%', colX.btw + 2, y);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...ink);
      doc.text('\u20AC ' + fmt(totaal), colX.totaal + colW.totaal - 4, y, { align: 'right' });

      doc.setDrawColor(...border);
      y += 4;
      doc.line(lm, y, rx, y);
      y += 7;
    });

    const exclBtw = subtotalIncl / (1 + BEDRIJF.btwPercentage / 100);
    const btwBedrag = subtotalIncl - exclBtw;

    y += 4;
    const sumLabelX = rx - 52;
    const sumValX = rx - 4;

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
    y += 4;

    doc.setDrawColor(...ink);
    doc.setLineWidth(0.5);
    doc.line(sumLabelX - 20, y, rx, y);
    doc.setLineWidth(0.2);
    y += 8;

    doc.setFillColor(...clay);
    const totBoxW = rx - sumLabelX + 26;
    doc.roundedRect(sumLabelX - 20, y - 5, totBoxW, 14, 2, 2, 'F');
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
    doc.setDrawColor(...border);
    doc.line(lm, y, rx, y);
    y += 7;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...clay);
    doc.text('AANGEVRAAGDE DIENSTEN', lm + 4, y);
    y += 7;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...ink);
    const lines = doc.splitTextToSize(data.diensten, cw - 8);
    doc.text(lines, lm + 4, y);
    y += lines.length * 5 + 6;
  }

  if (data.details) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...grey);
    const detailLines = doc.splitTextToSize(data.details, cw - 8);
    doc.text(detailLines, lm + 4, y);
    y += detailLines.length * 4.5 + 8;
  }

  if (data.opmerking) {
    doc.setDrawColor(...border);
    doc.line(lm, y, rx, y);
    y += 7;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...clay);
    doc.text('OPMERKING', lm + 4, y);
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...ink);
    const opmLines = doc.splitTextToSize(data.opmerking, cw - 8);
    doc.text(opmLines, lm + 4, y);
    y += opmLines.length * 4.5 + 8;
  }

  // --- VOORWAARDEN ---
  const voorwY = Math.max(y + 10, 232);
  if (voorwY < 258) {
    doc.setDrawColor(...border);
    doc.line(lm, voorwY, rx, voorwY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...grey);
    doc.text('Alle genoemde prijzen zijn inclusief 21% BTW, tenzij anders vermeld.', lm, voorwY + 6);
    doc.text('Deze offerte is 30 dagen geldig. Tussentijdse prijswijzigingen voorbehouden.', lm, voorwY + 11);
    doc.text('Op al onze leveringen en diensten zijn onze algemene voorwaarden van toepassing.', lm, voorwY + 16);
  }

  // --- FOOTER (subtiele lijn + tekst, geen donker vlak) ---
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...clay);
    doc.setLineWidth(0.5);
    doc.line(lm, 280, rx, 280);
    doc.setLineWidth(0.2);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...grey);
    doc.text(BEDRIJF.naam + '  |  ' + BEDRIJF.adres + ', ' + BEDRIJF.postcode + ' ' + BEDRIJF.plaats + '  |  ' + BEDRIJF.tel + '  |  ' + BEDRIJF.email, pw / 2, 285, { align: 'center' });
    doc.text('KvK: ' + BEDRIJF.kvk + '  |  BTW: ' + BEDRIJF.btw + '  |  IBAN: ' + BEDRIJF.iban, pw / 2, 290, { align: 'center' });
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

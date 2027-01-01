export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const RESEND_KEY = process.env.RESEND_API_KEY;
  if (!RESEND_KEY) return res.status(500).json({ error: 'Server config error' });

  const data = req.body;
  if (!data || !data.email || !data.naam) return res.status(400).json({ error: 'Missing fields' });

  const TO = 'info@yalcininterieur.nl';
  const FROM = 'Yalcin Woninginrichting <info@yalcininterieur.nl>';

  try {
    const notifResult = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + RESEND_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: FROM,
        to: [TO],
        reply_to: data.email,
        subject: data.subject || 'Nieuwe offerteaanvraag',
        html: data.notificationHtml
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
          html: data.autoresponseHtml
        })
      });
    }

    return res.status(200).json({ success: true });
  } catch (e) {
    return res.status(500).json({ error: 'Server error' });
  }
}

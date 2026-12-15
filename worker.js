const recipient = 'vedran@gastronom-connect.com';

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/api/inquiry') return env.ASSETS.fetch(request);
    if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
    if (!env.EMAIL) return new Response(null, { status: 503 });
    return sendInquiry(request, env.EMAIL);
  },
};

async function sendInquiry(request, sender) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return new Response(null, { status: 403 });
  if (request.headers.get('content-type') !== 'application/json') return new Response(null, { status: 415 });
  if (Number(request.headers.get('content-length')) > 8192) return new Response(null, { status: 413 });

  const data = await request.json().catch(() => null);
  const contact = typeof data?.contact === 'string' ? data.contact.trim() : '';
  const email = typeof data?.email === 'string' ? data.email.trim() : '';
  const message = typeof data?.message === 'string' ? data.message.trim() : '';
  if (!contact || contact.length > 110 || !message || message.length > 600 ||
      email.length > 254 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) {
    return new Response(null, { status: 400 });
  }

  try {
    const result = await sender.send({
      from: 'noreply@gastronom-connect.com',
      to: recipient,
      replyTo: email,
      subject: 'Gastronom Connect: Povpraševanje za gostinski kader',
      text: `${contact}\n${email}\n\n${message}`,
    });
    if (result?.messageId) return Response.json({ sent: true });
  } catch {
    // Do not expose provider errors or submitted details.
  }
  return new Response(null, { status: 502 });
}

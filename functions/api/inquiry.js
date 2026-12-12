const recipient = 'gabricvedran1@gmail.com';

export async function onRequestPost({ request, env }) {
  const { EMAIL_ACCOUNT_ID, EMAIL_API_TOKEN, EMAIL_FROM } = env;
  if (!EMAIL_ACCOUNT_ID || !EMAIL_API_TOKEN || !EMAIL_FROM) return new Response(null, { status: 503 });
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
    const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${EMAIL_ACCOUNT_ID}/email/sending/send`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${EMAIL_API_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: EMAIL_FROM,
        to: recipient,
        reply_to: email,
        subject: 'Gastronom Connect: Povpraševanje za gostinski kader',
        text: `${contact}\n${email}\n\n${message}`,
      }),
    });
    const { success, result } = await response.json();
    if (response.ok && success && (result?.delivered?.includes(recipient) || result?.queued?.includes(recipient))) {
      return Response.json({ sent: true });
    }
  } catch {
    // Do not expose provider errors or submitted details.
  }
  return new Response(null, { status: 502 });
}

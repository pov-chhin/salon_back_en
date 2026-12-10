type EventPayload = Record<string, unknown>;

export async function notifyN8n(url: string | undefined, payload: EventPayload) {
  if (!url) return;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-internal-secret': process.env.INTERNAL_WEBHOOK_SECRET ?? '',
    },
    body: JSON.stringify(payload),
    cache: 'no-store',
  });
  if (!response.ok) {
    console.error('n8n webhook failed', response.status, await response.text());
  }
}

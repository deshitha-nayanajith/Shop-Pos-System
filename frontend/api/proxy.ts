const HOP_BY_HOP_REQUEST_HEADERS = new Set([
  'host',
  'connection',
  'content-length',
  'accept-encoding',
  'keep-alive',
  'transfer-encoding',
]);

const HOP_BY_HOP_RESPONSE_HEADERS = new Set([
  'connection',
  'content-encoding',
  'content-length',
  'keep-alive',
  'transfer-encoding',
]);

function resolveApiBaseUrl(): string | undefined {
  if (process.env.POS_API_URL) {
    return process.env.POS_API_URL;
  }
  if (process.env.VITE_API_URL && /^https?:\/\//i.test(process.env.VITE_API_URL)) {
    return process.env.VITE_API_URL;
  }
  return undefined;
}

async function handleProxy(request: Request): Promise<Response> {
  const rawBaseUrl = resolveApiBaseUrl();
  if (!rawBaseUrl) {
    return new Response(
      JSON.stringify({
        error: 'Missing POS_API_URL environment variable on Vercel.',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const incomingUrl = new URL(request.url);
  const proxyPath = (incomingUrl.searchParams.get('__proxyPath') ?? '').replace(/^\/+/, '');
  const baseUrl = rawBaseUrl.replace(/\/+$/, '');
  const targetUrl = new URL(proxyPath ? `${baseUrl}/${proxyPath}` : baseUrl);

  incomingUrl.searchParams.forEach((value, key) => {
    if (key !== '__proxyPath') {
      targetUrl.searchParams.append(key, value);
    }
  });

  const forwardHeaders = new Headers();
  request.headers.forEach((value, key) => {
    if (!HOP_BY_HOP_REQUEST_HEADERS.has(key.toLowerCase())) {
      forwardHeaders.set(key, value);
    }
  });

  let body: ArrayBuffer | undefined;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    const buffer = await request.arrayBuffer();
    if (buffer.byteLength > 0) {
      body = buffer;
    }
  }

  try {
    const upstream = await fetch(targetUrl.toString(), {
      method: request.method,
      headers: forwardHeaders,
      body,
      redirect: 'manual',
    });

    const responseHeaders = new Headers();
    upstream.headers.forEach((value, key) => {
      if (!HOP_BY_HOP_RESPONSE_HEADERS.has(key.toLowerCase())) {
        responseHeaders.set(key, value);
      }
    });

    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: 'Failed to reach upstream POS API.',
        details: err instanceof Error ? err.message : String(err),
      }),
      { status: 502, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

export async function GET(request: Request): Promise<Response> {
  return handleProxy(request);
}

export async function POST(request: Request): Promise<Response> {
  return handleProxy(request);
}

export async function PUT(request: Request): Promise<Response> {
  return handleProxy(request);
}

export async function PATCH(request: Request): Promise<Response> {
  return handleProxy(request);
}

export async function DELETE(request: Request): Promise<Response> {
  return handleProxy(request);
}

export async function OPTIONS(request: Request): Promise<Response> {
  return handleProxy(request);
}

export async function HEAD(request: Request): Promise<Response> {
  return handleProxy(request);
}

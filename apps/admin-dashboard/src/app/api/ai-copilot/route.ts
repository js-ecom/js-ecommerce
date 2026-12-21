import { NextRequest, NextResponse } from 'next/server';

const API_GATEWAY_URL = process.env.API_GATEWAY_URL || 'http://localhost:4000';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { action, ...payload } = body;

  const endpointMap: Record<string, string> = {
    GENERATE_SEO: '/ai/generate-seo',
    REINDEX_PGVECTOR: '/ai/reindex-vectors',
    SEMANTIC_SEARCH: '/ai/semantic-search',
    COPILOT_CHAT: '/ai/copilot-chat',
  };

  const targetPath = endpointMap[action];
  if (!targetPath) {
    return NextResponse.json({ error: 'Invalid AI action' }, { status: 400 });
  }

  const upstream = await fetch(`${API_GATEWAY_URL}${targetPath}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = await upstream.json();
  return NextResponse.json(data, { status: upstream.status });
}

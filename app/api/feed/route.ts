import { NextRequest, NextResponse } from 'next/server';
import { queryFeedItems } from '@/lib/notion';

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const client = url.searchParams.get('client');
  const secret = url.searchParams.get('secret');
  const envSecret = process.env.FEED_SHARED_SECRET;

  if (envSecret && secret !== envSecret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!client) {
    return NextResponse.json({ error: 'Missing client parameter' }, { status: 400 });
  }

  try {
    const items = await queryFeedItems({ clientName: client });
    return NextResponse.json({ items });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to fetch feed items' },
      { status: 500 }
    );
  }
}

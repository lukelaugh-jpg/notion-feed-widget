import { Client as NotionClient } from '@notionhq/client';

export const notion = new NotionClient({
  auth: process.env.NOTION_TOKEN,
  notionVersion: process.env.NOTION_VERSION || '2025-09-03'
});

const TITLE_PROPERTY = process.env.NOTION_TITLE_PROPERTY || 'Name';
const CLIENT_PROPERTY = process.env.NOTION_CLIENT_PROPERTY || 'Client Name';
const CLIENT_PROPERTY_TYPE = process.env.NOTION_CLIENT_PROPERTY_TYPE || 'formula';
const DATE_PROPERTY = process.env.NOTION_DATE_PROPERTY || 'Post Date';
const MEDIA_PROPERTY = process.env.NOTION_IMAGE_PROPERTY || 'Visual';
const CAPTION_PROPERTY = process.env.NOTION_CAPTION_PROPERTY || 'Caption';

export type FeedItem = {
  id: string;
  title: string;
  clientName: string;
  postDate: string | null;
  mediaUrl: string | null;
  mediaType: 'image' | 'video' | null;
  caption: string | null;
};

function getTitle(prop: any): string {
  if (!prop) return 'Untitled';
  if (prop.type === 'title') return prop.title?.map((t: any) => t.plain_text).join('') || 'Untitled';
  if (prop.type === 'rich_text') return prop.rich_text?.map((t: any) => t.plain_text).join('') || 'Untitled';
  return 'Untitled';
}

function getText(prop: any): string | null {
  if (!prop) return null;
  if (prop.type === 'rich_text') return prop.rich_text?.map((t: any) => t.plain_text).join('') || null;
  if (prop.type === 'title') return prop.title?.map((t: any) => t.plain_text).join('') || null;
  if (prop.type === 'select') return prop.select?.name || null;
  if (prop.type === 'status') return prop.status?.name || null;
  if (prop.type === 'formula') {
    if (prop.formula?.type === 'string') return prop.formula.string || null;
    if (prop.formula?.type === 'number') return String(prop.formula.number ?? '');
  }
  if (prop.type === 'rollup') {
    if (prop.rollup?.type === 'array') {
      return prop.rollup.array?.map((v: any) => getText(v)).filter(Boolean).join(', ') || null;
    }
  }
  return null;
}

function getDate(prop: any): string | null {
  if (!prop || prop.type !== 'date') return null;
  return prop.date?.start || null;
}

function inferMediaType(url: string): 'image' | 'video' {
  const clean = url.toLowerCase().split('?')[0];
  if (/\.(mp4|mov|webm|m4v|ogg)$/.test(clean)) return 'video';
  return 'image';
}

function getMedia(prop: any): { mediaUrl: string | null; mediaType: 'image' | 'video' | null } {
  if (!prop) return { mediaUrl: null, mediaType: null };

  if (prop.type === 'files' && Array.isArray(prop.files) && prop.files.length > 0) {
    for (const file of prop.files) {
      const url = file.type === 'file' ? file.file?.url : file.type === 'external' ? file.external?.url : null;
      if (!url) continue;
      return { mediaUrl: url, mediaType: inferMediaType(url) };
    }
  }

  if (prop.type === 'url' && prop.url) {
    return { mediaUrl: prop.url, mediaType: inferMediaType(prop.url) };
  }

  return { mediaUrl: null, mediaType: null };
}

function clientFilter(clientName: string) {
  if (CLIENT_PROPERTY_TYPE === 'formula') {
    return {
      property: CLIENT_PROPERTY,
      formula: {
        string: {
          equals: clientName
        }
      }
    };
  }

  return {
    property: CLIENT_PROPERTY,
    rich_text: {
      equals: clientName
    }
  };
}

export async function queryFeedItems(params: { clientName: string; pageSize?: number }) {
  const { clientName, pageSize = 60 } = params;

  const response = await notion.request({
    path: `data_sources/${process.env.NOTION_DATABASE_ID}/query`,
    method: 'post',
    body: {
      page_size: pageSize,
      filter: {
        and: [
          clientFilter(clientName),
          {
            property: MEDIA_PROPERTY,
            files: {
              is_not_empty: true
            }
          },
          {
            property: DATE_PROPERTY,
            date: {
              is_not_empty: true
            }
          }
        ]
      },
      sorts: [
        {
          property: DATE_PROPERTY,
          direction: 'ascending'
        },
        {
          timestamp: 'created_time',
          direction: 'ascending'
        }
      ]
    }
  }) as any;

  const items: FeedItem[] = (response.results || []).map((page: any) => {
    const props = page.properties || {};
    const media = getMedia(props[MEDIA_PROPERTY]);
    return {
      id: page.id,
      title: getTitle(props[TITLE_PROPERTY]),
      clientName: getText(props[CLIENT_PROPERTY]) || clientName,
      postDate: getDate(props[DATE_PROPERTY]),
      mediaUrl: media.mediaUrl,
      mediaType: media.mediaType,
      caption: getText(props[CAPTION_PROPERTY])
    };
  });

  return items;
}

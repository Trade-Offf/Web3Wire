import { ofetch } from 'ofetch';
import { BaseAdapter, CrawlContext, CrawlerResult } from '@/crawler/base';

export default class ApiAdapter extends BaseAdapter {
  type() { return 'API'; }

  async fetch(ctx: CrawlContext): Promise<CrawlerResult[]> {
    const url = ctx.config?.url;
    if (!url) return [];

    const headers = ctx.config?.headers || {};
    const params = ctx.config?.params || {};
    const transformPath: string | undefined = ctx.config?.transform; // path like 'data.items'

    const data = await ofetch(url, { headers, query: params });

    let items: any = data;
    if (transformPath) {
      for (const key of transformPath.split('.')) {
        if (items && key in items) items = items[key]; else { items = []; break; }
      }
    }

    if (!Array.isArray(items)) items = [];

    return items.map((it: any): CrawlerResult => ({
      externalId: String(it.id ?? it.guid ?? it.url ?? it.link ?? it.title),
      title: String(it.title ?? it.name ?? it.headline ?? ''),
      url: String(it.url ?? it.link ?? ''),
      summary: it.summary ?? it.description ?? undefined,
      content: it.content ?? undefined,
      publishedAt: it.publishedAt ? new Date(it.publishedAt) : undefined,
      metadata: it,
    }));
  }
}

import { ofetch } from 'ofetch';
import { XMLParser } from 'fast-xml-parser';
import { BaseAdapter, CrawlContext, CrawlerResult } from '@/crawler/base';

export default class RssAdapter extends BaseAdapter {
  type() { return 'RSS'; }

  async fetch(ctx: CrawlContext): Promise<CrawlerResult[]> {
    const urls: string[] = Array.isArray(ctx.config?.url) ? ctx.config.url : [ctx.config?.url].filter(Boolean);
    const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_', parseTagValue: true });
    const results: CrawlerResult[] = [];

    for (const url of urls) {
      if (!url) continue;
      const xml = await ofetch<string>(url, { parseResponse: txt => txt });
      const json = parser.parse(xml);

      const channelItems: any[] = json?.rss?.channel?.item || [];
      if (channelItems.length) {
        for (const it of channelItems) {
          const link: string = it.link || it?.enclosure?.['@_url'] || '';
          const guid: string = (typeof it.guid === 'string') ? it.guid : (it.guid?.['#text'] || link || it.title);
          results.push({
            externalId: guid || link || it.title,
            title: it.title || link || guid,
            url: link || guid,
            summary: it.description,
            publishedAt: it.pubDate ? new Date(it.pubDate) : undefined,
            metadata: { raw: { guid: it.guid } },
          });
        }
        continue;
      }

      const entries: any[] = json?.feed?.entry || [];
      for (const e of entries) {
        const linkEl = Array.isArray(e.link) ? e.link[0] : e.link;
        const href: string = linkEl?.['@_href'] || '';
        const id: string = e.id || href || e.title;
        results.push({
          externalId: id,
          title: (typeof e.title === 'string') ? e.title : (e.title?._ || href || id),
          url: href || id,
          summary: (typeof e.summary === 'string') ? e.summary : (e.summary?._),
          publishedAt: e.published ? new Date(e.published) : (e.updated ? new Date(e.updated) : undefined),
        });
      }
    }

    return results;
  }
}

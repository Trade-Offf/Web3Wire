import { ofetch } from 'ofetch';
import * as cheerio from 'cheerio';
import { BaseAdapter, CrawlContext, CrawlerResult } from '@/crawler/base';

export default class HtmlAdapter extends BaseAdapter {
  type() { return 'HTML'; }

  async fetch(ctx: CrawlContext): Promise<CrawlerResult[]> {
    const url = ctx.config?.url;
    if (!url) return [];

    const html = await ofetch<string>(url, { parseResponse: txt => txt });
    const $ = cheerio.load(html);

    const sel = ctx.config?.selectors || {};
    const containerSel = sel.container || 'article';

    const items: CrawlerResult[] = [];
    $(containerSel).each((_i, el) => {
      const titleSel = sel.title || 'h2 a';
      const urlSel = sel.url || titleSel;
      const contentSel = sel.content || 'p';
      const dateSel = sel.date;

      const title = $(el).find(titleSel).text().trim();
      const link = $(el).find(urlSel).attr('href') || '';
      const summary = $(el).find(contentSel).first().text().trim();
      const dateTxt = dateSel ? $(el).find(dateSel).text().trim() : '';

      items.push({
        externalId: link || title,
        title: title || link,
        url: link,
        summary,
        publishedAt: dateTxt ? new Date(dateTxt) : undefined,
        metadata: { from: url },
      });
    });

    return items;
  }
}

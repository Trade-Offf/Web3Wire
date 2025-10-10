import ApiAdapter from '@/crawler/adapters/api';
import HtmlAdapter from '@/crawler/adapters/html';
import RssAdapter from '@/crawler/adapters/rss';
import { BaseAdapter } from '@/crawler/base';

export function createAdapter(type: string): BaseAdapter | null {
  switch ((type || '').toUpperCase()) {
    case 'RSS': return new RssAdapter();
    case 'API': return new ApiAdapter();
    case 'HTML': return new HtmlAdapter();
    default: return null;
  }
}

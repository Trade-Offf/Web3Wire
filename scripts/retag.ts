import 'dotenv/config';
import { retagNews } from '@/services/tags';

async function main() {
  const days = parseInt(process.env.RETAG_DAYS || '3');
  const limit = parseInt(process.env.RETAG_LIMIT || '500');
  const res = await retagNews({ days, limit });
  console.log(JSON.stringify(res));
}

main().catch(err => { console.error(err); process.exit(1); });

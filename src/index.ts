import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';

const PORT = parseInt(process.env.APP_PORT || process.env.PORT || '3000');
const HOST = process.env.HOST || '0.0.0.0';

const app = Fastify({ logger: true });

await app.register(cors, { origin: true, credentials: true });
await app.register(helmet, { contentSecurityPolicy: false });
await app.register(rateLimit, { max: 100, timeWindow: '1 minute' });

app.get('/health', async () => ({ ok: true }));

app.setErrorHandler((err, _req, reply) => {
  app.log.error(err);
  reply.status(500).send({ ok: false });
});

app.listen({ port: PORT, host: HOST }).then(() => {
  app.log.info(`listening on http://${HOST}:${PORT}`);
});

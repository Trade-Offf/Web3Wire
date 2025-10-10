import { describe, it, expect } from 'vitest';
import Fastify from 'fastify';
import healthRoutes from '@/routes/health';

async function buildApp() {
  const app = Fastify();
  await app.register(healthRoutes);
  return app;
}

describe('health route', () => {
  it('should return ok', async () => {
    const app = await buildApp();
    const res = await app.inject({ method: 'GET', url: '/health' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
  });
});

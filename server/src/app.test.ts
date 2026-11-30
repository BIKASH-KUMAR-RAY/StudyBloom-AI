import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

process.env.NODE_ENV = 'test';
const { app } = await import('./app.js');

describe('StudyBloom API', () => {
  it('returns health status', async () => {
    const response = await request(app).get('/api/v1/health');
    assert.equal(response.status, 200);
    assert.equal(response.body.data.status, 'ok');
  });

  it('returns not found for unknown routes', async () => {
    const response = await request(app).get('/api/v1/unknown');
    assert.equal(response.status, 404);
    assert.equal(response.body.error.code, 'NOT_FOUND');
  });
});

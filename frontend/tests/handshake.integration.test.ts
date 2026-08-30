import { describe, it, expect, vi, afterEach } from 'vitest';
import { spawnBackend } from '../electron/backend-process';
import * as path from 'path';

vi.mock('electron', () => ({
  app: {
    isPackaged: false,
    getAppPath: vi.fn(() => path.join(__dirname, '..')),
  },
}));

// Note: To test the real integration, we must not mock child_process.
// We are in Vite/Vitest environment running Node, so spawn works.

describe('handshake.integration', () => {
  const testSecret = 'integration-secret-test';
  const testDb = 'integration_temp.db'; // SQLite will create it

  let kills: (() => void)[] = [];
  afterEach(() => {
    kills.forEach((k) => k());
    kills = [];
  });

  it('spawns real backend and asserts ready', async () => {
    const { status: result, kill } = await spawnBackend(testSecret, testDb);
    kills.push(kill);
    
    if (result.kind !== 'ready') {
      console.error('Backend crashed:', result);
    }
    expect(result.kind).toBe('ready');
    if (result.kind === 'ready') {
       expect(result.port).toBeGreaterThan(0);
       
       // Now we try fetch health with the secret
       const res = await fetch(`http://127.0.0.1:${result.port}/health`, {
         headers: { Authorization: `Bearer ${testSecret}` }
       });
       expect(res.status).toBe(200);
       const data = await res.json();
       expect(data.db_connected).toBe(true);
    }
  }, 15000);

  it('spawns real backend and health fails auth mismatch', async () => {
    const { status: result, kill } = await spawnBackend(testSecret, testDb);
    kills.push(kill);
    
    if (result.kind !== 'ready') {
      console.error('Backend crashed:', result);
    }
    expect(result.kind).toBe('ready');
    if (result.kind === 'ready') {
       const res = await fetch(`http://127.0.0.1:${result.port}/health`, {
         headers: { Authorization: `Bearer wrong_secret` }
       });
       expect(res.status).toBe(401);
    }
  }, 15000);
});

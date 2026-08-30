import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { spawnBackend, resolvePythonExecutable } from '../electron/backend-process';
import { STARTUP_TIMEOUT_MS } from '../src/types';
import { EventEmitter } from 'events';
import * as child_process from 'child_process';
import * as electron from 'electron';

vi.mock('child_process', () => ({
  spawn: vi.fn(),
}));

vi.mock('electron', () => ({
  app: {
    isPackaged: false,
    getAppPath: vi.fn(() => '/mock/app/path'),
    getPath: vi.fn(),
  },
}));

describe('backend-process', () => {
  let mockChildProcess: any;

  beforeEach(() => {
    vi.useFakeTimers();
    mockChildProcess = new EventEmitter();
    mockChildProcess.stdout = new EventEmitter();
    mockChildProcess.stderr = new EventEmitter();
    mockChildProcess.kill = vi.fn();
    
    vi.mocked(child_process.spawn).mockReturnValue(mockChildProcess as any);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('resolves Python executable correctly in dev', () => {
    const p = resolvePythonExecutable();
    expect(p).toMatch(/[\\/]\.venv[\\/]Scripts[\\/]python\.exe$/);
  });

  it('handles ready state when port is parsed from stdout', async () => {
    const promise = spawnBackend('secret123', 'db.sqlite');
    
    // Simulate stdout data
    mockChildProcess.stdout.emit('data', Buffer.from('Some log message\n{"port": 8080, "status": "ready"}\n'));
    
    const { status } = await promise;
    expect(status).toEqual({ kind: 'ready', port: 8080 });
  });

  it('handles spawn error when binary not found', async () => {
    // Instead of emitting on child process, we simulate throw
    vi.mocked(child_process.spawn).mockImplementationOnce(() => {
      throw new Error('ENOENT');
    });

    const promise = spawnBackend('secret123', 'db.sqlite');
    const { status } = await promise;
    expect(status).toEqual({ kind: 'spawn-error', detail: 'ENOENT' });
  });

  it('handles spawn error via error event', async () => {
    const promise = spawnBackend('secret123', 'db.sqlite');
    mockChildProcess.emit('error', new Error('EACCES'));
    const { status } = await promise;
    expect(status).toEqual({ kind: 'spawn-error', detail: 'EACCES' });
  });

  it('handles timeout when stdout never sends ready line', async () => {
    const promise = spawnBackend('secret123', 'db.sqlite');
    
    // Fast-forward time
    vi.advanceTimersByTime(STARTUP_TIMEOUT_MS);
    
    const { status } = await promise;
    expect(status).toEqual({ kind: 'timeout' });
    expect(mockChildProcess.kill).toHaveBeenCalled();
  });

  it('handles crash and collects stderr', async () => {
    const promise = spawnBackend('secret123', 'db.sqlite');
    
    mockChildProcess.stderr.emit('data', Buffer.from('Traceback (most recent call last):\n'));
    mockChildProcess.stderr.emit('data', Buffer.from('ValueError: something\n'));
    mockChildProcess.emit('exit');
    
    const { status } = await promise;
    expect(status).toEqual({ 
      kind: 'crashed', 
      stderrTail: 'Traceback (most recent call last):\n\nValueError: something' 
    });
  });
});

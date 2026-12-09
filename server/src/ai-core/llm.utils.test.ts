import { describe, it, expect, vi } from 'vitest';
import { callWithTimeout, LLMError, createTimeoutSignal } from './llm.utils';

describe('LLM Utils', () => {
  describe('callWithTimeout', () => {
    it('should resolve successfully', async () => {
      const result = await callWithTimeout(
        async () => 'success',
        { timeoutMs: 1000 }
      );
      expect(result).toBe('success');
    });

    it('should timeout when operation takes too long', async () => {
      await expect(
        callWithTimeout(
          async (signal) => {
            await new Promise((resolve, reject) => {
              const timeout = setTimeout(resolve, 200);
              signal.addEventListener('abort', () => {
                clearTimeout(timeout);
                reject(new DOMException('Aborted', 'AbortError'));
              }, { once: true });
            });
            return 'slow';
          },
          { timeoutMs: 50 }
        )
      ).rejects.toThrow(LLMError);
    });

    it('should abort when external signal is aborted', async () => {
      const controller = new AbortController();
      setTimeout(() => controller.abort(), 10);

      await expect(
        callWithTimeout(
          async (signal) => {
            await new Promise((resolve, reject) => {
              const timeout = setTimeout(resolve, 200);
              signal.addEventListener('abort', () => {
                clearTimeout(timeout);
                reject(new DOMException('Aborted', 'AbortError'));
              }, { once: true });
            });
            return 'slow';
          },
          { signal: controller.signal, timeoutMs: 1000 }
        )
      ).rejects.toThrow(LLMError);
    });

    it('should retry on transient failure', async () => {
      let attempts = 0;
      const result = await callWithTimeout(
        async () => {
          attempts++;
          if (attempts < 2) throw new Error('transient');
          return 'success';
        },
        { timeoutMs: 1000, retries: 3, retryDelayMs: 10 }
      );
      expect(result).toBe('success');
      expect(attempts).toBe(2);
    });

    it('should throw after max retries', async () => {
      await expect(
        callWithTimeout(
          async () => {
            throw new Error('permanent');
          },
          { timeoutMs: 1000, retries: 2, retryDelayMs: 10 }
        )
      ).rejects.toThrow(LLMError);
    });

    it('should handle rate limit and retry successfully', async () => {
      let attempts = 0;
      const mockError = {
        status: 429,
        headers: { get: () => '1' }, // 1 second
      } as unknown as Response;

      const result = await callWithTimeout(
        async () => {
          attempts++;
          if (attempts < 2) throw mockError;
          return 'success';
        },
        { timeoutMs: 5000, retries: 3, retryDelayMs: 10 }
      );
      expect(result).toBe('success');
      expect(attempts).toBe(2);
    });
  });

  describe('createTimeoutSignal', () => {
    it('should abort after specified timeout', async () => {
      const signal = createTimeoutSignal(50);
      expect(signal.aborted).toBe(false);

      await new Promise((resolve) => setTimeout(resolve, 100));
      expect(signal.aborted).toBe(true);
    });
  });

  describe('LLMError', () => {
    it('should have correct properties', () => {
      const error = new LLMError('test', 'TIMEOUT', 5000);
      expect(error.message).toBe('test');
      expect(error.code).toBe('TIMEOUT');
      expect(error.retryAfterMs).toBe(5000);
      expect(error.name).toBe('LLMError');
    });
  });
});
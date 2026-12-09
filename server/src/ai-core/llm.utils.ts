export interface LLMCallOptions {
  timeoutMs?: number;
  signal?: AbortSignal;
  retries?: number;
  retryDelayMs?: number;
}

export interface LLMResponse<T> {
  data: T;
  usage?: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  };
}

export class LLMError extends Error {
  constructor(
    message: string,
    public readonly code: 'TIMEOUT' | 'ABORTED' | 'RATE_LIMIT' | 'PROVIDER_ERROR' | 'VALIDATION_ERROR',
    public readonly retryAfterMs?: number
  ) {
    super(message);
    this.name = 'LLMError';
  }
}

export async function callWithTimeout<T>(
  fn: (signal: AbortSignal) => Promise<T>,
  options: LLMCallOptions = {}
): Promise<T> {
  const {
    timeoutMs = 60_000,
    signal,
    retries = 3,
    retryDelayMs = 1_000,
  } = options;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  // Manually handle both signals
  const abortHandler = () => controller.abort();
  signal?.addEventListener('abort', abortHandler, { once: true });

  let lastError: Error | undefined;

  try {
    for (let attempt = 0; attempt <= retries; attempt++) {
      // Check if aborted before each attempt
      if (controller.signal.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }

      try {
        // Use Promise.race to enforce timeout on the actual operation
        const result = await Promise.race([
          fn(controller.signal),
          new Promise<never>((_, reject) => {
            const abortHandler = () => reject(new DOMException('Aborted', 'AbortError'));
            controller.signal.addEventListener('abort', abortHandler, { once: true });
          }),
        ]);
        clearTimeout(timeoutId);
        return result;
      } catch (error) {
        // Don't clear timeout here - we might retry

        if (error instanceof DOMException && error.name === 'AbortError') {
          if (signal?.aborted) {
            throw new LLMError('Request aborted by caller', 'ABORTED');
          }
          throw new LLMError(`Request timed out after ${timeoutMs}ms`, 'TIMEOUT');
        }

        lastError = error instanceof Error ? error : new Error(String(error));

        // Check for rate limit errors
        if (isRateLimitError(error)) {
          const retryAfter = extractRetryAfter(error) ?? retryDelayMs * Math.pow(2, attempt);
          if (attempt < retries) {
            await sleep(retryAfter);
            continue;
          }
          throw new LLMError('Rate limit exceeded', 'RATE_LIMIT', retryAfter);
        }

        // For other errors, retry with exponential backoff
        if (attempt < retries) {
          await sleep(retryDelayMs * Math.pow(2, attempt));
          continue;
        }
      }
    }

    throw new LLMError(
      lastError?.message ?? 'LLM call failed after retries',
      'PROVIDER_ERROR'
    );
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', abortHandler);
  }
}

function isRateLimitError(error: unknown): boolean {
  if (error && typeof error === 'object' && 'status' in error) {
    return (error as { status: number }).status === 429;
  }
  if (error instanceof Error) {
    return error.message.includes('429') || error.message.includes('rate limit');
  }
  return false;
}

function extractRetryAfter(error: unknown): number | undefined {
  if (error && typeof error === 'object' && 'headers' in error) {
    const headers = (error as { headers: { get: (name: string) => string | null } }).headers;
    const retryAfter = headers.get('retry-after');
    if (retryAfter) return parseInt(retryAfter, 10) * 1000;
  }
  return undefined;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function createTimeoutSignal(timeoutMs: number): AbortSignal {
  const controller = new AbortController();
  setTimeout(() => controller.abort(), timeoutMs);
  return controller.signal;
}
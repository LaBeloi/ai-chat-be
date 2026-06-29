export async function withRetry<T>(
  fn: () => Promise<T>,
  options = { maxAttempts: 3, baseDelayMs: 1000 },
): Promise<T> {
  let lastError: Error;

  for (let attempt = 1; attempt <= options.maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;

      const status = (error as { status?: number })?.status;
      const isRetryable = status === 429;

      if (!isRetryable || attempt === options.maxAttempts) throw error;

      const delay = options.baseDelayMs * Math.pow(2, attempt - 1);

      console.warn(
        `Attempt ${attempt} failed (${status}), retrying in ${delay}ms...`,
      );

      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError!;
}

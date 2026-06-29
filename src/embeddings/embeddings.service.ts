import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { CacheService } from '../cache/cache.service';
import { withRetry } from '../common/retry.util';
import { documentEmbeddings, documentEmbeddingsLocal } from '../db/schema';
import {
  EMBEDDING_PROVIDER,
  EmbeddingProvider,
} from './embedding-provider.enum';

const CACHE_PREF = 'emb';

@Injectable()
export class EmbeddingsService {
  private readonly client: OpenAI;
  private readonly model: string;

  private readonly logger = new Logger(EmbeddingsService.name);

  readonly table: typeof documentEmbeddings | typeof documentEmbeddingsLocal;
  readonly dimensions: number;

  constructor(
    private readonly config: ConfigService,
    private readonly cache: CacheService,
    @Inject(EMBEDDING_PROVIDER) private readonly provider: EmbeddingProvider,
  ) {
    const useLocal = this.config.get('USE_LOCAL_LLM') === 'true';

    if (useLocal) {
      this.client = new OpenAI({
        baseURL: 'http://host.docker.internal:11434/v1',
        apiKey: 'ollama',
      });
      this.model = 'nomic-embed-text';
      this.table = documentEmbeddingsLocal;
      this.dimensions = 768;
    } else {
      this.client = new OpenAI({
        apiKey: this.config.get<string>('OPENAI_API_KEY'),
      });
      this.model = 'text-embedding-3-small';
      this.table = documentEmbeddings;
      this.dimensions = 1536;
    }

    this.logger.log(
      `Provider: ${provider}, model: ${this.model}, dims: ${this.dimensions}`,
    );
  }

  async embedBatch(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) return [];

    const results: (number[] | null)[] = Array.from(
      { length: texts.length },
      () => null,
    );
    const uncachedTexts: string[] = [];
    const uncachedIndices: number[] = [];

    for (let i = 0; i < texts.length; i++) {
      const key = `${CACHE_PREF}:${this.provider}:${texts[i].slice(0, 200)}`;
      const cached = await this.cache.get<number[]>(key);

      if (cached) {
        results[i] = cached;
        this.logger.debug(`Cache hit for text: "${texts[i].slice(0, 40)}..."`);
      } else {
        uncachedTexts.push(texts[i]);
        uncachedIndices.push(i);
      }
    }

    if (uncachedTexts.length > 0) {
      this.logger.log(
        `Fetching ${uncachedTexts.length} embeddings from ${this.provider}`,
      );

      const embeddings = await withRetry<number[][]>(() =>
        this.client.embeddings
          .create({ model: this.model, input: uncachedTexts })
          .then((r) => r.data.map((d) => d.embedding)),
      );

      for (let i = 0; i < uncachedTexts.length; i++) {
        const key = `${CACHE_PREF}:${this.provider}:${uncachedTexts[i].slice(0, 200)}`;
        await this.cache.set(key, embeddings[i]);
        results[uncachedIndices[i]] = embeddings[i];
      }
    }

    return results as number[][];
  }

  async embedOne(text: string): Promise<number[]> {
    const [embedding] = await this.embedBatch([text]);
    return embedding;
  }
}

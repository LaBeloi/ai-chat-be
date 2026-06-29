import { Inject, Injectable, Logger } from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DRIZZLE } from '../db/database.module';
import * as schema from '../db/schema';
// import { documents } from '../db/schema';
import { chunkMarkdown } from './chunker';
import { EmbeddingsService } from '../embeddings/embeddings.service';

export interface IndexDocumentMetadata {
  source: string;
  [key: string]: unknown;
}

@Injectable()
export class DocumentsService {
  private readonly logger = new Logger(DocumentsService.name);

  constructor(
    @Inject(DRIZZLE) private readonly db: NodePgDatabase<typeof schema>,
    private readonly embeddings: EmbeddingsService,
  ) {}

  async indexDocument(
    text: string,
    metadata: IndexDocumentMetadata,
  ): Promise<{ chunksIndexed: number }> {
    const chunks = chunkMarkdown(text);

    if (chunks.length === 0) {
      this.logger.warn(`No chunks produced for source: ${metadata.source}`);
      return { chunksIndexed: 0 };
    }

    const vectors = await this.embeddings.embedBatch(chunks);

    const rows = chunks.map((chunk, i) => ({
      content: chunk,
      metadata,
      embedding: vectors[i],
    }));

    await this.db.insert(this.embeddings.table).values(rows);

    this.logger.log(
      `Indexed ${chunks.length} chunks from source: ${metadata.source}`,
    );

    return { chunksIndexed: chunks.length };
  }
}

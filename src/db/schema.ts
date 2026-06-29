import {
  pgTable,
  serial,
  text,
  jsonb,
  vector,
  index,
} from 'drizzle-orm/pg-core';

// OpenAI — 1536
export const documentEmbeddings = pgTable(
  'document_embeddings',
  {
    id: serial('id').primaryKey(),
    content: text('content').notNull(),
    metadata: jsonb('metadata'),
    embedding: vector('embedding', { dimensions: 1536 }),
  },
  (table) => [
    index('document_embeddings_idx').using(
      'hnsw',
      table.embedding.op('vector_cosine_ops'),
    ),
  ],
);

// Ollama nomic-embed-text — 768
export const documentEmbeddingsLocal = pgTable(
  'document_embeddings_local',
  {
    id: serial('id').primaryKey(),
    content: text('content').notNull(),
    metadata: jsonb('metadata'),
    embedding: vector('embedding', { dimensions: 768 }),
  },
  (table) => [
    index('document_embeddings_local_idx').using(
      'hnsw',
      table.embedding.op('vector_cosine_ops'),
    ),
  ],
);

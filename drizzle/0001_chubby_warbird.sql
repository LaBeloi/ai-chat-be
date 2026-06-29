CREATE TABLE "document_embeddings_local" (
	"id" serial PRIMARY KEY NOT NULL,
	"content" text NOT NULL,
	"metadata" jsonb,
	"embedding" vector(768)
);
--> statement-breakpoint
ALTER TABLE "documents" RENAME TO "document_embeddings";--> statement-breakpoint
DROP INDEX "documents_embedding_idx";--> statement-breakpoint
CREATE INDEX "document_embeddings_local_idx" ON "document_embeddings_local" USING hnsw ("embedding" vector_cosine_ops);--> statement-breakpoint
CREATE INDEX "document_embeddings_idx" ON "document_embeddings" USING hnsw ("embedding" vector_cosine_ops);
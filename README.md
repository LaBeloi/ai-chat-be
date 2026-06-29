# AI RAG Chat — Backend

Production-style RAG (Retrieval-Augmented Generation) API built with NestJS, pgvector, and Claude. Indexes documents into a vector database and answers questions based on their content with streaming responses.

## Features

- **Document indexing** — upload `.md` / `.txt` files, automatically chunked and embedded
- **Semantic search** — vector similarity search via pgvector with HNSW index
- **RAG pipeline** — retrieval + generation with source attribution
- **Streaming** — SSE-based token-by-token streaming responses
- **Conversation history** — multi-turn chat with context
- **Embedding cache** — Redis cache for OpenAI embeddings (up to 40x faster on repeated queries)
- **Retry logic** — exponential backoff for OpenAI/Anthropic API failures (429, 500, 503)
- **Input validation** — class-validator DTOs with whitelist enforcement

## Architecture

```
Client (Next.js)
    │
    ▼
NestJS API
    ├── DocumentsModule   ← chunking + embedding + indexing
    ├── RagModule         ← retrieval + generation + streaming
    └── CacheModule       ← Redis embedding cache
    │
    ├── PostgreSQL + pgvector   ← vector storage & similarity search
    ├── Redis                   ← embedding cache (TTL 24h)
    ├── OpenAI API              ← text-embedding-3-small
    └── Anthropic API           ← claude-sonnet-4-6 (generation)
```

### RAG Pipeline

```
User question
    │
    ▼
embedOne(question) ──→ Redis cache? ──→ OpenAI embeddings API
    │
    ▼
cosineDistance search in pgvector (HNSW index)
    │
    ▼
top-k chunks → augmented prompt → Claude API (streaming)
    │
    ▼
SSE stream → client (sources first, then tokens)
```

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | NestJS 11, TypeScript |
| ORM | Drizzle ORM |
| Database | PostgreSQL 16 + pgvector |
| Cache | Redis 7 |
| Embeddings | OpenAI text-embedding-3-small (1536 dims) |
| Generation | Anthropic Claude Sonnet 4.6 |
| Validation | class-validator + class-transformer |
| Infrastructure | Docker Compose |

## Quick Start

### Prerequisites

- Docker and Docker Compose
- OpenAI API key
- Anthropic API key

### Setup

```bash
git clone <repo-url>
cd ai-chat-be

cp .env.example .env
# Fill in your API keys in .env
```

### Environment variables

```env
DATABASE_URL=postgresql://postgres:postgres@postgres:5432/ragdb
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
REDIS_HOST=redis
REDIS_PORT=6379
CORS_ORIGIN=http://localhost:3001
```

### Run

```bash
docker compose up --build
```

This will:
1. Start PostgreSQL with pgvector extension
2. Run database migrations (Drizzle)
3. Start Redis
4. Start the NestJS API on port 3000

## API Endpoints

### Documents

#### `POST /documents/upload`
Upload a document for indexing. Accepts `multipart/form-data`.

```bash
curl -X POST http://localhost:3000/documents/upload \
  -F "file=@README.md"
```

Response:
```json
{ "chunksIndexed": 9 }
```

### RAG

#### `POST /rag/search`
Semantic search — returns relevant chunks without generation.

```bash
curl -X POST http://localhost:3000/rag/search \
  -H "Content-Type: application/json" \
  -d '{"query": "how to install"}'
```

#### `POST /rag/ask`
Full RAG pipeline — returns complete answer after generation.

```bash
curl -X POST http://localhost:3000/rag/ask \
  -H "Content-Type: application/json" \
  -d '{"question": "What are the requirements?", "history": []}'
```

#### `POST /rag/ask-stream`
Streaming RAG via SSE — tokens arrive in real time.

```bash
curl -X POST http://localhost:3000/rag/ask-stream \
  -H "Content-Type: application/json" \
  -d '{"question": "What are the requirements?", "history": []}' \
  --no-buffer
```

SSE event format:
```
data: {"type":"sources","sources":[...]}   ← arrives first
data: {"type":"delta","text":"fragment"}   ← each token
data: {"type":"done"}                      ← stream end
```

## Project Structure

```
src/
├── app.module.ts
├── main.ts
├── cache/
│   ├── cache.module.ts
│   └── cache.service.ts          ← Redis client with get/set/TTL
├── common/
│   └── retry.util.ts             ← exponential backoff for API calls
├── database/
│   ├── database.module.ts        ← Drizzle + pg pool DI provider
│   └── schema.ts                 ← documents table with vector(1536)
├── document/
│   ├── documents.module.ts
│   ├── documents.controller.ts   ← POST /documents/upload
│   ├── documents.service.ts      ← indexDocument, reindexDocument
│   ├── embeddings.service.ts     ← OpenAI embeddings + Redis cache
│   └── chunker.ts                ← markdown-aware chunking
└── rag/
    ├── rag.module.ts
    ├── rag.controller.ts          ← search / ask / ask-stream
    ├── rag.service.ts             ← retrieval + generation + streaming
    └── dtos.ts                    ← validated request DTOs
```

## Key Technical Decisions

**Markdown-aware chunking** — splits by headings (`#`, `##`, `###`) preserving heading in each chunk for better semantic context. Falls back to paragraph splitting for oversized sections.

**HNSW index over IVFFlat** — faster approximate nearest neighbor search, no training data required before use.

**Batch embeddings** — all chunks from a document are embedded in a single OpenAI API call instead of one call per chunk, avoiding rate limits.

**Sources before tokens** — SSE stream sends `sources` event before the first `delta`, so the client can display citations while generation is still in progress.
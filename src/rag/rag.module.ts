import { Module } from '@nestjs/common';
import { RagController } from './rag.controller';
import { RagService } from './rag.service';
import { DocumentsModule } from '../document/document.module';
import { EmbeddingsModule } from 'src/embeddings/embeddings.module';

@Module({
  imports: [DocumentsModule, EmbeddingsModule],
  controllers: [RagController],
  providers: [RagService],
})
export class RagModule {}

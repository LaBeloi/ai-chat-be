import { Module } from '@nestjs/common';
import { DocumentsController } from './document.controller';
import { DocumentsService } from './document.service';
import { EmbeddingsModule } from 'src/embeddings/embeddings.module';

@Module({
  imports: [EmbeddingsModule],
  controllers: [DocumentsController],
  providers: [DocumentsService],
  exports: [DocumentsService],
})
export class DocumentsModule {}

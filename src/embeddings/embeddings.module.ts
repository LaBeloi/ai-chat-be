import { Module, Global } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmbeddingsService } from './embeddings.service';
import {
  EMBEDDING_PROVIDER,
  EmbeddingProvider,
} from './embedding-provider.enum';

@Global()
@Module({
  providers: [
    {
      provide: EMBEDDING_PROVIDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService): EmbeddingProvider => {
        const useLocal = config.get('USE_LOCAL_LLM') === 'true';
        const provider = useLocal
          ? EmbeddingProvider.LOCAL
          : EmbeddingProvider.OPENAI;
        console.log(`[EmbeddingsModule] Using provider: ${provider}`);
        return provider;
      },
    },
    EmbeddingsService,
  ],
  exports: [EmbeddingsService, EMBEDDING_PROVIDER],
})
export class EmbeddingsModule {}

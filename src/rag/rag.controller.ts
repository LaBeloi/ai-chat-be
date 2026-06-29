import { Body, Controller, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { RagService } from './rag.service';
import { AskDto, QueryDto } from '../dtos';

@Controller('rag')
export class RagController {
  constructor(private readonly ragService: RagService) {}

  @Post('search')
  async search(@Body() body: QueryDto) {
    return this.ragService.search(body.query);
  }

  @Post('ask')
  async ask(@Body() body: AskDto) {
    return this.ragService.ask(body.question);
  }

  @Post('ask-stream')
  async askStream(
    @Body() body: AskDto,
    @Res({ passthrough: false }) res: Response,
  ) {
    return this.ragService.askStream(body.question, body.history ?? [], res);
  }
}

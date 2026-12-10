import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query, Param, Inject } from '@nestjs/common';
import { ResearchService } from './research.service';

@Controller('research/runs')
export class ResearchController {
  constructor(@Inject(ResearchService) private readonly research: ResearchService) {}

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  start(@Body() body: unknown) {
    return this.research.start(body);
  }

  @Get()
  list(@Query('symbol') symbol?: string, @Query('limit') limit?: string) {
    return this.research.list(symbol, limit === undefined ? 10 : Number(limit));
  }

  @Get(':runId')
  get(@Param('runId') runId: string) {
    return this.research.get(runId);
  }
}

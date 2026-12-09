import { Module } from '@nestjs/common';
import { FeedModule } from '../feed/feed.module';
import { MarketModule } from '../market/market.module';
import { ResearchController } from './research.controller';
import { GeminiResearchAnalyzer } from './gemini-research-analyzer';
import { ResearchService, RESEARCH_ANALYZER } from './research.service';

@Module({
  imports: [FeedModule, MarketModule],
  controllers: [ResearchController],
  providers: [ResearchService, { provide: RESEARCH_ANALYZER, useClass: GeminiResearchAnalyzer }],
})
export class ResearchModule {}

import { Module } from '@nestjs/common';
import { FeedModule } from '../feed/feed.module';
import { MarketModule } from '../market/market.module';
import { ResearchController } from './research.controller';
import { ResearchService, RESEARCH_ANALYZER } from './research.service';

@Module({
  imports: [FeedModule, MarketModule],
  controllers: [ResearchController],
  providers: [ResearchService, { provide: RESEARCH_ANALYZER, useValue: null }],
})
export class ResearchModule {}

import { Module } from '@nestjs/common';
import { MarketModule } from './market/market.module';
import { FeedModule } from './feed/feed.module';
import { PortfolioModule } from './portfolio/portfolio.module';
import { ResearchModule } from './research/research.module';
import { StatusController } from './status.controller';

@Module({
  imports: [MarketModule, FeedModule, PortfolioModule, ResearchModule],
  controllers: [StatusController],
})
export class AppModule {}

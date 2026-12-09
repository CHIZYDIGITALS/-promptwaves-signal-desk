import { Module } from '@nestjs/common';
import { MarketModule } from './market/market.module';
import { StatusController } from './status.controller';

@Module({
  imports: [MarketModule],
  controllers: [StatusController],
})
export class AppModule {}

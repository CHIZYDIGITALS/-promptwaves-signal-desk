import { Controller, Get, Param, Query, Inject } from '@nestjs/common';
import { MarketService } from './market.service';

@Controller('market')
export class MarketController {
  constructor(@Inject(MarketService) private readonly market: MarketService) {}

  @Get(':symbol/quote')
  quote(
    @Param('symbol') symbol: string,
    @Query('range') range = '1d',
    @Query('interval') interval = '5m',
  ) {
    return this.market.getQuote(symbol, range, interval);
  }

  @Get(':symbol/history')
  history(
    @Param('symbol') symbol: string,
    @Query('range') range = '1mo',
    @Query('interval') interval = '1d',
  ) {
    return this.market.getHistory(symbol, range, interval);
  }
}

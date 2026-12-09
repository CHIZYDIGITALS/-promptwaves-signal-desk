import { Body, Controller, Get, Post, Inject } from '@nestjs/common';
import { PortfolioService } from './portfolio.service';

@Controller('portfolio')
export class PortfolioController {
  constructor(@Inject(PortfolioService) private readonly portfolio: PortfolioService) {}

  @Get()
  getPortfolio() {
    return this.portfolio.getPortfolio();
  }

  @Post('trades')
  trade(@Body() body: unknown) {
    return this.portfolio.trade(body);
  }

  @Post('stress-tests')
  stressTest(@Body() body: unknown) {
    return this.portfolio.stressTest(body);
  }
}

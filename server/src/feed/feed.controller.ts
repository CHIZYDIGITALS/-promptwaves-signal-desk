import { Body, Controller, Get, Post, Query, Inject } from '@nestjs/common';
import { FeedService } from './feed.service';

@Controller('feed')
export class FeedController {
  constructor(@Inject(FeedService) private readonly feed: FeedService) {}

  @Get()
  list(@Query('symbol') symbol?: string, @Query('limit') limit?: string) {
    return { items: this.feed.list(symbol, limit === undefined ? 50 : Number(limit)) };
  }

  @Post('items')
  create(@Body() body: unknown) {
    return this.feed.create(body);
  }
}

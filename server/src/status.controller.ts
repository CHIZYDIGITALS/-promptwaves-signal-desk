import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class StatusController {
  @Get()
  health() {
    return { status: 'ok', service: 'signal-desk-api' };
  }
}

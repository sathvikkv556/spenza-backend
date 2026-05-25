import { Controller, Post, Body, Param, Headers, Request } from '@nestjs/common';
import { IngressService } from './ingress.service';

@Controller('ingress')
export class IngressController {
  constructor(private readonly ingressService: IngressService) {}

  @Post(':topic')
  async handleIncomingWebhook(
    @Param('topic') topic: string,
    @Body() payload: any,
    @Headers() headers: any,
  ) {
    return this.ingressService.processEvent(topic, payload, headers);
  }
}

import { Controller, Post, Body } from '@nestjs/common';
import { AiService } from './ai.service';

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('seo')
  generateSeo(@Body() body: { title: string; description: string }) {
    return this.aiService.generateSeoMetadata(body.title, body.description);
  }

  @Post('copywriter')
  generateCopy(@Body() body: { title: string; bulletPoints: string[]; tone: 'luxury' | 'urgent' | 'minimalist' }) {
    return this.aiService.generateMarketingCopy(body.title, body.bulletPoints, body.tone);
  }

  @Post('copilot')
  copilotChat(@Body() body: { storeName: string; query: string; catalogContext?: string }) {
    return this.aiService.chatWithCopilot(body.storeName, body.query, body.catalogContext);
  }
}

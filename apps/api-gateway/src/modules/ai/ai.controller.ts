import { BadRequestException, Body, Controller, Post } from '@nestjs/common';
import {
  CopilotChatDtoSchema,
  GenerateCopyDtoSchema,
  GenerateSeoDtoSchema,
  ReindexVectorsDtoSchema,
} from './ai.dto';
import { AiService } from './ai.service';

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('seo')
  generateSeo(@Body() body: unknown) {
    const parsed = GenerateSeoDtoSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.aiService.generateSeo(parsed.data);
  }

  @Post('copywriter')
  generateCopy(@Body() body: unknown) {
    const parsed = GenerateCopyDtoSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.aiService.generateCopy(parsed.data);
  }

  @Post('copilot')
  copilotChat(@Body() body: unknown) {
    const parsed = CopilotChatDtoSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.aiService.chatWithCopilot(parsed.data);
  }

  @Post('reindex-vectors')
  reindexVectors(@Body() body: unknown) {
    const parsed = ReindexVectorsDtoSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.aiService.reindexStoreVectors(parsed.data);
  }
}
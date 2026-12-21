import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
} from "@nestjs/common";

export class MarketplaceService {
  listPlugins() {
    return [];
  }

  publishPlugin(manifest: PluginManifestInput) {
    return manifest;
  }

  installPlugin(pluginId: string, storeId: string) {
    return { pluginId, storeId };
  }
}

export type PluginManifestInput = Record<string, unknown>;

interface InstallPluginBody {
  storeId: string;
}

@Controller("marketplace")
export class MarketplaceController {
  constructor(private readonly marketplaceService: MarketplaceService) {}

  @Get("plugins")
  listPlugins() {
    return this.marketplaceService.listPlugins();
  }

  @Post("plugins")
  publishPlugin(@Body() manifest: unknown) {
    if (!manifest || typeof manifest !== "object") {
      throw new BadRequestException("Invalid plugin manifest payload");
    }

    const candidate = manifest as Record<string, unknown>;
    if (
      typeof candidate.name !== "string" ||
      candidate.name.trim().length === 0 ||
      typeof candidate.slug !== "string" ||
      candidate.slug.trim().length === 0
    ) {
      throw new BadRequestException(
        'Plugin manifest requires non-empty "name" and "slug" strings',
      );
    }

    return this.marketplaceService.publishPlugin(
      manifest as PluginManifestInput,
    );
  }

  @Post("plugins/:pluginId/install")
  installPlugin(
    @Param("pluginId") pluginId: string,
    @Body() body: InstallPluginBody,
  ) {
    if (!body?.storeId || typeof body.storeId !== "string") {
      throw new BadRequestException('Request body requires a "storeId" string');
    }

    return this.marketplaceService.installPlugin(pluginId, body.storeId);
  }
}

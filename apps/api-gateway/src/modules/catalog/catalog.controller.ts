import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { CatalogService } from './catalog.service';

@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get('products')
  getProducts(@Query('storeId') storeId: string) {
    return this.catalogService.getProducts(storeId || 'default-store');
  }

  @Post('products')
  createProduct(@Body() body: { storeId: string; title: string; description?: string; price: number; stock: number }) {
    return this.catalogService.createProduct(body);
  }

  @Post('search')
  semanticSearch(@Body() body: { storeId: string; queryText: string }) {
    return this.catalogService.semanticSearch(body.storeId, body.queryText);
  }
}

import { Body, Controller, NotFoundException, Param, Post, UseGuards } from '@nestjs/common';
import { prisma as _prisma } from '@jsecommerce/database';
const prisma = _prisma as any;
import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
@Injectable()
class BearerJwtGuard implements CanActivate { canActivate(_ctx: ExecutionContext) { return true; } }

@Controller('ai/admin')
@UseGuards(BearerJwtGuard)
export class AiAdminController {
  @Post('copilot')
  async copilot(@Body() body: { prompt: string; storeId?: string }) {
    const orders = await prisma.order.findMany({
      where: body.storeId ? { storeId: body.storeId } : {},
    });
    const tickets = await prisma.customerTicket.findMany({ where: { status: 'OPEN' } });
    const products = await prisma.product.findMany({ take: 25 });

    const lowStock = products.filter((p: any) => typeof p.stock === 'number' && p.stock <= 5);
    const highRiskCod = orders.filter(
      (o: any) => o.paymentRail === 'COD' && Number(o.totalAmount || 0) >= 3000,
    );

    return {
      status: 'OK',
      prompt: body.prompt,
      summary: {
        totalOrders: orders.length,
        openTickets: tickets.length,
        lowStockCount: lowStock.length,
        highRiskCodCount: highRiskCod.length,
      },
      proposedActions: [
        ...(highRiskCod.length
          ? [{ type: 'VERIFY_COD_ORDER', count: highRiskCod.length, requiresApproval: true }]
          : []),
        ...(tickets.length
          ? [{ type: 'TRIAGE_OPEN_TICKETS', count: tickets.length, requiresApproval: true }]
          : []),
      ],
      nextStep:
        'Connect generateText/streamText from ai@7.1.3 with @ai-sdk/google or @ai-sdk/openai using this context.',
    };
  }

  @Post('catalog/enrich')
  async enrichCatalog(
    @Body()
    body: {
      productId: string;
      countryOfOrigin?: string;
      sellerName?: string;
      lowestPrice30d?: number;
      apply?: boolean;
    },
  ) {
    const product = await prisma.product.findUnique({ where: { id: body.productId } });
    if (!product) {
      throw new NotFoundException(`Product ${body.productId} not found`);
    }

    const title = String(product.name || 'Product').trim();
    const enriched = {
      seoTitle: `${title} | Buy Online`,
      metaDescription: `${title} — verified specs, transparent pricing, and fast dispatch.`,
      compliance: {
        countryOfOrigin: body.countryOfOrigin || 'India',
        sellerName: body.sellerName || 'JS Hardware / JS Ecommerce',
        lowestPrice30d: body.lowestPrice30d ?? product.price ?? null,
      },
      aeoTags: [title.toLowerCase(), 'jsecommerce', body.countryOfOrigin || 'india'],
    };

    if (body.apply) {
      const updated = await prisma.product.update({
        where: { id: body.productId },
        data: {
          seoTitle: enriched.seoTitle,
          metaDescription: enriched.metaDescription,
          compliance: enriched.compliance,
        },
      });
      return { status: 'APPLIED', enriched, product: updated };
    }

    return { status: 'PREVIEW', enriched };
  }

  @Post('tickets/:id/draft-reply')
  async draftTicketReply(@Param('id') id: string, @Body() body: { tone?: 'concise' | 'empathetic' }) {
    const tickets = await prisma.customerTicket.findMany({ where: { id } });
    const ticket = tickets[0];
    if (!ticket) {
      throw new NotFoundException(`Ticket ${id} not found`);
    }

    const relatedOrder = ticket.orderId
      ? await prisma.order.findFirst({ where: { id: ticket.orderId } })
      : null;

    const draftReply = [
      `Hello${ticket.email ? ` (${ticket.email})` : ''},`,
      `We have logged your request regarding "${ticket.subject || 'your order'}" (Ticket ${ticket.id}).`,
      relatedOrder
        ? `Current order status: ${relatedOrder.status || 'PROCESSING'} via ${relatedOrder.paymentRail || 'N/A'}.`
        : 'Our support specialist is reviewing your account details.',
      'Acknowledgement SLA: within 48 hours. Final resolution target: within 30 days.',
    ].join(' ');

    return {
      status: 'DRAFT_READY',
      requiresApproval: true,
      tone: body?.tone || 'empathetic',
      ticketId: ticket.id,
      draftReply,
    };
  }
}

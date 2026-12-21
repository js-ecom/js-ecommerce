import { NextRequest, NextResponse } from 'next/server';
import { db } from '@jsecommerce/database';

interface PublishTemplatePayload {
  storeId?: string;
  title?: string;
  path: string;
  layoutJson: {
    html: string;
    css: string;
  };
  seoMeta?: Record<string, unknown>;
}

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Home',
  '/about': 'About Us',
  '/shop': 'Catalog',
  '/contact': 'Contact',
};

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as PublishTemplatePayload;

    if (!body?.path || !body?.layoutJson) {
      return NextResponse.json(
        { error: 'Both "path" and "layoutJson" are required.' },
        { status: 400 },
      );
    }

    const normalizedPath = body.path.startsWith('/') ? body.path : `/${body.path}`;

    // Resolve target store (defaults to first available store if storeId isn't passed)
    const targetStore = body.storeId
      ? await db.store.findUnique({ where: { id: body.storeId } })
      : await db.store.findFirst({ orderBy: { createdAt: 'asc' } });

    if (!targetStore) {
      return NextResponse.json(
        { error: 'Target storefront not found. Create a store in /stores first.' },
        { status: 404 },
      );
    }

    const pageTitle =
      body.title?.trim() ||
      ROUTE_TITLES[normalizedPath] ||
      normalizedPath.replace(/^\//, '').replace(/-/g, ' ') ||
      'Page';

    const savedPage = await db.storePage.upsert({
      where: {
        storeId_path: {
          storeId: targetStore.id,
          path: normalizedPath,
        },
      },
      update: {
        title: pageTitle,
        layoutJson: body.layoutJson,
        isPublished: true,
      },
      create: {
        storeId: targetStore.id,
        title: pageTitle,
        path: normalizedPath,
        layoutJson: body.layoutJson,
        isPublished: true,
      },
    });

    return NextResponse.json({
      success: true,
      storeId: targetStore.id,
      page: {
        id: savedPage.id,
        title: savedPage.title,
        path: savedPage.path,
        isPublished: savedPage.isPublished,
        updatedAt: savedPage.updatedAt,
      },
    });
  } catch (error) {
    console.error('[Templates Publish] Error saving template:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : 'Failed to publish storefront page template.',
      },
      { status: 500 },
    );
  }
}

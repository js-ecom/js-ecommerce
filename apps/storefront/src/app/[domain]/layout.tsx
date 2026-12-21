import { prisma } from '@jsecommerce/database';
import Script from 'next/script';
import type { ReactNode } from 'react';

export default async function TenantLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ domain: string }>;
}) {
  const { domain } = await params;

  // Fetch store configuration and installed webpage extensions from database
  const store = await prisma.store.findFirst({
    where: {
      OR: [
        { customDomain: domain },
        { localDbUrl: domain },
        { slug: domain.split('.')[0] },
      ],
    },
    include: {
      extensions: {
        where: { isActive: true },
        include: { extension: true },
      },
    },
  });

  return (
    <html lang="en">
      <head>
        <title>{store?.name || 'JS-Ecommerce Storefront'}</title>
        {/* Inject Google Analytics 4 */}
        {store?.googleAnalyticsId && (
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${store.googleAnalyticsId}`}
            strategy="afterInteractive"
          />
        )}
      </head>
      <body>
        {children}

        {/* Load Installed Webpage Extension Scripts */}
        {store?.extensions.map(
          (inst: Record<string, any>) =>
            inst.extension.webpageScriptUrl && (
              <Script
                key={inst.id}
                src={inst.extension.webpageScriptUrl}
                data-store-id={store.id}
                strategy="lazyOnload"
              />
            )
        )}
      </body>
    </html>
  );
}

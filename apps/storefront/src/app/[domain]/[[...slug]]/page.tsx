import { prisma } from '@jsecommerce/database';
import { notFound } from 'next/navigation';
import Script from 'next/script';

export default async function DynamicStorePage({
  params,
}: {
  params: Promise<{ domain: string; slug?: string[] }>;
}) {
  const { domain, slug } = await params;
  const routePath = '/' + (slug?.join('/') || '');

  // Lookup store by customDomain, localDbUrl, or slug
  const store = await prisma.store.findFirst({
    where: {
      OR: [
        { customDomain: domain },
        { localDbUrl: domain },
        { slug: domain.split('.')[0] },
      ],
    },
    include: {
      pages: { where: { path: routePath, isPublished: true } },
      extensions: { where: { isActive: true }, include: { extension: true } },
    },
  });

  if (!store || !store.pages[0]) return notFound();
  const page = store.pages[0];
  const layout = page.layoutJson as { html: string; css: string };

  return (
    <main>
      {/* Inject Store-Specific Google Analytics 4 */}
      {store.googleAnalyticsId && (
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${store.googleAnalyticsId}`}
          strategy="afterInteractive"
        />
      )}

      {/* Render Visual Editor HTML/CSS */}
      <style dangerouslySetInnerHTML={{ __html: layout.css }} />
      <div dangerouslySetInnerHTML={{ __html: layout.html }} />

      {/* Inject Installed Webpage Extensions */}
      {store.extensions.map(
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
    </main>
  );
}

import { Injectable } from "@nestjs/common";
import { prisma } from '@jsecommerce/database';
const db = prisma as Record<string, any>;
import * as crypto from "crypto";

@Injectable()
export class ExtensionsService {
  async registerAndInstall(
    storeId: string,
    dto: {
      name: string;
      slug: string;
      description?: string;
      webpageScriptUrl?: string;
      appDeepLinkUrl?: string;
      webhookTargetUrl?: string;
      scopes?: string[];
    },
  ) {
    const extension = await db.extensionApp.upsert({
      where: { slug: dto.slug },
      update: {
        name: dto.name,
        description: dto.description ?? "",
        webpageScriptUrl: dto.webpageScriptUrl,
        appDeepLinkUrl: dto.appDeepLinkUrl,
        webhookTargetUrl: dto.webhookTargetUrl,
        scopes: dto.scopes ?? ["read:orders"],
      },
      create: {
        name: dto.name,
        slug: dto.slug,
        description: dto.description ?? "",
        webpageScriptUrl: dto.webpageScriptUrl,
        appDeepLinkUrl: dto.appDeepLinkUrl,
        webhookTargetUrl: dto.webhookTargetUrl,
        scopes: dto.scopes ?? ["read:orders"],
      },
    });

    return db.installedExtension.upsert({
      where: { storeId_extensionId: { storeId, extensionId: extension.id } },
      update: { isActive: true },
      create: { storeId, extensionId: extension.id, isActive: true },
      include: { extension: true },
    });
  }

  async dispatchStoreEvent(storeId: string, event: string, payload: unknown) {
    const installed = await db.installedExtension.findMany({
      where: { storeId, isActive: true },
      include: { extension: true },
    });

    const bodyString = JSON.stringify({
      event,
      storeId,
      timestamp: Date.now(),
      data: payload,
    });

    const signature = crypto
      .createHmac(
        "sha256",
        process.env.WEBHOOK_SIGNING_SECRET || "omni-webhook-secret",
      )
      .update(bodyString)
      .digest("hex");

    const targets = installed.filter(
      (item: { extension: { webhookTargetUrl?: string | null } }) =>
        Boolean(item.extension.webhookTargetUrl),
    );

    const results = await Promise.allSettled(
      targets.map(
        async (item: {
          extension: { slug: string; webhookTargetUrl?: string | null };
        }) => {
          const response = await fetch(item.extension.webhookTargetUrl!, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-JSEcommerce-Event": event,
              "X-JSEcommerce-Signature": signature,
            },
            body: bodyString,
          });
          return {
            extension: item.extension.slug,
            status: response.status,
            ok: response.ok,
          };
        },
      ),
    );

    return results.map(
      (
        entry: PromiseSettledResult<{
          extension: string;
          status: number;
          ok: boolean;
        }>,
        idx: number,
      ) =>
        entry.status === "fulfilled"
          ? entry.value
          : {
              extension: targets[idx]?.extension.slug || "unknown",
              ok: false,
              error:
                entry.reason instanceof Error
                  ? entry.reason.message
                  : String(entry.reason),
            },
    );
  }
}

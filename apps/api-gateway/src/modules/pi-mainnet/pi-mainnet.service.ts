import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { ExtensionsService } from '../extensions/extensions.service';

const PI_API_V2 = 'https://api.minepi.com/v2';

export const PiPaymentStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
  FAILED: 'FAILED',
} as const;

export type PiPaymentStatus =
  (typeof PiPaymentStatus)[keyof typeof PiPaymentStatus];

export interface PiPlatformPayment {
  identifier: string;
  user_uid?: string;
  amount: number;
  memo?: string;
  metadata?: {
    storeId?: string;
    orderId?: string;
    [key: string]: unknown;
  };
  status?: {
    developer_approved?: boolean;
    transaction_verified?: boolean;
    developer_completed?: boolean;
    cancelled?: boolean;
    user_cancelled?: boolean;
  };
  transaction?: {
    txid?: string;
    verified?: boolean;
    _link?: string;
  } | null;
}

export interface PiPaymentRecord {
  piPaymentId: string;
  storeId?: string;
  orderId?: string;
  amountPi?: number;
  memo?: string | null;
  txid?: string | null;
  status: PiPaymentStatus;
  fulfilledAt?: string;
  updatedAt: string;
}

export interface PiPlatformWebhookPayload {
  event:
    | 'payment.approved'
    | 'payment.completed'
    | 'payment.cancelled'
    | 'payment.failed'
    | string;
  payment: {
    identifier: string;
    amount?: number;
    memo?: string;
    metadata?: {
      storeId?: string;
      orderId?: string;
      [key: string]: unknown;
    };
    transaction?: {
      txid?: string;
      verified?: boolean;
    };
  };
}

@Injectable()
export class PiMainnetService {
  private readonly logger = new Logger(PiMainnetService.name);
  private readonly paymentState = new Map<string, PiPaymentRecord>();
  private readonly processedWebhookKeys = new Set<string>();

  constructor(private readonly extensionsService: ExtensionsService) {}

  private getApiKey(): string {
    const key = process.env.PI_API_KEY;
    if (!key || key.trim().length === 0) {
      throw new InternalServerErrorException(
        'PI_API_KEY is not configured for Pi Mainnet.',
      );
    }
    return key.trim();
  }

  private async piRequest<T>(path: string, init?: RequestInit): Promise<T> {
    const apiKey = this.getApiKey();
    const res = await fetch(`${PI_API_V2}${path}`, {
      ...init,
      signal: init?.signal ?? AbortSignal.timeout(12_000),
      headers: {
        Authorization: `Key ${apiKey}`,
        'Content-Type': 'application/json',
        ...init?.headers,
      },
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new BadRequestException(
        `Pi Platform API error (${res.status}): ${text || res.statusText}`,
      );
    }

    return (await res.json()) as T;
  }

  async getPayment(paymentId: string): Promise<PiPlatformPayment> {
    if (!paymentId || typeof paymentId !== 'string') {
      throw new BadRequestException('paymentId is required.');
    }
    return this.piRequest<PiPlatformPayment>(
      `/payments/${encodeURIComponent(paymentId)}`,
      { method: 'GET' },
    );
  }

  private upsertLocalRecord(
    piPaymentId: string,
    patch: Partial<Omit<PiPaymentRecord, 'piPaymentId' | 'updatedAt'>>,
  ): PiPaymentRecord {
    const prev = this.paymentState.get(piPaymentId);
    const next: PiPaymentRecord = {
      piPaymentId,
      storeId: patch.storeId ?? prev?.storeId,
      orderId: patch.orderId ?? prev?.orderId,
      amountPi: patch.amountPi ?? prev?.amountPi,
      memo: patch.memo !== undefined ? patch.memo : (prev?.memo ?? null),
      txid: patch.txid !== undefined ? patch.txid : (prev?.txid ?? null),
      status: patch.status ?? prev?.status ?? PiPaymentStatus.PENDING,
      fulfilledAt: patch.fulfilledAt ?? prev?.fulfilledAt,
      updatedAt: new Date().toISOString(),
    };
    this.paymentState.set(piPaymentId, next);
    return next;
  }

  private async forwardEventSafely(payload: {
    storeId: string;
    event: string;
    paymentId: string;
    orderId?: string;
    txid: string | null;
    amountPi: string | number | null;
    data: unknown;
  }): Promise<number> {
    const forwarder = (
      this.extensionsService as unknown as {
        forwardPiEventToExtensions?: (
          input: Record<string, unknown>,
        ) => Promise<unknown[]>;
      }
    ).forwardPiEventToExtensions;

    if (typeof forwarder !== 'function') {
      return 0;
    }

    const deliveries = await forwarder.call(this.extensionsService, payload);
    return Array.isArray(deliveries) ? deliveries.length : 0;
  }

  async verifyUserAccessToken(accessToken: string) {
    if (!accessToken || typeof accessToken !== 'string') {
      throw new UnauthorizedException('Missing Pi accessToken.');
    }

    const res = await fetch(`${PI_API_V2}/me`, {
      signal: AbortSignal.timeout(10_000),
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!res.ok) {
      throw new UnauthorizedException('Invalid or expired Pi access token.');
    }

    return res.json();
  }

  async approvePayment(body: {
    paymentId: string;
    storeId?: string;
    orderId?: string;
    amountPi?: number;
    memo?: string;
  }) {
    if (!body?.paymentId) {
      throw new BadRequestException('paymentId is required.');
    }

    const existing = this.paymentState.get(body.paymentId);
    if (existing?.status === PiPaymentStatus.COMPLETED) {
      return {
        approved: null,
        idempotent: true,
        payment: existing,
      };
    }

    const remotePayment = await this.getPayment(body.paymentId);
    if (remotePayment.status?.cancelled || remotePayment.status?.user_cancelled) {
      throw new BadRequestException('Pi payment has been cancelled.');
    }

    if (
      typeof body.amountPi === 'number' &&
      Number.isFinite(body.amountPi) &&
      typeof remotePayment.amount === 'number' &&
      Math.abs(remotePayment.amount - body.amountPi) > 1e-6
    ) {
      throw new BadRequestException(
        `Payment amount mismatch: expected ${body.amountPi}, Pi reported ${remotePayment.amount}.`,
      );
    }

    const approved = remotePayment.status?.developer_approved
      ? remotePayment
      : await this.piRequest<PiPlatformPayment>(
          `/payments/${encodeURIComponent(body.paymentId)}/approve`,
          { method: 'POST' },
        );

    const record = this.upsertLocalRecord(body.paymentId, {
      storeId:
        body.storeId ??
        (typeof remotePayment.metadata?.storeId === 'string'
          ? remotePayment.metadata.storeId
          : undefined),
      orderId:
        body.orderId ??
        (typeof remotePayment.metadata?.orderId === 'string'
          ? remotePayment.metadata.orderId
          : undefined),
      amountPi: remotePayment.amount ?? body.amountPi,
      memo: remotePayment.memo ?? body.memo ?? null,
      status: PiPaymentStatus.APPROVED,
    });

    return {
      approved,
      payment: record,
    };
  }

  async completePayment(body: {
    paymentId: string;
    txid: string;
    storeId?: string;
    orderId?: string;
    expectedAmountPi?: number;
  }) {
    if (!body?.paymentId || !body?.txid) {
      throw new BadRequestException('paymentId and txid are required.');
    }

    const existing = this.paymentState.get(body.paymentId);
    if (existing?.status === PiPaymentStatus.COMPLETED) {
      if (existing.txid && existing.txid !== body.txid) {
        throw new ConflictException(
          'Payment is already completed with a different transaction hash.',
        );
      }
      return {
        completed: null,
        idempotent: true,
        payment: existing,
      };
    }

    const remotePayment = await this.getPayment(body.paymentId);
    const remoteTxid = remotePayment.transaction?.txid;

    if (!remoteTxid || remoteTxid !== body.txid) {
      throw new BadRequestException(
        'Transaction txid does not match Pi Platform record for this payment.',
      );
    }

    if (
      typeof body.expectedAmountPi === 'number' &&
      Number.isFinite(body.expectedAmountPi) &&
      typeof remotePayment.amount === 'number' &&
      remotePayment.amount + 1e-6 < body.expectedAmountPi
    ) {
      throw new BadRequestException(
        `Insufficient Pi payment amount: expected at least ${body.expectedAmountPi}, got ${remotePayment.amount}.`,
      );
    }

    const completed = remotePayment.status?.developer_completed
      ? remotePayment
      : await this.piRequest<PiPlatformPayment>(
          `/payments/${encodeURIComponent(body.paymentId)}/complete`,
          {
            method: 'POST',
            body: JSON.stringify({ txid: body.txid }),
          },
        );

    const resolvedStoreId =
      body.storeId ??
      (typeof remotePayment.metadata?.storeId === 'string'
        ? remotePayment.metadata.storeId
        : existing?.storeId);
    const resolvedOrderId =
      body.orderId ??
      (typeof remotePayment.metadata?.orderId === 'string'
        ? remotePayment.metadata.orderId
        : existing?.orderId);

    const record = this.upsertLocalRecord(body.paymentId, {
      storeId: resolvedStoreId,
      orderId: resolvedOrderId,
      amountPi: remotePayment.amount ?? existing?.amountPi,
      txid: body.txid,
      status: PiPaymentStatus.COMPLETED,
      fulfilledAt: existing?.fulfilledAt ?? new Date().toISOString(),
    });

    if (resolvedStoreId) {
      await this.forwardEventSafely({
        storeId: resolvedStoreId,
        event: 'payment.completed',
        paymentId: body.paymentId,
        orderId: resolvedOrderId,
        txid: body.txid,
        amountPi: remotePayment.amount ?? record.amountPi ?? null,
        data: completed,
      });
    }

    return {
      completed,
      idempotent: false,
      payment: record,
    };
  }

  async resolveIncompletePayment(paymentId: string, txid?: string) {
    if (!paymentId) {
      throw new BadRequestException('paymentId is required.');
    }

    if (txid) {
      return this.completePayment({ paymentId, txid });
    }

    const cancelled = await this.piRequest(
      `/payments/${encodeURIComponent(paymentId)}/cancel`,
      { method: 'POST' },
    );

    const record = this.upsertLocalRecord(paymentId, {
      status: PiPaymentStatus.CANCELLED,
    });

    return {
      cancelled,
      payment: record,
    };
  }

  verifyWebhookSignature(
    rawPayload: string | Buffer,
    signature: string | undefined,
  ): void {
    const secret = process.env.PI_WEBHOOK_SECRET;
    if (!secret) {
      this.logger.warn(
        'PI_WEBHOOK_SECRET is not set; skipping Pi webhook HMAC check.',
      );
      return;
    }

    if (!signature) {
      throw new UnauthorizedException('Missing x-pi-signature header.');
    }

    const expected = crypto
      .createHmac('sha256', secret)
      .update(rawPayload)
      .digest('hex');

    const expectedBuf = Buffer.from(expected, 'utf8');
    const receivedBuf = Buffer.from(signature, 'utf8');

    if (
      expectedBuf.length !== receivedBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, receivedBuf)
    ) {
      throw new UnauthorizedException('Invalid Pi webhook signature.');
    }
  }

  async handlePlatformWebhook(payload: PiPlatformWebhookPayload) {
    const paymentId = payload?.payment?.identifier;
    if (!paymentId) {
      throw new BadRequestException('Webhook payload missing payment.identifier.');
    }

    const txid = payload.payment.transaction?.txid ?? null;
    const dedupeKey = `${payload.event}:${paymentId}:${txid ?? ''}`;

    if (this.processedWebhookKeys.has(dedupeKey)) {
      return {
        received: true,
        duplicate: true,
        paymentId,
        event: payload.event,
        updatedStatus: 'UNCHANGED',
        forwardedToExtensionsCount: 0,
      };
    }

    this.processedWebhookKeys.add(dedupeKey);

    const statusMap: Record<string, PiPaymentStatus> = {
      'payment.approved': PiPaymentStatus.APPROVED,
      'payment.completed': PiPaymentStatus.COMPLETED,
      'payment.cancelled': PiPaymentStatus.CANCELLED,
      'payment.failed': PiPaymentStatus.FAILED,
    };

    const nextStatus = statusMap[payload.event];
    const existingPayment = this.paymentState.get(paymentId);

    if (nextStatus) {
      this.upsertLocalRecord(paymentId, {
        storeId: payload.payment.metadata?.storeId ?? existingPayment?.storeId,
        orderId: payload.payment.metadata?.orderId ?? existingPayment?.orderId,
        amountPi: payload.payment.amount ?? existingPayment?.amountPi,
        txid: txid ?? existingPayment?.txid ?? null,
        status: nextStatus,
        fulfilledAt:
          nextStatus === PiPaymentStatus.COMPLETED
            ? (existingPayment?.fulfilledAt ?? new Date().toISOString())
            : existingPayment?.fulfilledAt,
      });
    }

    const resolvedStoreId =
      payload.payment.metadata?.storeId || existingPayment?.storeId;
    const resolvedOrderId =
      payload.payment.metadata?.orderId || existingPayment?.orderId;

    const forwardedCount = resolvedStoreId
      ? await this.forwardEventSafely({
          storeId: resolvedStoreId,
          event: payload.event,
          paymentId,
          orderId: resolvedOrderId,
          txid,
          amountPi:
            payload.payment.amount ?? existingPayment?.amountPi?.toString() ?? null,
          data: payload.payment,
        })
      : 0;

    return {
      received: true,
      duplicate: false,
      paymentId,
      event: payload.event,
      updatedStatus: nextStatus ?? 'UNCHANGED',
      forwardedToExtensionsCount: forwardedCount,
    };
  }
}
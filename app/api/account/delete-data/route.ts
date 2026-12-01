// app/api/account/delete-data/route.ts - GDPR account deletion request
import { getServerTenantContext, jsonSuccess, jsonError } from '@/lib/api';
import { createAccountDeletionRequest } from '@/lib/gdpr';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const DeleteDataSchema = z.object({
  confirm: z.literal(true),
});

export async function POST(req: Request) {
  try {
    const tenantContext = await getServerTenantContext(req);
    if ('error' in tenantContext) {
      return jsonError(tenantContext.error, tenantContext.status);
    }

    const payload = await req.json().catch(() => null);
    const parsed = DeleteDataSchema.safeParse(payload);

    if (!parsed.success) {
      return jsonError('Confirmation required to delete account', 400);
    }

    const deletionRequest = await createAccountDeletionRequest(
      tenantContext.userId,
      tenantContext.tenantId
    );

    return jsonSuccess({
      message: 'Your account deletion request was recorded for manual review. No data has been deleted.',
      request_id: deletionRequest.id,
      status: deletionRequest.status,
    });
  } catch (err) {
    console.error('[GDPR] Account deletion request failed:', err);
    return jsonError('Failed to create deletion request', 500);
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

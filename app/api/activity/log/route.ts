import { getServerTenantContext, jsonError, jsonSuccess, logAudit } from '@/lib/api';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export async function POST(req: Request) {
  const tenantContext = await getServerTenantContext(req);
  if ('error' in tenantContext) {
    return jsonError(tenantContext.error, tenantContext.status);
  }

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    payload = {};
  }

  const action = isRecord(payload) && typeof payload.action === 'string'
    ? payload.action.toUpperCase()
    : 'LOAD';
  const entity = isRecord(payload) && typeof payload.entity === 'string'
    ? payload.entity.toLowerCase()
    : 'product';
  const entityId = isRecord(payload) && typeof payload.entity_id === 'string'
    ? payload.entity_id
    : undefined;
  const details = isRecord(payload) && typeof payload.details === 'object'
    ? payload.details as Record<string, unknown> | undefined
    : undefined;

  await logAudit(
    tenantContext.tenantId,
    tenantContext.userId,
    action,
    entity,
    req,
    entityId,
    details
  );

  return jsonSuccess({ message: 'Activity logged' }, 201);
}

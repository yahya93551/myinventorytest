import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getServerTenantContext: vi.fn(),
  createAccountDeletionRequest: vi.fn(),
}));

vi.mock("@/lib/api", () => ({
  getServerTenantContext: mocks.getServerTenantContext,
  jsonSuccess: (data: unknown, status = 200) => Response.json({ success: true, data }, { status }),
  jsonError: (error: string, status = 400) => Response.json({ success: false, error }, { status }),
}));

vi.mock("@/lib/gdpr", () => ({
  createAccountDeletionRequest: mocks.createAccountDeletionRequest,
}));

import { POST } from "@/app/api/account/delete-data/route";

const context = { userId: "user-1", tenantId: "tenant-1", role: "owner", active: true };

function request(payload: unknown) {
  return new Request("http://localhost/api/account/delete-data", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
}

describe("account deletion request route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getServerTenantContext.mockResolvedValue(context);
    mocks.createAccountDeletionRequest.mockResolvedValue({
      id: "request-1",
      status: "pending",
      deletion_token: "internal-token",
      expires_at: "2099-01-01T00:00:00.000Z",
    });
  });

  it("requires an authenticated account before creating a request", async () => {
    mocks.getServerTenantContext.mockResolvedValue({ error: "Unauthorized", status: 401 });

    const response = await POST(request({ confirm: true }));

    expect(response.status).toBe(401);
    expect(mocks.createAccountDeletionRequest).not.toHaveBeenCalled();
  });

  it("requires explicit confirmation", async () => {
    const response = await POST(request({ confirm: false }));

    expect(response.status).toBe(400);
    expect(mocks.createAccountDeletionRequest).not.toHaveBeenCalled();
  });

  it("records a pending request and does not expose a deletion token or claim data was deleted", async () => {
    const response = await POST(request({ confirm: true }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(mocks.createAccountDeletionRequest).toHaveBeenCalledWith(context.userId, context.tenantId);
    expect(body.data).toEqual({
      message: "Your account deletion request was recorded for manual review. No data has been deleted.",
      request_id: "request-1",
      status: "pending",
    });
  });
});

import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * 1 Dec 2026: re-inviting after an email correction leaves the old, never
 * accepted invitation pointing at the SAME login the parent then registered
 * on. Revoking that old invitation must not delete the parent's login.
 */

vi.mock("@/lib/auth/roles", () => ({
  requireRole: vi.fn(async () => ({ id: "admin-1", role: "ADMIN" })),
  requireApplicationAccess: vi.fn(),
  Role: { ADMIN: "ADMIN", ASSESSOR: "ASSESSOR", VIEWER: "VIEWER", APPLICANT: "APPLICANT" },
}));
const deleteUserMock = vi.fn(async () => ({ error: null }));
vi.mock("@/lib/auth/supabase-admin", () => ({
  createSupabaseAdminClient: vi.fn(() => ({ auth: { admin: { deleteUser: deleteUserMock } } })),
}));
vi.mock("@/lib/auth/provision-applicant", () => ({ provisionApplicantAuthUser: vi.fn() }));
vi.mock("@/lib/auth/create-profile", () => ({ createProfile: vi.fn() }));
vi.mock("@/lib/email/send", () => ({ sendEmail: vi.fn(), normaliseBccAddress: (v: unknown) => v }));
vi.mock("@/lib/app-url", () => ({ getAppUrl: () => "https://example.test" }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/audit/log", () => ({ createAuditLog: vi.fn(async () => undefined) }));

const counts = { invitations: 0, applications: 0 };
const fakeTx = {
  invitation: {
    findUnique: vi.fn(async () => ({
      id: "inv-old",
      email: "typo@example.com",
      status: "PENDING",
      authUserId: "login-1",
      acceptedAt: null,
    })),
    update: vi.fn(async () => ({})),
    count: vi.fn(async () => counts.invitations),
  },
  application: { count: vi.fn(async () => counts.applications) },
};
vi.mock("@/lib/db/prisma", () => ({
  withAdminContext: (fn: (tx: unknown) => unknown) => fn(fakeTx),
}));

import { revokeInvitationAction } from "../actions";

describe("revokeInvitationAction — shared login", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    counts.invitations = 0;
    counts.applications = 0;
  });

  it("keeps the login when a newer invitation uses it", async () => {
    counts.invitations = 1;
    expect(await revokeInvitationAction("inv-old")).toEqual({ success: true });
    expect(fakeTx.invitation.update).toHaveBeenCalled();
    expect(deleteUserMock).not.toHaveBeenCalled();
  });

  it("keeps the login when it leads an application", async () => {
    counts.applications = 1;
    await revokeInvitationAction("inv-old");
    expect(deleteUserMock).not.toHaveBeenCalled();
  });

  it("still deletes a login nothing else uses", async () => {
    await revokeInvitationAction("inv-old");
    expect(deleteUserMock).toHaveBeenCalledWith("login-1");
  });
});

import { describe, it, expect, vi, beforeEach } from "vitest";

const requireRoleMock = vi.fn(async () => ({ id: "admin-1", role: "ADMIN" }));
vi.mock("@/lib/auth/roles", async () => {
  const actual =
    await vi.importActual<typeof import("@/lib/auth/roles")>("@/lib/auth/roles");
  return {
    ...actual,
    requireRole: (...args: unknown[]) => requireRoleMock(...(args as [])),
  };
});

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const auditMock = vi.fn(async (..._args: unknown[]) => {});
vi.mock("@/lib/audit/log", () => ({
  createAuditLog: (...args: unknown[]) => auditMock(...(args as [])),
}));

let fakeTx: ReturnType<typeof makeFakeTx>;
vi.mock("@/lib/db/prisma", () => ({
  withUserContext: (_u: string, _r: string, fn: (tx: unknown) => unknown) =>
    fn(fakeTx),
}));

import { upsertPostcodeAreaAction } from "../actions";

function makeFakeTx(existing: { id: string; area: string } | null = null) {
  return {
    postcodeArea: {
      findUnique: vi.fn(async () => existing),
      create: vi.fn(async (args: { data: Record<string, unknown> }) => ({
        id: "new-id",
        ...args.data,
      })),
      update: vi.fn(async (args: { where: { id: string }; data: Record<string, unknown> }) => ({
        id: args.where.id,
        ...args.data,
      })),
    },
  };
}

function fd(fields: Record<string, string>): FormData {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
}

describe("upsertPostcodeAreaAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fakeTx = makeFakeTx();
  });

  it("normalises the district and uppercases the area on create", async () => {
    const res = await upsertPostcodeAreaAction(fd({ district: " rh1 ", area: " Redhill " }));

    expect(res).toEqual({ success: true });
    expect(fakeTx.postcodeArea.create).toHaveBeenCalledWith({
      data: { district: "RH1", area: "REDHILL" },
    });
    expect(auditMock).toHaveBeenCalledWith(
      fakeTx,
      expect.objectContaining({ action: "SETTINGS_POSTCODE_AREA_CREATE", entityId: "new-id" })
    );
  });

  it("accepts a full postcode by keeping only the district", async () => {
    await upsertPostcodeAreaAction(fd({ district: "SW1V 2AB", area: "PIMLICO" }));
    expect(fakeTx.postcodeArea.create).toHaveBeenCalledWith({
      data: { district: "SW1V", area: "PIMLICO" },
    });
  });

  it.each(["", "SM", "12", "SM4X5"])("rejects %j as a district", async (district) => {
    const res = await upsertPostcodeAreaAction(fd({ district, area: "X" }));
    expect(res.success).toBe(false);
    expect(fakeTx.postcodeArea.create).not.toHaveBeenCalled();
  });

  it("rejects a blank area", async () => {
    const res = await upsertPostcodeAreaAction(fd({ district: "RH1", area: "  " }));
    expect(res).toEqual({ success: false, error: "An area name is required." });
  });

  it("rejects adding a district that is already listed", async () => {
    fakeTx = makeFakeTx({ id: "kt1-id", area: "KINGSTON UPON THAMES" });
    const res = await upsertPostcodeAreaAction(fd({ district: "KT1", area: "KINGSTON" }));

    expect(res).toEqual({
      success: false,
      error: "KT1 is already in the list (KINGSTON UPON THAMES).",
    });
    expect(fakeTx.postcodeArea.create).not.toHaveBeenCalled();
  });

  it("updates the row's own district without tripping the duplicate guard", async () => {
    fakeTx = makeFakeTx({ id: "kt1-id", area: "KINGSTON UPON THAMES" });
    const res = await upsertPostcodeAreaAction(
      fd({ id: "kt1-id", district: "KT1", area: "Kingston" })
    );

    expect(res).toEqual({ success: true });
    expect(fakeTx.postcodeArea.update).toHaveBeenCalledWith({
      where: { id: "kt1-id" },
      data: { district: "KT1", area: "KINGSTON" },
    });
    expect(auditMock).toHaveBeenCalledWith(
      fakeTx,
      expect.objectContaining({ action: "SETTINGS_POSTCODE_AREA_UPDATE" })
    );
  });
});

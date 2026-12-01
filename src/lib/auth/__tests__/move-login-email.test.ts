// 1 Dec 2026 — a contact's email corrected after the first invite must move
// the (unused) login with it, or the parent can never sign in.

import { beforeEach, describe, expect, it, vi } from "vitest";

const usage = { accepted: 0, otherContacts: 0, emailTaken: null as { id: string } | null };
const profileUpdate = vi.fn(async () => ({}));

vi.mock("@/lib/db/prisma", () => ({
  withAdminContext: (cb: (tx: unknown) => unknown) =>
    cb({
      invitation: { count: async () => usage.accepted },
      contact: { count: async () => usage.otherContacts },
      profile: { findFirst: async () => usage.emailTaken, update: profileUpdate },
    }),
}));

import { moveUnusedLoginToEmail } from "../provision-applicant";
import type { SupabaseClient } from "@supabase/supabase-js";

const updateUserById = vi.fn(async () => ({ data: {}, error: null }));
function supabaseWith(user: { email: string; last_sign_in_at?: string | null }) {
  return {
    auth: {
      admin: {
        getUserById: async (id: string) => ({ data: { user: { id, ...user } }, error: null }),
        updateUserById,
      },
    },
  } as unknown as SupabaseClient;
}

beforeEach(() => {
  usage.accepted = 0;
  usage.otherContacts = 0;
  usage.emailTaken = null;
  vi.clearAllMocks();
});

describe("moveUnusedLoginToEmail", () => {
  it("does nothing when the login already has the contact's email", async () => {
    const r = await moveUnusedLoginToEmail(supabaseWith({ email: "A@x.com" }), "u1", "c1", "a@x.com");
    expect(r).toEqual({ ok: true, movedFrom: null });
    expect(updateUserById).not.toHaveBeenCalled();
  });

  it("moves an unused login and its profile to the corrected email", async () => {
    const r = await moveUnusedLoginToEmail(supabaseWith({ email: "typo@x.com" }), "u1", "c1", " right@x.com ");
    expect(r).toEqual({ ok: true, movedFrom: "typo@x.com" });
    expect(updateUserById).toHaveBeenCalledWith("u1", { email: "right@x.com", email_confirm: true });
    expect(profileUpdate).toHaveBeenCalledWith({ where: { id: "u1" }, data: { email: "right@x.com" } });
  });

  it.each([
    ["has signed in", { last_sign_in_at: "2026-11-30T10:00:00Z" }, {}],
    ["has accepted an invitation", {}, { accepted: 1 }],
    ["is shared with another child's contact", {}, { otherContacts: 1 }],
    ["targets an email another login owns", {}, { emailTaken: { id: "u2" } }],
  ])("refuses when the login %s", async (_label, user, u) => {
    Object.assign(usage, u);
    const r = await moveUnusedLoginToEmail(
      supabaseWith({ email: "typo@x.com", ...user }),
      "u1",
      "c1",
      "right@x.com"
    );
    expect(r.ok).toBe(false);
    expect(updateUserById).not.toHaveBeenCalled();
    expect(profileUpdate).not.toHaveBeenCalled();
  });
});

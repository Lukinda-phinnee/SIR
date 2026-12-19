import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthorizationError } from "@/lib/errors";

const state = vi.hoisted(() => ({ role: "ADMIN" as "ADMIN" | "OFFICER" | "FINANCE" }));
const requireActionPermission = vi.hoisted(() => vi.fn());
const registerPayment = vi.hoisted(() => vi.fn());
const registerViolation = vi.hoisted(() => vi.fn());
const updateCategory = vi.hoisted(() => vi.fn());
const updateViolationDetails = vi.hoisted(() => vi.fn());
const createManagedUser = vi.hoisted(() => vi.fn());
const updateManagedUser = vi.hoisted(() => vi.fn());
const refundPayment = vi.hoisted(() => vi.fn());

vi.mock("@/lib/auth/guard", () => ({
  requireActionPermission,
}));

vi.mock("@/features/payments/payment.service", () => ({
  getPaymentRegistrationPreview: vi.fn(),
  refundPayment,
  registerPayment,
}));

vi.mock("@/features/violation-categories/category.service", () => ({
  createCategory: vi.fn(),
  deleteCategory: vi.fn(),
  setCategoryActive: vi.fn(),
  updateCategory,
}));

vi.mock("@/features/users/user.service", () => ({
  createManagedUser,
  setManagedUserActive: vi.fn(),
  updateManagedUser,
}));

vi.mock("@/features/violations/violation.service", () => ({
  cancelViolation: vi.fn(),
  disputeViolation: vi.fn(),
  registerViolation,
  resolveViolationDispute: vi.fn(),
  updateViolationDetails,
}));

import { createPaymentAction } from "@/features/payments/payment.actions";
import {
  createViolationAction,
  updateViolationAction,
} from "@/features/violations/violation.actions";
import { updateCategoryAction } from "@/features/violation-categories/category.actions";
import { createUserAction, updateUserAction } from "@/features/users/user.actions";
import { refundPaymentAction } from "@/features/payments/payment.actions";
import { registerAction } from "@/features/auth/actions/register";

describe("server action role boundaries", () => {
  beforeEach(() => {
    requireActionPermission.mockReset();
    requireActionPermission.mockImplementation(async (permission: string) => {
      const access: Record<string, string[]> = {
        ADMIN: ["payments:create", "infractions:create", "infractions:update"],
        OFFICER: ["infractions:create", "infractions:update"],
        FINANCE: ["payments:create"],
      };
      if (!access[state.role]?.includes(permission)) {
        throw new AuthorizationError();
      }
      return {
        id: "actor-1",
        firstName: "Test",
        lastName: "Actor",
        email: "actor@example.test",
        role: state.role,
        isActive: true,
      };
    });
    registerPayment.mockReset();
    registerViolation.mockReset();
    updateCategory.mockReset();
    updateViolationDetails.mockReset();
    createManagedUser.mockReset();
    updateManagedUser.mockReset();
    refundPayment.mockReset();
  });

  it("denies an officer's direct payment action before service execution", async () => {
    state.role = "OFFICER";
    const result = await createPaymentAction(undefined, new FormData());
    expect(requireActionPermission).toHaveBeenCalledWith("payments:create");
    expect(result).toHaveProperty("error");
    expect(registerPayment).not.toHaveBeenCalled();
  });

  it("denies finance's direct violation action before service execution", async () => {
    state.role = "FINANCE";
    const result = await createViolationAction(undefined, new FormData());
    expect(requireActionPermission).toHaveBeenCalledWith("infractions:create");
    expect(result).toHaveProperty("error");
    expect(registerViolation).not.toHaveBeenCalled();

    const editResult = await updateViolationAction(undefined, new FormData());
    expect(requireActionPermission).toHaveBeenLastCalledWith("infractions:update");
    expect(editResult).toHaveProperty("error");
    expect(updateViolationDetails).not.toHaveBeenCalled();
  });

  it("denies finance direct category and user role management actions", async () => {
    state.role = "FINANCE";
    const categoryResult = await updateCategoryAction(undefined, new FormData());
    const createUserResult = await createUserAction(undefined, new FormData());
    const updateUserResult = await updateUserAction(undefined, new FormData());
    expect(requireActionPermission).toHaveBeenNthCalledWith(1, "categories:manage");
    expect(requireActionPermission).toHaveBeenNthCalledWith(2, "users:manage");
    expect(requireActionPermission).toHaveBeenNthCalledWith(3, "users:manage");
    expect(categoryResult).toHaveProperty("error");
    expect(createUserResult).toHaveProperty("error");
    expect(updateUserResult).toHaveProperty("error");
    expect(updateCategory).not.toHaveBeenCalled();
    expect(createManagedUser).not.toHaveBeenCalled();
    expect(updateManagedUser).not.toHaveBeenCalled();
  });

  it("denies officer payment refunds and finance refunds", async () => {
    const form = new FormData();
    state.role = "OFFICER";
    expect(await refundPaymentAction(undefined, form)).toHaveProperty("error");
    expect(requireActionPermission).toHaveBeenLastCalledWith("payments:refund");
    state.role = "FINANCE";
    expect(await refundPaymentAction(undefined, form)).toHaveProperty("error");
    expect(requireActionPermission).toHaveBeenLastCalledWith("payments:refund");
    expect(refundPayment).not.toHaveBeenCalled();
  });

  it("rejects public driver registration without creating an account", async () => {
    const result = await registerAction(undefined, new FormData());
    expect(result?.error).toMatch(/désactivée/i);
  });
});

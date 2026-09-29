import { describe, expect, it } from "vitest";

import { AppError } from "@/modules/shared/http";
import { assertRegistrationStatusTransition } from "@/modules/registrations/registration-policy";

describe("registration transition policy", () => {
  it("allows confirmed to checked-in", () => {
    expect(() =>
      assertRegistrationStatusTransition("CONFIRMED", "CHECKED_IN"),
    ).not.toThrow();
  });

  it("rejects cancelled to confirmed", () => {
    expect(() =>
      assertRegistrationStatusTransition("CANCELLED", "CONFIRMED"),
    ).toThrow(AppError);
  });
});

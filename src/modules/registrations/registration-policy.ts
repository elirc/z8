import type { RegistrationStatus } from "@prisma/client";

import { AppError } from "@/modules/shared/http";

const validTransitions: Record<RegistrationStatus, RegistrationStatus[]> = {
  PENDING: ["CONFIRMED", "WAITLISTED", "CANCELLED"],
  CONFIRMED: ["CHECKED_IN", "CANCELLED", "WAITLISTED"],
  WAITLISTED: ["CONFIRMED", "CANCELLED"],
  CANCELLED: [],
  CHECKED_IN: [],
};

export function assertRegistrationStatusTransition(
  currentStatus: RegistrationStatus,
  nextStatus: RegistrationStatus,
) {
  if (!validTransitions[currentStatus].includes(nextStatus)) {
    throw new AppError(
      `Invalid registration transition: ${currentStatus} -> ${nextStatus}`,
      422,
    );
  }
}

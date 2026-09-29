import type {
  RegistrationStatus,
  SessionSelectionStatus,
} from "@prisma/client";

export type RegistrationSelectionDecision = {
  sessionId: string;
  status: SessionSelectionStatus;
};

export type RegistrationWorkflowResult = {
  registrationStatus: RegistrationStatus;
  sessionSelections: RegistrationSelectionDecision[];
};

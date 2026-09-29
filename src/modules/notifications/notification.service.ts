export type NotificationJobPreview = {
  type:
    | "REGISTRATION_CONFIRMATION"
    | "WAITLIST_PROMOTION"
    | "EVENT_REMINDER"
    | "EVENT_SUMMARY";
  channel: "email";
  trigger: "immediate" | "scheduled";
  payloadShape: Record<string, string>;
};

export const notificationWorkflowCatalog: NotificationJobPreview[] = [
  {
    type: "REGISTRATION_CONFIRMATION",
    channel: "email",
    trigger: "immediate",
    payloadShape: {
      registrationId: "string",
      attendeeEmail: "string",
      confirmationCode: "string",
    },
  },
  {
    type: "WAITLIST_PROMOTION",
    channel: "email",
    trigger: "immediate",
    payloadShape: {
      registrationId: "string",
      attendeeEmail: "string",
      promotedSessionIds: "string[]",
    },
  },
  {
    type: "EVENT_REMINDER",
    channel: "email",
    trigger: "scheduled",
    payloadShape: {
      eventId: "string",
      attendeeIds: "string[]",
    },
  },
  {
    type: "EVENT_SUMMARY",
    channel: "email",
    trigger: "scheduled",
    payloadShape: {
      eventId: "string",
      organizerEmails: "string[]",
      metricsSnapshot: "object",
    },
  },
];

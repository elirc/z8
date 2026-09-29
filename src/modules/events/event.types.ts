export type EventListItem = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  city: string;
  venue: string;
  timezone: string;
  status: string;
  startsAt: Date;
  endsAt: Date;
  attendeeCapacity: number;
  confirmedCount: number;
};

export type EventDetail = EventListItem & {
  description: string;
  registrationOpenAt: Date;
  registrationCloseAt: Date;
  sessions: Array<{
    id: string;
    title: string;
    description: string;
    room: string;
    startsAt: Date;
    endsAt: Date;
    type: string;
    capacity: number;
    reservedCount: number;
    speakers: Array<{
      id: string;
      firstName: string;
      lastName: string;
      title: string | null;
      company: string | null;
    }>;
  }>;
};

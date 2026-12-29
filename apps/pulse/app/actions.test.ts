import { beforeEach, describe, expect, it, vi } from 'vitest';

const EVENT_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_EVENT_ID = '99999999-9999-4999-8999-999999999999';
const REG_ID = '22222222-2222-4222-8222-222222222222';
const ORGANIZER_ID = '33333333-3333-4333-8333-333333333333';
const OTHER_ORGANIZER_ID = '44444444-4444-4444-8444-444444444444';
const ADMIN_ID = '55555555-5555-4555-8555-555555555555';
const STUDENT_ID = '66666666-6666-4666-8666-666666666666';
const ATTENDEE_ID = '77777777-7777-4777-8777-777777777777';

const mocks = vi.hoisted(() => ({
  revalidatePath: vi.fn(),
  getUser: vi.fn(),
  getUserPermissions: vi.fn(),
  createClient: vi.fn(),
}));

vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock('@campuz360/auth/server', () => ({
  getUser: mocks.getUser,
  getUserPermissions: mocks.getUserPermissions,
  createClient: mocks.createClient,
}));

import { markAttendedAction, updateLocationAction } from './actions';

function fd(entries: Record<string, string>) {
  const form = new FormData();
  for (const [key, value] of Object.entries(entries)) form.set(key, value);
  return form;
}

function makeChain(result: { data?: unknown; error?: { code?: string; message?: string } | null }) {
  const chain: Record<string, unknown> = {};
  chain.select = vi.fn().mockReturnValue(chain);
  chain.eq = vi.fn().mockReturnValue(chain);
  chain.neq = vi.fn().mockReturnValue(chain);
  chain.single = vi.fn().mockResolvedValue(result);
  chain.maybeSingle = vi.fn().mockResolvedValue(result);
  chain.then = (resolve: (value: unknown) => unknown) => Promise.resolve(result).then(resolve);
  return chain;
}

describe('markAttendedAction (PLS-05)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects unauthenticated requests', async () => {
    mocks.getUser.mockResolvedValue(null);
    const result = await markAttendedAction(fd({ registrationId: REG_ID, eventId: EVENT_ID }));
    expect(result).toEqual({ ok: false, title: 'Sign in required' });
    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  it('rejects unauthorized attendance updates from non-organizer with pulse.organize', async () => {
    const updateMock = vi.fn();
    mocks.getUser.mockResolvedValue({ id: OTHER_ORGANIZER_ID });
    mocks.getUserPermissions.mockResolvedValue(['pulse.access', 'pulse.organize']);
    mocks.createClient.mockResolvedValue({
      from: vi.fn((table: string) => {
        if (table === 'pulse_registrations') {
          return {
            select: vi.fn(() => makeChain({ data: { id: REG_ID, event_id: EVENT_ID }, error: null })),
            update: updateMock,
          };
        }
        return {
          select: vi.fn(() => makeChain({ data: { id: EVENT_ID, organizer_id: ORGANIZER_ID }, error: null })),
        };
      }),
    });

    const result = await markAttendedAction(fd({ registrationId: REG_ID, eventId: EVENT_ID }));

    expect(result).toEqual({
      ok: false,
      title: 'Not authorized',
      description: 'Only the event organizer or a Pulse admin can mark attendance.',
    });
    expect(updateMock).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it('rejects unauthorized attendance updates from ordinary student', async () => {
    const updateMock = vi.fn();
    mocks.getUser.mockResolvedValue({ id: STUDENT_ID });
    mocks.getUserPermissions.mockResolvedValue(['pulse.access']);
    mocks.createClient.mockResolvedValue({
      from: vi.fn((table: string) => {
        if (table === 'pulse_registrations') {
          return {
            select: vi.fn(() => makeChain({ data: { id: REG_ID, event_id: EVENT_ID }, error: null })),
            update: updateMock,
          };
        }
        return {
          select: vi.fn(() => makeChain({ data: { id: EVENT_ID, organizer_id: ORGANIZER_ID }, error: null })),
        };
      }),
    });

    const result = await markAttendedAction(fd({ registrationId: REG_ID, eventId: EVENT_ID }));

    expect(result.ok).toBe(false);
    expect(result.title).toBe('Not authorized');
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('rejects mismatched eventId supplied by the client', async () => {
    const updateMock = vi.fn();
    mocks.getUser.mockResolvedValue({ id: ORGANIZER_ID });
    mocks.getUserPermissions.mockResolvedValue(['pulse.organize']);
    mocks.createClient.mockResolvedValue({
      from: vi.fn(() => ({
        select: vi.fn(() => makeChain({ data: { id: REG_ID, event_id: EVENT_ID }, error: null })),
        update: updateMock,
      })),
    });

    const result = await markAttendedAction(fd({ registrationId: REG_ID, eventId: OTHER_EVENT_ID }));

    expect(result).toEqual({
      ok: false,
      title: 'Could not mark attendance',
      description: 'Registration does not belong to this event.',
    });
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('allows the event organizer to mark attendance', async () => {
    const updateMock = vi.fn(() => makeChain({ data: { id: REG_ID }, error: null }));
    mocks.getUser.mockResolvedValue({ id: ORGANIZER_ID });
    mocks.getUserPermissions.mockResolvedValue(['pulse.access']);
    mocks.createClient.mockResolvedValue({
      from: vi.fn((table: string) => {
        if (table === 'pulse_registrations') {
          return {
            select: vi.fn(() => makeChain({ data: { id: REG_ID, event_id: EVENT_ID }, error: null })),
            update: updateMock,
          };
        }
        return {
          select: vi.fn(() => makeChain({ data: { id: EVENT_ID, organizer_id: ORGANIZER_ID }, error: null })),
        };
      }),
    });

    const result = await markAttendedAction(fd({ registrationId: REG_ID, eventId: EVENT_ID }));

    expect(result).toEqual({ ok: true, title: 'Attendance recorded' });
    expect(updateMock).toHaveBeenCalledWith({ status: 'attended' });
    expect(mocks.revalidatePath).toHaveBeenCalledWith(`/pulse/events/${EVENT_ID}`);
  });

  it('allows a pulse.admin user to mark attendance', async () => {
    const updateMock = vi.fn(() => makeChain({ data: { id: REG_ID }, error: null }));
    mocks.getUser.mockResolvedValue({ id: ADMIN_ID });
    mocks.getUserPermissions.mockResolvedValue(['pulse.admin']);
    mocks.createClient.mockResolvedValue({
      from: vi.fn((table: string) => {
        if (table === 'pulse_registrations') {
          return {
            select: vi.fn(() => makeChain({ data: { id: REG_ID, event_id: EVENT_ID }, error: null })),
            update: updateMock,
          };
        }
        return {
          select: vi.fn(() => makeChain({ data: { id: EVENT_ID, organizer_id: ORGANIZER_ID }, error: null })),
        };
      }),
    });

    const result = await markAttendedAction(fd({ registrationId: REG_ID, eventId: EVENT_ID }));

    expect(result).toEqual({ ok: true, title: 'Attendance recorded' });
    expect(updateMock).toHaveBeenCalledWith({ status: 'attended' });
  });
});

describe('updateLocationAction (PLS-05)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects unauthenticated requests', async () => {
    mocks.getUser.mockResolvedValue(null);
    const result = await updateLocationAction(fd({ eventId: EVENT_ID, location: 'Hall B' }));
    expect(result).toEqual({ ok: false, title: 'Sign in required' });
    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  it('rejects unauthorized location updates before updating or notifying', async () => {
    const updateMock = vi.fn();
    const rpcMock = vi.fn();
    mocks.getUser.mockResolvedValue({ id: OTHER_ORGANIZER_ID });
    mocks.getUserPermissions.mockResolvedValue(['pulse.access', 'pulse.organize']);
    mocks.createClient.mockResolvedValue({
      rpc: rpcMock,
      from: vi.fn(() => ({
        select: vi.fn(() => makeChain({ data: { id: EVENT_ID, organizer_id: ORGANIZER_ID }, error: null })),
        update: updateMock,
      })),
    });

    const result = await updateLocationAction(fd({ eventId: EVENT_ID, location: 'Hall B' }));

    expect(result).toEqual({
      ok: false,
      title: 'Not authorized',
      description: 'Only the event organizer or a Pulse admin can update the location.',
    });
    expect(updateMock).not.toHaveBeenCalled();
    expect(rpcMock).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it('updates location and notifies registered attendees for the event organizer', async () => {
    const updateMock = vi.fn(() => makeChain({ data: { id: EVENT_ID }, error: null }));
    const rpcMock = vi.fn().mockResolvedValue({ error: null });
    mocks.getUser.mockResolvedValue({ id: ORGANIZER_ID });
    mocks.getUserPermissions.mockResolvedValue(['pulse.access']);
    mocks.createClient.mockResolvedValue({
      rpc: rpcMock,
      from: vi.fn((table: string) => {
        if (table === 'pulse_events') {
          return {
            select: vi.fn(() => makeChain({ data: { id: EVENT_ID, organizer_id: ORGANIZER_ID }, error: null })),
            update: updateMock,
          };
        }
        return {
          select: vi.fn(() => makeChain({ data: [{ user_id: ATTENDEE_ID }], error: null })),
        };
      }),
    });

    const result = await updateLocationAction(fd({ eventId: EVENT_ID, location: '  Hall B  ' }));

    expect(result).toEqual({
      ok: true,
      title: 'Location updated',
      description: 'New location: Hall B',
    });
    expect(updateMock).toHaveBeenCalledWith({ location: 'Hall B' });
    expect(rpcMock).toHaveBeenCalledWith('create_notification', {
      p_user_id: ATTENDEE_ID,
      p_title: 'Event location changed',
      p_message: 'New location: Hall B',
      p_link: `/pulse/events/${EVENT_ID}`,
      p_category: 'events',
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith(`/pulse/events/${EVENT_ID}`);
  });

  it('allows a pulse.admin user to update location and notify attendees', async () => {
    const updateMock = vi.fn(() => makeChain({ data: { id: EVENT_ID }, error: null }));
    const rpcMock = vi.fn().mockResolvedValue({ error: null });
    mocks.getUser.mockResolvedValue({ id: ADMIN_ID });
    mocks.getUserPermissions.mockResolvedValue(['pulse.admin']);
    mocks.createClient.mockResolvedValue({
      rpc: rpcMock,
      from: vi.fn((table: string) => {
        if (table === 'pulse_events') {
          return {
            select: vi.fn(() => makeChain({ data: { id: EVENT_ID, organizer_id: ORGANIZER_ID }, error: null })),
            update: updateMock,
          };
        }
        return {
          select: vi.fn(() => makeChain({ data: [{ user_id: ATTENDEE_ID }], error: null })),
        };
      }),
    });

    const result = await updateLocationAction(fd({ eventId: EVENT_ID, location: 'Auditorium' }));

    expect(result).toEqual({
      ok: true,
      title: 'Location updated',
      description: 'New location: Auditorium',
    });
    expect(updateMock).toHaveBeenCalledWith({ location: 'Auditorium' });
    expect(rpcMock).toHaveBeenCalledTimes(1);
  });

  it('does not send notifications if the location update fails or affects zero rows', async () => {
    const updateMock = vi.fn(() => makeChain({ data: null, error: null }));
    const rpcMock = vi.fn();
    mocks.getUser.mockResolvedValue({ id: ORGANIZER_ID });
    mocks.getUserPermissions.mockResolvedValue(['pulse.organize']);
    mocks.createClient.mockResolvedValue({
      rpc: rpcMock,
      from: vi.fn(() => ({
        select: vi.fn(() => makeChain({ data: { id: EVENT_ID, organizer_id: ORGANIZER_ID }, error: null })),
        update: updateMock,
      })),
    });

    const result = await updateLocationAction(fd({ eventId: EVENT_ID, location: 'Hall C' }));

    expect(result).toEqual({ ok: false, title: 'Could not update location' });
    expect(rpcMock).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});

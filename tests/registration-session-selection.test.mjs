import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadTypeScript } from './helpers/load-typescript.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));

const actor = { userId: 'u1', organizationId: 'o1', role: 'PUBLIC_ATTENDEE' };
function deps() {
  const calls = { create: [], notify: [], audit: [] };
  const repository = {
    findEventForRegistration: async () => ({ id:'e1', slug:'summit', attendeeCapacity:10, registrationOpenAt:new Date('2000-01-01'), registrationCloseAt:new Date('2100-01-01'), registrations:[], sessions:[{id:'s1',capacity:10,registrations:[]}] }),
    findExistingRegistration: async () => null,
    createRegistration: async input => { calls.create.push(input); return { id:'r1', status:input.status }; },
    updateRegistrationStatus: async () => ({ id:'r1' }), findRegistrationByCode: async()=>null,
    createCheckIn: async()=>({id:'c1'}), getMyRegistrations: async()=>[],
    enqueueNotification: async input => { calls.notify.push(input); return {}; },
  };
  return { calls, repository, recordAudit: async input => { calls.audit.push(input); } };
}
const serviceModule = await loadTypeScript('src/modules/registrations/registration.service.ts', {
  root, stubs: {
    '@/lib/db': { db: {} },
    'next/server': { NextResponse: {} }, 'zod': { z: {} },
    '@/modules/shared/audit.service': { recordAdminAction: async()=>{} },

  }
});

test('valid requested session is persisted and audited through the real service', async () => {
  const d=deps(); const service=serviceModule.createRegistrationService(d);
  const result=await service.createRegistration(actor,{eventId:'e1',sessionIds:['s1']});
  assert.equal(result.status,'CONFIRMED'); assert.equal(d.calls.create.length,1); assert.equal(d.calls.audit.length,1);
});

test('unknown requested session is rejected before create, notification, or audit', async () => {
  const d=deps(); const service=serviceModule.createRegistrationService(d);
  await assert.rejects(service.createRegistration(actor,{eventId:'e1',sessionIds:['missing']}), e=>e.statusCode===422 && /not found/.test(e.message));
  assert.equal(d.calls.create.length,0); assert.equal(d.calls.notify.length,0); assert.equal(d.calls.audit.length,0);
});

test('mixed valid and unknown session selection is atomic at service boundary', async () => {
  const d=deps(); const service=serviceModule.createRegistrationService(d);
  await assert.rejects(service.createRegistration(actor,{eventId:'e1',sessionIds:['s1','missing']}));
  assert.equal(d.calls.create.length,0);
});


test('duplicate selections produce one reservation and forbidden role cannot mutate', async()=>{
 const d=deps(); const service=serviceModule.createRegistrationService(d);
 await service.createRegistration(actor,{eventId:'e1',sessionIds:['s1','s1']});
 assert.deepEqual(JSON.parse(JSON.stringify(d.calls.create[0].sessionSelections)),[{sessionId:'s1',status:'RESERVED'}]);
 assert.equal(d.calls.create[0].attendeeId,'u1');assert.equal(d.calls.create[0].eventId,'e1');
 const denied=deps();await assert.rejects(serviceModule.createRegistrationService(denied).createRegistration({...actor,role:'SPEAKER'},{eventId:'e1',sessionIds:['s1']}),e=>e.statusCode===403);assert.equal(denied.calls.create.length,0);
});
test('notification failure rejects after registration persistence and prevents audit',async()=>{
 const d=deps();d.repository.enqueueNotification=async()=>{throw Error('queue unavailable');};
 await assert.rejects(serviceModule.createRegistrationService(d).createRegistration(actor,{eventId:'e1',sessionIds:['s1']}),/queue unavailable/);
 assert.equal(d.calls.create.length,1);assert.equal(d.calls.audit.length,0);
});

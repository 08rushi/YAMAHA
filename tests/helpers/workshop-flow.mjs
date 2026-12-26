import assert from 'node:assert/strict';

// Start after the appointment trigger. Its SQL is tested separately in
// tests/integration/workshop-job-card-rehearsal.sql.
function workshopFixture(status = 'queued') {
  const job = {
    id: 'job-a', appointment_id: 'visit-a', assigned_mechanic: null,
    status, updated_at: '2026-12-01T10:00:00Z', completed_at: null,
  };
  const writes = [];
  const client = {
    from(table) {
      if (table === 'spare_parts') {
        return { select() { return this; }, eq() { return this; }, gt() { return this; },
          order() { return this; }, limit() { return { data: [], error: null }; } };
      }
      assert.equal(table, 'workshop_job_cards');
      let match = true;
      let fields;
      let patch;
      const project = () => Object.fromEntries(fields.map(key => [key, job[key]]));
      return {
        select(columns) { fields = columns.split(',').map(key => key.trim()); return this; },
        order() { return this; },
        or(expression) {
          const term = job.assigned_mechanic === null
            ? 'assigned_mechanic.is.null' : 'assigned_mechanic.eq.' + job.assigned_mechanic;
          match &&= expression.split(',').includes(term);
          return this;
        },
        limit() { return { data: match ? [project()] : [], error: null }; },
        update(values) { patch = values; return this; },
        eq(key, value) { match &&= job[key] === value; return this; },
        is(key, value) { return this.eq(key, value); },
        not(key, operator, values) {
          assert.equal(operator, 'in');
          match &&= !JSON.parse('[' + values.slice(1, -1) + ']').includes(job[key]);
          return this;
        },
        maybeSingle() {
          if (!match) return { data: null, error: null };
          if (patch) {
            const saved = JSON.parse(JSON.stringify(patch));
            Object.assign(job, saved);
            writes.push(saved);
          }
          return { data: project(), error: null };
        },
      };
    },
  };
  return { client, job, writes };
}

function jobForm(job, status) {
  const form = new FormData();
  form.set('id', job.id);
  form.set('expected_updated_at', job.updated_at);
  form.set('status', status);
  return form;
}

export async function verifyWorkshopFlow(h, staffPage) {
  const { client, job, writes } = workshopFixture();
  const { claimWorkshopJobCardAction: claim, updateMechanicJobCardAction: save } = h.modules.operations;
  async function queue(userId) {
    h.reset('mechanic', { userId, dashboardClient: client });
    const props = await staffPage();
    assert.ok(!props.loadError, props.loadError);
    return props.jobs;
  }
  const [original] = await queue('mechanic-b');
  assert.equal(original.status, 'queued');
  const [available] = await queue('mechanic-a');
  assert.ok((await claim({}, jobForm(available, 'queued'))).message);
  assert.equal(job.assigned_mechanic, 'mechanic-a');
  assert.equal((await queue('mechanic-b')).length, 0);
  assert.ok((await claim({}, jobForm(original, 'queued'))).error);
  assert.equal((await save({}, jobForm(job, 'completed'))).code, 'conflict');
  assert.equal(writes.length, 1);

  for (const stage of ['diagnosing', 'in_progress', 'quality_check', 'completed']) {
    const [current] = await queue('mechanic-a');
    assert.equal(current.updated_at, job.updated_at);
    const form = jobForm(current, stage);
    if (stage === 'diagnosing') form.set('diagnosis', 'Internal inspection');
    if (stage === 'quality_check') form.set('mechanic_notes', 'Private workshop note');
    assert.ok((await save({}, form)).message, stage);
    assert.equal(job.status, stage);
    assert.deepEqual(h.state.invalidations, ['/dashboard/staff']);
    if (stage !== 'completed') assert.equal(job.completed_at, null);
  }
  assert.ok(Number.isFinite(Date.parse(job.started_at)));
  assert.ok(Date.parse(job.completed_at) >= Date.parse(job.started_at));
  assert.equal(job.appointment_id, 'visit-a');
  assert.equal(job.diagnosis, 'Internal inspection');
  assert.equal(job.mechanic_notes, 'Private workshop note');
  assert.equal((await save({}, jobForm(job, 'completed'))).code, 'conflict');
  assert.equal((await save({}, jobForm(job, 'in_progress'))).code, 'conflict');
  assert.equal(writes.length, 5);
  assert.equal(job.status, 'completed');
}

export async function verifyClosedWorkshopJobs(h) {
  for (const status of ['cancelled', 'completed']) {
    const { client, job, writes } = workshopFixture(status);
    h.reset('mechanic', { userId: 'mechanic-a', dashboardClient: client });
    const form = jobForm(job, 'in_progress');
    assert.ok((await h.modules.operations.claimWorkshopJobCardAction({}, form)).error);
    job.assigned_mechanic = 'mechanic-a';
    assert.equal((await h.modules.operations.updateMechanicJobCardAction({}, form)).code, 'conflict');
    assert.equal(writes.length, 0);
    assert.deepEqual(h.state.invalidations, []);
  }
}

export async function verifyPartIssue(h, check) {
  const issue = h.modules.operations.consumeJobCardPartAction;
  function setup(status = 'in_progress', assigned = 'mechanic-a') {
    const { job, client } = workshopFixture(status);
    job.assigned_mechanic = assigned;
    h.reset('mechanic', { userId: 'mechanic-a', dashboardClient: client });
    client.rpc = async (name, params) => {
      h.state.rpcs.push({ name, params: { ...params } });
      return { data: 'usage-a', error: null };
    };
    const form = new FormData();
    form.set('job_card_id', job.id);
    form.set('operation_key', '10000000-0000-4000-8000-000000000001');
    form.set('spare_part_id', 'part-a');
    form.set('quantity', '2');
    form.set('added_by', 'mechanic-b');
    form.set('unit_price', '0');
    return { form, client };
  }

  await check('parts: assigned mechanic uses authenticated identity and leaves pricing to the database', async () => {
    const { form } = setup();
    assert.equal((await issue({}, form)).message, 'Part issued and stock updated.');
    assert.deepEqual(h.state.rpcs, [{
      name: 'record_job_work',
      params: { p_key: form.get('operation_key'), p_job: 'job-a', p_part: 'part-a', p_units: 2, p_actor: 'mechanic-a', p_action: 'issue', p_description: null, p_rate: null },
    }]);
    assert.deepEqual(h.state.invalidations, ['/dashboard/staff']);
  });
  await check('parts: invalid quantities, closed jobs and foreign assignments never reach the RPC', async () => {
    for (const quantity of ['', '0', '-1', '1.5', '101', 'invalid']) {
      const { form } = setup();
      form.set('quantity', quantity);
      assert.ok((await issue({}, form)).error);
      assert.equal(h.state.rpcs.length, 0);
    }
    for (const args of [['completed'], ['cancelled'], ['in_progress', null], ['in_progress', 'mechanic-b']]) {
      const { form } = setup(...args);
      assert.ok((await issue({}, form)).error);
      assert.equal(h.state.rpcs.length, 0);
      assert.deepEqual(h.state.invalidations, []);
    }
  });
  await check('parts: rejected issues suppress database details and never report a stock change', async () => {
    for (const [message, expected] of [
      ['Insufficient spare-part stock', 'Not enough stock is available for this part.'],
      ['private database detail', 'Part could not be issued to this job card.'],
    ]) {
      const { form, client } = setup();
      client.rpc = async () => ({ data: null, error: { message } });
      const result = await issue({}, form);
      assert.equal(result.error, expected);
      assert.equal(result.message, undefined);
      assert.deepEqual(h.state.invalidations, []);
    }
  });
}

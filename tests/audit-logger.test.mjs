import assert from 'node:assert/strict';
import test, { describe, it } from 'node:test';
import { recordAuditEvent } from '../lib/audit/auditLogger.ts';

describe('Audit Logger & Operational Diagnostics Suite (Task BE-10)', () => {
  it('records audit events when Supabase insert succeeds', async () => {
    let capturedTable = null;
    let capturedRow = null;
    const mockClient = {
      from(table) {
        capturedTable = table;
        return {
          async insert(row) {
            capturedRow = row;
            return { data: { id: 'evt-uuid-1' }, error: null };
          },
        };
      },
    };

    const result = await recordAuditEvent(mockClient, {
      actorId: 'usr-123',
      action: 'service.appointment_updated',
      entityType: 'service_appointment',
      entityId: 'appt-456',
      details: { previous_status: 'requested', status: 'confirmed' },
    });

    assert.equal(result.recorded, true);
    assert.equal(result.error, undefined);
    assert.equal(capturedTable, 'owner_audit_events');
    assert.deepEqual(capturedRow, {
      actor_id: 'usr-123',
      action: 'service.appointment_updated',
      entity_type: 'service_appointment',
      entity_id: 'appt-456',
      details: { previous_status: 'requested', status: 'confirmed' },
    });
  });

  it('detects Supabase insert errors without returning raw database messages', async () => {
    const mockClientWithError = {
      from() {
        return {
          async insert() {
            return {
              data: null,
              error: { message: 'sensitive database detail', code: '42501' },
            };
          },
        };
      },
    };

    const result = await recordAuditEvent(mockClientWithError, {
      actorId: 'usr-unauthorized',
      action: 'sales.lead_claimed',
      entityType: 'sales_lead',
      entityId: 'lead-789',
    });

    assert.equal(result.recorded, false);
    assert.equal(result.error, 'Audit event could not be recorded.');
  });

  it('handles unexpected client exceptions without returning exception messages', async () => {
    const brokenClient = {
      from() {
        return {
          async insert() {
            throw new Error('private connection details');
          },
        };
      },
    };

    const result = await recordAuditEvent(brokenClient, {
      actorId: 'usr-999',
      action: 'inventory.updated',
      entityType: 'vehicle_inventory',
      entityId: 'inv-111',
    });

    assert.equal(result.recorded, false);
    assert.equal(result.error, 'Audit event could not be recorded.');
  });

  it('redacts sensitive values recursively before persistence', async () => {
    let capturedRow = null;
    const mockClient = {
      from() {
        return {
          async insert(row) {
            capturedRow = row;
            return { data: { id: 'evt-uuid-2' }, error: null };
          },
        };
      },
    };

    await recordAuditEvent(mockClient, {
      actorId: 'owner-root',
      action: 'user.security_change',
      entityType: 'user_profile',
      entityId: 'usr-target',
      details: {
        username: 'service_advisor_1',
        new_password: 'PlainSecretPassword123!',
        jwt_token: 'private-token',
        secret_api_key: 'private-key',
        role: 'service_advisor',
        credentials: {
          refresh_token: 'nested-token',
          display: 'safe',
        },
      },
    });

    assert.ok(capturedRow);
    assert.equal(capturedRow.details.username, 'service_advisor_1');
    assert.equal(capturedRow.details.role, 'service_advisor');
    assert.equal(capturedRow.details.new_password, '[REDACTED]');
    assert.equal(capturedRow.details.jwt_token, '[REDACTED]');
    assert.equal(capturedRow.details.secret_api_key, '[REDACTED]');
    assert.equal(capturedRow.details.credentials.refresh_token, '[REDACTED]');
    assert.equal(capturedRow.details.credentials.display, 'safe');
  });
});

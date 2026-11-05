import type { SupabaseClient } from '@supabase/supabase-js';

export interface AuditEventParams {
  actorId: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
}

export interface AuditLogResult {
  recorded: boolean;
  error?: string;
}

const REDACTED = '[REDACTED]';
const SENSITIVE_KEY = /password|token|secret|key|authorization|cookie/i;

function sanitizeAuditValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sanitizeAuditValue);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, nested]) => [
        key,
        SENSITIVE_KEY.test(key) ? REDACTED : sanitizeAuditValue(nested),
      ])
    );
  }
  return value;
}

/**
 * Centralized non-blocking audit logging.
 * Sensitive values are redacted recursively, and diagnostics never log raw error messages.
 */
export async function recordAuditEvent(
  client: SupabaseClient | any,
  params: AuditEventParams
): Promise<AuditLogResult> {
  const { actorId, action, entityType, entityId, details = {} } = params;
  const sanitizedDetails = sanitizeAuditValue(details) as Record<string, unknown>;

  try {
    const { error } = await client.from('owner_audit_events').insert({
      actor_id: actorId,
      action,
      entity_type: entityType,
      entity_id: entityId ?? null,
      details: sanitizedDetails,
    });

    if (error) {
      console.error('AUDIT_WRITE_ERROR', {
        action,
        entityType,
        dbCode: typeof error.code === 'string' ? error.code : 'UNKNOWN',
      });
      return { recorded: false, error: 'Audit event could not be recorded.' };
    }

    return { recorded: true };
  } catch (error) {
    console.error('AUDIT_WRITE_EXCEPTION', {
      action,
      entityType,
      errorType: error instanceof Error ? error.name : 'UNKNOWN',
    });
    return { recorded: false, error: 'Audit event could not be recorded.' };
  }
}

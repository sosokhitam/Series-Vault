import { supabaseAdmin } from './supabase.js';

type AuditInput = {
  actorId?: string | null;
  action: string;
  entity?: string;
  entityId?: string;
  ip?: string;
  userAgent?: string;
  metadata?: Record<string, unknown>;
};

export async function writeAudit(input: AuditInput) {
  try {
    const { error } = await supabaseAdmin.from('audit_log').insert({
      actor_id: input.actorId ?? null,
      action: input.action,
      entity: input.entity ?? null,
      entity_id: input.entityId ?? null,
      ip: input.ip ?? null,
      user_agent: input.userAgent ?? null,
      metadata: input.metadata ?? {}
    });

    if (error) {
      console.error(`Audit log failed (${input.action}): ${error.message}`);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'unknown error';
    console.error(`Audit log failed (${input.action}): ${message}`);
  }
}

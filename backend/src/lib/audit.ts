import { pool } from './db.js';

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
    await pool.query(
      `insert into public.audit_logs
        (actor_id, action, entity, entity_id, ip, user_agent, metadata)
       values ($1, $2, $3, $4, $5, $6, $7)`,
      [
        input.actorId ?? null,
        input.action,
        input.entity ?? null,
        input.entityId ?? null,
        input.ip ?? null,
        input.userAgent ?? null,
        input.metadata ?? {}
      ]
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'unknown error';
    console.error(`Audit log failed (${input.action}): ${message}`);
  }
}

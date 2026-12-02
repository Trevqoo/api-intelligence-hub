import crypto from 'node:crypto';
import {
  classifyApiEvent,
  normalizeEndpointTemplate,
  type ClassificationRuleInput,
  type OperationCategory,
} from '@/lib/classification/classifier';

const SENSITIVE_PARAM_REGEX =
  /([?&](?:api[_-]?key|token|access[_-]?token|refresh[_-]?token|secret|password|passwd|auth|authorization|jwt|session|key|signature)=)([^&#]*)/gi;

const SENSITIVE_KEY_REGEX =
  /(authorization|cookie|set-cookie|api[_-]?key|token|secret|password|passwd|private[_-]?key|credential|jwt|bearer)/i;

const BEARER_REGEX = /\b(Bearer|Basic)\s+[A-Za-z0-9\-._~+/]+=*/gi;

export interface RawEventInput {
  externalEventId?: string | null;
  timestamp?: string | number | Date | null;
  occurredAt?: string | number | Date | null;
  method?: string | null;
  httpMethod?: string | null;
  path?: string | null;
  endpoint?: string | null;
  url?: string | null;
  status?: number | string | null;
  httpStatus?: number | string | null;
  durationMs?: number | string | null;
  responseDurationMs?: number | string | null;
  responseBytes?: number | string | null;
  responseSizeBytes?: number | string | null;
  consumerId?: string | null;
  apiConsumerId?: string | null;
  consumerName?: string | null;
  sellerId?: string | null;
  sellerName?: string | null;
  integrationId?: string | null;
  source?: string | null;
  environment?: string | null;
  correlationId?: string | null;
  metadata?: Record<string, unknown> | null;
}

export interface NormalizedApiEvent {
  eventHash: string;
  externalEventId: string | null;
  occurredAt: Date;
  httpMethod: string;
  endpointTemplate: string;
  rawPathRedacted: string;
  operationCategory: OperationCategory;
  classificationConfidence: 'deterministic' | 'unclassified';
  httpStatus: number;
  responseDurationMs: number;
  responseSizeBytes: number;
  externalConsumerId: string | null;
  consumerName: string | null;
  externalSellerId: string | null;
  sellerName: string | null;
  integrationHint: string | null;
  source: string;
  environment: string;
  correlationId: string | null;
  metadata: Record<string, unknown>;
}

export function redactStringSecrets(input: string): string {
  return input
    .replace(SENSITIVE_PARAM_REGEX, '$1[REDACTED]')
    .replace(BEARER_REGEX, '$1 [REDACTED]');
}

export function redactMetadata(obj: unknown, depth = 0): Record<string, unknown> {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj) || depth > 5) {
    return {};
  }
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    if (SENSITIVE_KEY_REGEX.test(k)) {
      clean[k] = '[REDACTED]';
    } else if (typeof v === 'string') {
      clean[k] = redactStringSecrets(v).slice(0, 500);
    } else if (v && typeof v === 'object' && !Array.isArray(v)) {
      clean[k] = redactMetadata(v, depth + 1);
    } else if (typeof v === 'number' || typeof v === 'boolean' || v === null) {
      clean[k] = v;
    }
  }
  return clean;
}

function extractRawPath(input: RawEventInput): string | null {
  const candidate = input.path || input.endpoint || input.url;
  if (!candidate || typeof candidate !== 'string') return null;
  const trimmed = candidate.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const u = new URL(trimmed);
      return `${u.pathname}${u.search}`;
    } catch {
      return trimmed;
    }
  }
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

export function normalizeRawEvent(
  organizationId: string,
  raw: RawEventInput,
  defaultSource: string,
  customRules?: ClassificationRuleInput[]
): { ok: true; event: NormalizedApiEvent } | { ok: false; error: string } {
  const tsRaw = raw.timestamp ?? raw.occurredAt;
  if (!tsRaw) {
    return { ok: false, error: 'Missing required timestamp field' };
  }
  const occurredAt = tsRaw instanceof Date ? tsRaw : new Date(tsRaw);
  if (Number.isNaN(occurredAt.getTime())) {
    return { ok: false, error: `Invalid timestamp: ${String(tsRaw)}` };
  }

  const method = String(raw.method || raw.httpMethod || '').trim().toUpperCase();
  if (!/^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)$/.test(method)) {
    return { ok: false, error: `Unsupported HTTP method: ${method || '(empty)'}` };
  }

  const rawPath = extractRawPath(raw);
  if (!rawPath) {
    return { ok: false, error: 'Missing required path/endpoint field' };
  }

  const statusNum = Number(raw.status ?? raw.httpStatus);
  if (!Number.isInteger(statusNum) || statusNum < 100 || statusNum > 599) {
    return { ok: false, error: `Invalid HTTP status code: ${String(raw.status ?? raw.httpStatus)}` };
  }

  const durationNum = Math.max(0, Math.round(Number(raw.durationMs ?? raw.responseDurationMs ?? 0) || 0));
  const bytesNum = Math.max(0, Math.round(Number(raw.responseBytes ?? raw.responseSizeBytes ?? 0) || 0));

  const rawPathRedacted = redactStringSecrets(rawPath).slice(0, 600);
  const endpointTemplate = normalizeEndpointTemplate(rawPathRedacted);
  const classification = classifyApiEvent({
    httpMethod: method,
    endpointTemplate,
    customRules,
  });

  const externalEventId = raw.externalEventId ? String(raw.externalEventId).trim().slice(0, 128) : null;
  const externalConsumerId = (raw.consumerId || raw.apiConsumerId)
    ? String(raw.consumerId || raw.apiConsumerId).trim().slice(0, 128)
    : null;
  const externalSellerId = raw.sellerId ? String(raw.sellerId).trim().slice(0, 128) : null;
  const correlationId = raw.correlationId ? String(raw.correlationId).trim().slice(0, 128) : null;

  const dedupeMaterial = [
    organizationId,
    externalEventId || '',
    occurredAt.toISOString(),
    method,
    rawPathRedacted,
    String(statusNum),
    externalConsumerId || '',
    externalSellerId || '',
    correlationId || '',
  ].join('|');

  const eventHash = crypto.createHash('sha256').update(dedupeMaterial).digest('hex');

  return {
    ok: true,
    event: {
      eventHash,
      externalEventId,
      occurredAt,
      httpMethod: method,
      endpointTemplate,
      rawPathRedacted,
      operationCategory: classification.category,
      classificationConfidence: classification.confidence,
      httpStatus: statusNum,
      responseDurationMs: durationNum,
      responseSizeBytes: bytesNum,
      externalConsumerId,
      consumerName: raw.consumerName ? String(raw.consumerName).trim().slice(0, 120) : null,
      externalSellerId,
      sellerName: raw.sellerName ? String(raw.sellerName).trim().slice(0, 120) : null,
      integrationHint: raw.integrationId ? String(raw.integrationId).trim().slice(0, 120) : null,
      source: (raw.source ? String(raw.source).trim() : defaultSource).slice(0, 60),
      environment: (raw.environment ? String(raw.environment).trim() : 'production').slice(0, 40),
      correlationId,
      metadata: redactMetadata(raw.metadata),
    },
  };
}

export function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  fields.push(cur.trim());
  return fields;
}

export function parseRawPayloadText(
  format: 'csv' | 'json' | 'jsonl',
  text: string
): { rows: RawEventInput[]; parseErrors: string[] } {
  const trimmed = text.trim();
  if (!trimmed) return { rows: [], parseErrors: ['Empty file content'] };

  if (format === 'json') {
    try {
      const parsed = JSON.parse(trimmed);
      const arr = Array.isArray(parsed) ? parsed : Array.isArray(parsed.events) ? parsed.events : [parsed];
      return { rows: arr as RawEventInput[], parseErrors: [] };
    } catch (err) {
      return { rows: [], parseErrors: [`JSON parse error: ${err instanceof Error ? err.message : 'invalid JSON'}`] };
    }
  }

  if (format === 'jsonl') {
    const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
    const rows: RawEventInput[] = [];
    const parseErrors: string[] = [];
    lines.forEach((line, idx) => {
      try {
        rows.push(JSON.parse(line) as RawEventInput);
      } catch {
        parseErrors.push(`Line ${idx + 1}: invalid JSON object`);
      }
    });
    return { rows, parseErrors };
  }

  // CSV
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return { rows: [], parseErrors: ['CSV must include a header row and at least one data row'] };
  }
  const headers = parseCsvLine(lines[0]).map((h) => h.trim());
  const rows: RawEventInput[] = [];
  for (let i = 1; i < lines.length; i++) {
    const vals = parseCsvLine(lines[i]);
    const record: Record<string, string> = {};
    headers.forEach((h, colIdx) => {
      record[h] = vals[colIdx] ?? '';
    });
    rows.push(record as unknown as RawEventInput);
  }
  return { rows, parseErrors: [] };
}

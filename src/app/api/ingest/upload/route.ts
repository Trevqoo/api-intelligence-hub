import { NextRequest, NextResponse } from 'next/server';
import { recordAuditEvent, requireOrgAccess } from '@/lib/auth/session';
import { parseRawPayloadText } from '@/lib/ingestion/normalizer';
import { ingestRawEventsBatch } from '@/lib/ingestion/pipeline';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB safety limit
const MAX_ROWS_PER_BATCH = 5000;

export async function POST(req: NextRequest) {
  const access = await requireOrgAccess('ingestion:write');
  if (!access.ok) return access.response;

  try {
    const contentType = req.headers.get('content-type') || '';
    let format: 'csv' | 'json' | 'jsonl' = 'json';
    let text = '';
    let filename = 'manual-import';

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file');
      if (!file || !(file instanceof File)) {
        return NextResponse.json({ error: 'Missing file upload' }, { status: 400 });
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        return NextResponse.json({ error: 'File exceeds 5 MB upload limit' }, { status: 413 });
      }
      filename = file.name.slice(0, 120);
      const lower = filename.toLowerCase();
      if (lower.endsWith('.csv')) format = 'csv';
      else if (lower.endsWith('.jsonl') || lower.endsWith('.ndjson')) format = 'jsonl';
      else if (lower.endsWith('.json')) format = 'json';
      else {
        return NextResponse.json(
          { error: 'Unsupported file extension. Allowed formats: .csv, .json, .jsonl' },
          { status: 400 }
        );
      }
      text = await file.text();
    } else {
      const body = await req.json().catch(() => null);
      if (!body || typeof body.content !== 'string') {
        return NextResponse.json({ error: 'Missing upload content' }, { status: 400 });
      }
      if (Buffer.byteLength(body.content, 'utf8') > MAX_UPLOAD_BYTES) {
        return NextResponse.json({ error: 'Payload exceeds 5 MB upload limit' }, { status: 413 });
      }
      format = body.format === 'csv' || body.format === 'jsonl' ? body.format : 'json';
      filename = typeof body.filename === 'string' ? body.filename.slice(0, 120) : `pasted.${format}`;
      text = body.content;
    }

    const parsed = parseRawPayloadText(format, text);
    if (parsed.rows.length === 0) {
      return NextResponse.json(
        { error: parsed.parseErrors[0] || 'No valid event rows found in uploaded file.' },
        { status: 400 }
      );
    }

    const limitedRows = parsed.rows.slice(0, MAX_ROWS_PER_BATCH);
    const result = await ingestRawEventsBatch({
      organizationId: access.organizationId,
      sourceType: `${format}_upload`,
      filename,
      createdByUserId: access.ctx.user.id,
      rawRows: limitedRows,
      runAnomalyScan: true,
    });

    await recordAuditEvent({
      organizationId: access.organizationId,
      actorUserId: access.ctx.user.id,
      action: 'ingestion.file_uploaded',
      targetType: 'ingestion_job',
      targetId: result.jobId,
      metadata: {
        filename,
        format,
        acceptedRows: result.acceptedRows,
        duplicateRows: result.duplicateRows,
        rejectedRows: result.rejectedRows,
      },
    });

    return NextResponse.json(
      {
        ...result,
        parseWarnings: parsed.parseErrors,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Ingestion failed' },
      { status: 500 }
    );
  }
}

import { NextResponse } from 'next/server';
import { getPool } from '@/db/client';

export async function GET() {
  try {
    const pool = getPool();
    const res = await pool.query('SELECT NOW() AS server_time');
    return NextResponse.json({
      status: 'ok',
      service: 'api-intelligence-hub',
      database: 'connected',
      serverTime: res.rows[0]?.server_time,
    });
  } catch (err) {
    return NextResponse.json(
      {
        status: 'error',
        service: 'api-intelligence-hub',
        database: 'disconnected',
        error: err instanceof Error ? err.message : 'Database connection failed',
      },
      { status: 503 }
    );
  }
}

import { NextResponse } from 'next/server';
import pool from '@/app/lib/database';
import type { RowDataPacket } from 'mysql2/promise';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  try {
    const [aziende] = await pool.execute<RowDataPacket[]>(
      'SELECT id, codice, descrizione FROM aziende ORDER BY codice ASC'
    );

    return NextResponse.json({
      success: true,
      data: aziende,
    });
  } catch (error: any) {
    console.error('Aziende list error:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

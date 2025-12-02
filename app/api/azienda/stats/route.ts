import { NextResponse } from 'next/server';
import pool from '@/app/lib/database';
import type { RowDataPacket } from 'mysql2/promise';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  try {
    // Count clienti
    const [clientiResult] = await pool.execute<RowDataPacket[]>(
      'SELECT COUNT(*) as count FROM clienti'
    );

    // Count importazioni
    const [importazioniResult] = await pool.execute<RowDataPacket[]>(
      'SELECT COUNT(*) as count FROM csvimporttesta'
    );

    // Count righe totali
    const [righeResult] = await pool.execute<RowDataPacket[]>(
      'SELECT COUNT(*) as count FROM csvimportrighe'
    );

    return NextResponse.json({
      success: true,
      stats: {
        totalClienti: clientiResult[0].count,
        totalImportazioni: importazioniResult[0].count,
        totalRighe: righeResult[0].count,
      },
    });
  } catch (error: any) {
    console.error('Stats error:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

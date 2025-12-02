import { NextRequest, NextResponse } from 'next/server';
import pool from '@/app/lib/database';
import type { ResultSetHeader } from 'mysql2/promise';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const id = parseInt(params.id);

    if (isNaN(id)) {
      return NextResponse.json(
        { success: false, error: 'ID non valido' },
        { status: 400 }
      );
    }

    console.log(`🗑️ Eliminazione associazione ID: ${id}`);

    const [result] = await pool.execute<ResultSetHeader>(
      'DELETE FROM associazioneaziende WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { success: false, error: 'Associazione non trovata' },
        { status: 404 }
      );
    }

    console.log(`✅ Associazione ${id} eliminata con successo`);

    return NextResponse.json({
      success: true,
      message: 'Associazione eliminata con successo',
    });
  } catch (error: any) {
    console.error('❌ Errore eliminazione associazione:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Errore durante l\'eliminazione' },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import pool from '@/app/lib/database';
import type { ResultSetHeader } from 'mysql2/promise';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const { id } = params;

    const body = await request.json();
    const { percentuale, daData, aData } = body;

    console.log('✅ Received PUT request:', { id, percentuale, daData, aData });

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'ID mancante' },
        { status: 400 }
      );
    }

    if (percentuale === undefined || percentuale < 0 || percentuale > 100) {
      return NextResponse.json(
        { success: false, error: 'Percentuale non valida (deve essere tra 0 e 100)' },
        { status: 400 }
      );
    }

    // Valida date se presenti
    if (daData && aData) {
      const da = new Date(daData);
      const a = new Date(aData);
      if (da > a) {
        return NextResponse.json(
          { success: false, error: 'La data "Da" deve essere precedente alla data "A"' },
          { status: 400 }
        );
      }
    }

    console.log(`📝 Aggiornamento associazione ID ${id}`);

    const [result] = await pool.execute<ResultSetHeader>(
      `UPDATE associazioneaziende 
       SET percentuale = ?, daData = ?, aData = ? 
       WHERE id = ?`,
      [percentuale, daData || null, aData || null, id]
    );

    console.log(`✅ Affected rows: ${result.affectedRows}`);

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { success: false, error: 'Associazione non trovata' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Associazione aggiornata con successo',
      data: {
        id: parseInt(id),
        nuova_percentuale: percentuale,
        daData,
        aData,
      },
    });

  } catch (error: any) {
    console.error('❌ Update associazione error:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

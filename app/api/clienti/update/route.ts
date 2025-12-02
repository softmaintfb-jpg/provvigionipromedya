import { NextRequest, NextResponse } from 'next/server';
import pool from '@/app/lib/database';
import type { ResultSetHeader } from 'mysql2/promise';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, descrizione } = body;

    if (!id || !descrizione) {
      return NextResponse.json(
        { success: false, error: 'ID e descrizione sono obbligatori' },
        { status: 400 }
      );
    }

    const [result] = await pool.execute<ResultSetHeader>(
      'UPDATE clienti SET descrizione = ? WHERE id = ?',
      [descrizione, id]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { success: false, error: 'Cliente non trovato' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Descrizione cliente aggiornata con successo',
    });
  } catch (error: any) {
    console.error('Errore aggiornamento cliente:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Errore durante l\'aggiornamento' },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import pool from '@/app/lib/database';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const connection = await pool.getConnection();

  try {
    const body = await request.json();
    const { codicecliente, id_azienda, proprietario, servizio } = body;

    console.log('📥 Add associazione request:', { codicecliente, id_azienda, proprietario, servizio });

    if (!codicecliente || !id_azienda) {
      return NextResponse.json(
        { success: false, error: 'Codice cliente e ID azienda obbligatori' },
        { status: 400 }
      );
    }

    await connection.beginTransaction();

    // Verifica che il cliente esista
    const [clienteExists] = await connection.execute<RowDataPacket[]>(
      'SELECT id FROM clienti WHERE codice = ?',
      [codicecliente]
    );

    if (clienteExists.length === 0) {
      await connection.rollback();
      return NextResponse.json(
        { success: false, error: 'Cliente non trovato' },
        { status: 404 }
      );
    }

    // Verifica che l'azienda esista
    const [aziendaExists] = await connection.execute<RowDataPacket[]>(
      'SELECT id FROM aziende WHERE id = ?',
      [id_azienda]
    );

    if (aziendaExists.length === 0) {
      await connection.rollback();
      return NextResponse.json(
        { success: false, error: 'Azienda non trovata' },
        { status: 404 }
      );
    }

    // Verifica che non esista già la stessa associazione
    const [existingAssoc] = await connection.execute<RowDataPacket[]>(
      'SELECT id FROM associazioneaziende WHERE codicecliente = ? AND ((proprietario = 1 AND id_p = ?) OR (proprietario = 0 AND id_s = ?))',
      [codicecliente, id_azienda, id_azienda]
    );

    if (existingAssoc.length > 0) {
      await connection.rollback();
      return NextResponse.json(
        { success: false, error: 'Questa associazione esiste già per questo cliente' },
        { status: 400 }
      );
    }

    // Determina id_p e id_s in base al flag proprietario
    const id_p = proprietario ? id_azienda : null;
    const id_s = proprietario ? null : id_azienda;

    // Inserisci nuova associazione con percentuale = 0
    const [result] = await connection.execute<ResultSetHeader>(
      'INSERT INTO associazioneaziende (codicecliente, id_p, id_s, percentuale, proprietario, servizio) VALUES (?, ?, ?, ?, ?, ?)',
      [codicecliente, id_p, id_s, 0, proprietario ? 1 : 0, servizio ? 1 : 0]
    );

    await connection.commit();

    console.log('✅ Associazione creata con successo:', result.insertId);

    return NextResponse.json({
      success: true,
      message: 'Associazione aggiunta con successo',
      data: {
        id: result.insertId,
        codicecliente,
        id_azienda,
        percentuale: 0,
        proprietario: proprietario ? 1 : 0,
        servizio: servizio ? 1 : 0,
      },
    });

  } catch (error: any) {
    await connection.rollback();
    console.error('❌ Add associazione error:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  } finally {
    connection.release();
  }
}

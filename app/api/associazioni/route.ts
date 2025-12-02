import { NextRequest, NextResponse } from 'next/server';
import pool from '@/app/lib/database';
import type { RowDataPacket, ResultSetHeader } from 'mysql2/promise';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  try {
    const query = `
      SELECT 
        a.*,
        ap.codice as codice_principale,
        ap.descrizione as desc_principale,
        as2.codice as codice_secondaria,
        as2.descrizione as desc_secondaria
      FROM associazioneaziende a
      LEFT JOIN aziende ap ON a.id_p = ap.id
      LEFT JOIN aziende as2 ON a.id_s = as2.id
      ORDER BY ap.codice, as2.codice
    `;

    const [associazioni] = await pool.execute<RowDataPacket[]>(query);

    return NextResponse.json({ success: true, data: associazioni });
  } catch (error: any) {
    console.error('Associazioni API error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id_p, id_s, percentuale, proprietario, servizio } = body;

    if (!id_p || !id_s || percentuale === undefined) {
      return NextResponse.json(
        { success: false, error: 'id_p, id_s e percentuale obbligatori' },
        { status: 400 }
      );
    }

    const [result] = await pool.execute<ResultSetHeader>(
      'INSERT INTO associazioneaziende (id_p, id_s, percentuale, proprietario, servizio) VALUES (?, ?, ?, ?, ?)',
      [id_p, id_s, percentuale, proprietario || 0, servizio || 0]
    );

    return NextResponse.json({
      success: true,
      data: { id: result.insertId },
    });
  } catch (error: any) {
    console.error('Create associazione error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ success: false, error: 'ID mancante' }, { status: 400 });
    }

    await pool.execute('DELETE FROM associazioneaziende WHERE id = ?', [id]);

    return NextResponse.json({ success: true, message: 'Associazione eliminata' });
  } catch (error: any) {
    console.error('Delete associazione error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

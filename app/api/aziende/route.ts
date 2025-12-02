import { NextRequest, NextResponse } from 'next/server';
import pool from '@/app/lib/database';
import type { RowDataPacket, ResultSetHeader } from 'mysql2/promise';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '50');
    const search = searchParams.get('search') || '';

    const offset = (page - 1) * pageSize;

    let query = 'SELECT * FROM aziende';
    let countQuery = 'SELECT COUNT(*) as total FROM aziende';
    const params: any[] = [];
    const countParams: any[] = [];

    if (search) {
      query += ' WHERE codice LIKE ? OR descrizione LIKE ?';
      countQuery += ' WHERE codice LIKE ? OR descrizione LIKE ?';
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam);
      countParams.push(searchParam, searchParam);
    }

    query += ' ORDER BY id ASC LIMIT ? OFFSET ?';
    params.push(pageSize, offset);

    const [aziende] = await pool.execute<RowDataPacket[]>(query, params);
    const [countResult] = await pool.execute<RowDataPacket[]>(countQuery, countParams);
    const total = countResult[0].total;

    return NextResponse.json({
      success: true,
      data: aziende,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error: any) {
    console.error('Aziende API error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { codice, descrizione } = body;

    if (!codice || !descrizione) {
      return NextResponse.json(
        { success: false, error: 'Codice e descrizione obbligatori' },
        { status: 400 }
      );
    }

    const [result] = await pool.execute<ResultSetHeader>(
      'INSERT INTO aziende (codice, descrizione) VALUES (?, ?)',
      [codice, descrizione]
    );

    return NextResponse.json({
      success: true,
      data: { id: result.insertId, codice, descrizione },
    });
  } catch (error: any) {
    console.error('Create azienda error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, codice, descrizione } = body;

    if (!id || !codice || !descrizione) {
      return NextResponse.json(
        { success: false, error: 'ID, codice e descrizione obbligatori' },
        { status: 400 }
      );
    }

    await pool.execute(
      'UPDATE aziende SET codice = ?, descrizione = ? WHERE id = ?',
      [codice, descrizione, id]
    );

    return NextResponse.json({ success: true, message: 'Azienda aggiornata' });
  } catch (error: any) {
    console.error('Update azienda error:', error);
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

    await pool.execute('DELETE FROM aziende WHERE id = ?', [id]);

    return NextResponse.json({ success: true, message: 'Azienda eliminata' });
  } catch (error: any) {
    console.error('Delete azienda error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

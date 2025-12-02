import { NextRequest, NextResponse } from 'next/server';
import pool from '@/app/lib/database';
import type { RowDataPacket } from 'mysql2/promise';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '50');
    const search = searchParams.get('search') || '';

    const offset = (page - 1) * pageSize;

    // Query principale per clienti
    let query = 'SELECT * FROM clienti';
    let countQuery = 'SELECT COUNT(*) as total FROM clienti';
    const params: any[] = [];
    const countParams: any[] = [];

    // Filtro ricerca
    if (search) {
      query += ' WHERE codice LIKE ? OR descrizione LIKE ?';
      countQuery += ' WHERE codice LIKE ? OR descrizione LIKE ?';
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam);
      countParams.push(searchParam, searchParam);
    }

    // Ordinamento e paginazione
    query += ' ORDER BY codice ASC LIMIT ? OFFSET ?';
    params.push(pageSize, offset);

    // Esegui query clienti
    const [clienti] = await pool.execute<RowDataPacket[]>(query, params);
    const [countResult] = await pool.execute<RowDataPacket[]>(countQuery, countParams);
    const total = countResult[0].total;

    // Per ogni cliente, recupera le associazioni CON LE DATE
    const clientiConAssociazioni = await Promise.all(
      clienti.map(async (cliente) => {
        const [associazioni] = await pool.execute<RowDataPacket[]>(`
          SELECT 
            aa.id,
            aa.id_p,
            aa.percentuale,
            aa.proprietario,
            aa.servizio,
            aa.daData,
            aa.aData,
            a.codice AS codice_azienda,
            a.descrizione AS desc_azienda
          FROM associazioneaziende aa
          LEFT JOIN aziende a ON (
            (aa.servizio = 1 AND aa.id_s = a.id) OR 
            (aa.proprietario = 1 AND aa.id_p = a.id)
          )
          WHERE aa.codiceCliente = ?
          ORDER BY aa.daData DESC, aa.id DESC
        `, [cliente.codice]);

        return {
          ...cliente,
          associazioni: associazioni || [],
        };
      })
    );

    return NextResponse.json({
      success: true,
      data: clientiConAssociazioni,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error: any) {
    console.error('Clienti API error:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'ID cliente mancante' },
        { status: 400 }
      );
    }

    await pool.execute('DELETE FROM clienti WHERE id = ?', [id]);

    return NextResponse.json({
      success: true,
      message: 'Cliente eliminato con successo',
    });
  } catch (error: any) {
    console.error('Delete cliente error:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

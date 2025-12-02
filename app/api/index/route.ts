import { NextResponse } from 'next/server';
import pool from '@/app/lib/database';
import type { RowDataPacket } from 'mysql2/promise';

export async function GET() {
  try {
    // Query per contare i clienti totali
    const [clientiResult] = await pool.execute<RowDataPacket[]>(
      'SELECT COUNT(*) as count FROM clienti'
    );
    const totalClienti = clientiResult[0]?.count || 0;

    // Query per contare le aziende totali
    const [aziendeResult] = await pool.execute<RowDataPacket[]>(
      'SELECT COUNT(*) as count FROM aziende'
    );
    const totalAziende = aziendeResult[0]?.count || 0;

    // Query per contare le importazioni del mese corrente
    const [importazioniResult] = await pool.execute<RowDataPacket[]>(`
      SELECT COUNT(*) as count 
      FROM csvimporttesta 
      WHERE MONTH(dataINS) = MONTH(CURRENT_DATE()) 
      AND YEAR(dataINS) = YEAR(CURRENT_DATE())
    `);
    const importazioniMese = importazioniResult[0]?.count || 0;

    // Query per ottenere la data dell'ultima importazione
    const [ultimaImportResult] = await pool.execute<RowDataPacket[]>(`
      SELECT DATE_FORMAT(dataINS, '%d/%m/%Y') as data
      FROM csvimporttesta 
      ORDER BY dataINS DESC 
      LIMIT 1
    `);
    const ultimaImportazione = ultimaImportResult[0]?.data || null;

    // Query per attività recenti
    const [attivitaResult] = await pool.execute<RowDataPacket[]>(`
      SELECT 
        t.id,
        t.dataINS,
        COUNT(r.id) as righe_importate
        FROM csvimporttesta t
      LEFT JOIN csvimportrighe r ON r.id_testa = t.id
      WHERE t.confermato = 1
      GROUP BY t.id, t.dataINS
      ORDER BY t.dataINS DESC
      LIMIT 5
    `);

    return NextResponse.json({
      success: true,
      totalClienti,
      totalAziende,
      importazioniMese,
      ultimaImportazione,
      attivitaRecenti: attivitaResult || []
    });

  } catch (error) {
    console.error('Errore nel recupero delle statistiche:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Errore nel recupero delle statistiche',
        totalClienti: 0,
        totalAziende: 0,
        importazioniMese: 0,
        ultimaImportazione: null,
        attivitaRecenti: []
      },
      { status: 500 }
    );
  }
}
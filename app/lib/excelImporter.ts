import * as XLSX from 'xlsx';
import pool from './database';
import type { ResultSetHeader, RowDataPacket, PoolConnection } from 'mysql2/promise';

interface ClienteImportResult {
  success: boolean;
  stats?: {
    total_rows: number;
    new_clients: number;
    updated_clients: number;
    failed_rows: number;
    skipped_rows: number;
    errors: Array<{ row: number; message: string }>;
  };
  error?: string;
}

export async function importClientiFromExcel(buffer: Buffer): Promise<ClienteImportResult> {
  let connection: PoolConnection | null = null;

  const stats = {
    total_rows: 0,
    new_clients: 0,
    updated_clients: 0,
    failed_rows: 0,
    skipped_rows: 0,
    errors: [] as Array<{ row: number; message: string }>,
  };

  try {
    // Test connessione prima di iniziare
    connection = await pool.getConnection();
    console.log('✓ Connessione database acquisita');

    await connection.beginTransaction();
    console.log('✓ Transazione avviata');

    // Parse Excel
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const firstSheet = workbook.Sheets[workbook.SheetNames[1]];
    
    // Converti il foglio in array, mantenendo tutte le righe
    const data = XLSX.utils.sheet_to_json(firstSheet, { 
      header: 1,
      defval: '', // Valore default per celle vuote
      raw: false, // Converti tutto in stringhe
    }) as any[][];

    console.log(`📊 Righe totali nel file Excel: ${data.length}`);

    // Skip header row (prima riga)
    const rows = data.slice(1);
    
    console.log(`📝 Righe da processare (escluso header): ${rows.length}`);

    // Process each row
    for (let i = 0; i < rows.length; i++) {
      const rowNumber = i + 2; // +2 perché Excel parte da 1 e saltiamo header
      const row = rows[i];

      try {
        // Estrai codice e descrizione dalle colonne corrette
        // Colonna B (indice 1) = Codice Cliente
        // Colonna C (indice 2) = Descrizione
        const agenzia = (row[0] || '').toString().trim(); 
        const codice = (row[1] || '').toString().trim();
        const descrizione = (row[2] || '').toString().trim();

        // Validazione
        if (!codice) {
          // Salta righe vuote silenziosamente
          stats.skipped_rows++;
          console.log(`⊘ Riga ${rowNumber}: saltata (codice vuoto)`);
          continue;
        }
        if (codice == 'TOTALI' || codice.toString().includes('TOTALI')) {
          // Salta righe vuote silenziosamente
          stats.skipped_rows++;
          console.log(`⊘ Riga ${rowNumber}: saltata (codice TOTALI)`);
          continue;
        }

        console.log(`📝 Riga ${rowNumber}: Codice="${codice}", Desc="${descrizione}"`);

        // Verifica se cliente esiste
        const [existing] = await connection.execute<RowDataPacket[]>(
          'SELECT id FROM clienti WHERE codice = ?',
          [codice]
        );

        if (existing.length > 0) {
          // Cliente esiste - aggiorna descrizione
          await connection.execute(
            'UPDATE clienti SET descrizione = ? WHERE codice = ?',
            [descrizione, codice]
          );
          stats.updated_clients++;
          console.log(`✓ Cliente ${codice} aggiornato`);
        } else {
          // Nuovo cliente - inserisci
          await connection.execute<ResultSetHeader>(
            'INSERT INTO clienti (codice, descrizione) VALUES (LPAD(?, 7, \'0\'), ?)',
            [codice, descrizione]
          );
          stats.new_clients++;
          console.log(`✓ Cliente ${codice} creato`);
        }

        const [existing2] = await connection.execute<RowDataPacket[]>(
          'SELECT id FROM associazioneaziende WHERE codicecliente = ? and proprietario = 1',
          [codice]
        );

      // Recupera l'ID dell'azienda dal codice agenzia
      const [agenziaRows] = await connection.execute<RowDataPacket[]>(
        'SELECT id FROM aziende WHERE codice = ? LIMIT 1',
        [agenzia]
      );
      const agenziaId = agenziaRows.length > 0 ? agenziaRows[0].id : null;
        console.log(`Verifica relazione associazioneaziende per cliente ${codice}: trovati ${existing2.length} record`);
        if(existing2.length > 0)
        {
          await connection.execute(
            'UPDATE associazioneaziende SET id_p = ? WHERE codicecliente = ? and proprietario = 1',
            [agenziaId, codice]
          );
          console.log(`✓ Relazione Cliente ${codice} aggiornato`);
        }
        else
        {
          await connection.execute<ResultSetHeader>(
            'INSERT INTO associazioneaziende (id_p, codicecliente, percentuale, proprietario) VALUES (?, ?, ?, ?)',
            [agenziaId, codice, 100, 1]
          );
          console.log(`✓ Relazione Cliente ${codice} creato`);
        }

      } catch (error: any) {
        stats.failed_rows++;
        const errorMsg = error.message || 'Errore sconosciuto';
        stats.errors.push({
          row: rowNumber,
          message: errorMsg,
        });
        console.error(`✗ Errore riga ${rowNumber}:`, errorMsg);
      }
    }

    stats.total_rows = rows.length;

    await connection.commit();
    console.log('✓ Transazione completata con successo');
    console.log(`📊 Riepilogo: ${stats.new_clients} nuovi, ${stats.updated_clients} aggiornati, ${stats.skipped_rows} saltati, ${stats.failed_rows} errori`);

    return {
      success: true,
      stats,
    };
  } catch (error: any) {
    console.error('✗ Errore importazione:', error);

    if (connection) {
      try {
        await connection.rollback();
        console.log('↩ Rollback eseguito');
      } catch (rollbackError) {
        console.error('✗ Errore durante rollback:', rollbackError);
      }
    }

    return {
      success: false,
      error: error.message || 'Errore durante l\'importazione',
    };
  } finally {
    if (connection) {
      connection.release();
      console.log('✓ Connessione database rilasciata');
    }
  }
}

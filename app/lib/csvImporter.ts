import pool from './database';
import { parse } from 'csv-parse/sync';
import type { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';

interface CsvRow {
  [key: string]: string;
}

interface ImportStats {
  total: number;
  success: number;
  failed: number;
  new_clients: number;
  updated_clients: number;
  idTesta: number;
}

/**
 * Rileva il tipo di file CSV dalla prima riga
 */
function detectFileType(firstRow: CsvRow): 'da' | 'ta' {
  // File DA: ha "Cod.cliente" in colonna A (indice 0)
  // File TA: ha "Cod.cliente" in colonna B (indice 1)
  
  const keys = Object.keys(firstRow);
  
  // Se la prima colonna è "Cod.cliente" → file DA (daxj)
  if (keys[0]?.toLowerCase().includes('cod.cliente') || 
      keys[0]?.toLowerCase().includes('codice')) {
    return 'da';
  }
  
  // Altrimenti è file TA (taxj)
  return 'ta';
}

/**
 * Estrae i dati dalla riga CSV in base al tipo di file
 */
function extractRowData(row: CsvRow, fileType: 'da' | 'ta'): {
  codiceCliente: string;
  ragioneSociale: string;
  incassato: string;
  percentuale: string;
  descMateriale: string;
} {
  if (fileType === 'da') {
    // File DA (daxj077092025.csv)
    return {
      codiceCliente: row['Cod.cliente'] || '',
      ragioneSociale: row['Ragione sociale'] || '',
      incassato: row['Incassato netto'] || '',
      percentuale: row['% provv.'] || '',
      descMateriale: row['Descrizione materiale'] || '',
    };
  } else {
    // File TA (taxj077092025.csv)
    // Nota: la struttura potrebbe essere simile, adatta se necessario
    return {
      codiceCliente: row['Cod.cliente'] || '',
      ragioneSociale: row['Ragione sociale'] || '',
      incassato: row['Fatt.provvigionale'] || row['Incassato netto'] || '',
      percentuale: row['% provv.'] || '',
      descMateriale: row['Descrizione materiale'] || '',
    };
  }
}

/**
 * Parse di valori decimali in formato italiano
 */
function parseDecimal(value: string): number {
  if (!value || value.trim() === '') return 0;
  
  // Rimuovi spazi e sostituisci virgola con punto
  const cleaned = value
    .trim()
    .replace(/\s/g, '')
    .replace(/\./g, '') // Rimuovi separatori migliaia
    .replace(',', '.'); // Virgola decimale → punto
  
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : parsed;
}

/**
 * Trova o crea cliente
 */
async function getOrCreateClient(
  connection: PoolConnection,
  codiceCliente: string,
  ragioneSociale: string
): Promise<{ id: number; isNew: boolean }> {
  // Pulisci codice cliente (rimuovi zeri iniziali)
  const codicePulito = codiceCliente.replace(/^0+/, '');
  
  if (!codicePulito) {
    throw new Error('Codice cliente vuoto');
  }

  // Cerca cliente esistente
  const [existing] = await connection.execute<RowDataPacket[]>(
    'SELECT id FROM clienti WHERE codice = ?',
    [codicePulito]
  );

  if (existing.length > 0) {
    // Cliente esistente: aggiorna descrizione se diversa
    if (ragioneSociale && ragioneSociale.trim() !== '') {
      await connection.execute(
        'UPDATE clienti SET descrizione = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [ragioneSociale.trim(), existing[0].id]
      );
    }
    return { id: existing[0].id, isNew: false };
  }

  // Crea nuovo cliente
  const [result] = await connection.execute<ResultSetHeader>(
    'INSERT INTO clienti (codice, descrizione, created_at, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)',
    [codicePulito, ragioneSociale.trim() || `Cliente ${codicePulito}`]
  );

  return { id: result.insertId, isNew: true };
}

/**
 * Importa file CSV provvigioni
 */
export async function importProvvigioniCSV(
  fileContent: string,
  filename: string
): Promise<{ success: boolean; message: string; stats: ImportStats | null }> {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Parse CSV
    const records: CsvRow[] = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      delimiter: ';',
      trim: true,
      bom: true,
      relax_quotes: true,
      relax_column_count: true,
    });

    if (records.length === 0) {
      throw new Error('File CSV vuoto o formato non valido');
    }

    // 2. Rileva tipo file
    const fileType = detectFileType(records[0]);
    
    console.log(`📄 Tipo file rilevato: ${fileType === 'da' ? 'DA (dettagli)' : 'TA (totali)'}`);

    // 3. Crea testata importazione
    const [testaResult] = await connection.execute<ResultSetHeader>(
      `INSERT INTO csvimporttesta (dataINS, confermato, filename, tipo_file, total_rows) 
       VALUES (NOW(), 0, ?, ?, ?)`,
      [filename, fileType, records.length]
    );
    const idTesta = testaResult.insertId;

    // 4. Contatori
    let successCount = 0;
    let failCount = 0;
    let newClients = 0;
    let updatedClients = 0;

    // 5. Processa ogni riga
    for (let i = 0; i < records.length; i++) {
      const row = records[i];
      const rowNumber = i + 2; // +2 perché: +1 per header, +1 per indice 0-based

      try {
        // Estrai dati in base al tipo file
        const data = extractRowData(row, fileType);

        // Validazione base
        if (!data.codiceCliente) {
          throw new Error('Codice cliente mancante');
        }

        // Trova/crea cliente
        const client = await getOrCreateClient(
          connection,
          data.codiceCliente,
          data.ragioneSociale
        );

        if (client.isNew) {
          newClients++;
        } else {
          updatedClients++;
        }

        // Parse valori numerici
        const incassato = parseDecimal(data.incassato);
        const percentuale = parseDecimal(data.percentuale);

        // Determina tipo servizio
        const tipo = data.descMateriale.toUpperCase().includes('ASSIST') 
          ? 'assistenza' 
          : 'servizi';

        // Inserisci riga in CsvImportRighe
        await connection.execute(
          `INSERT INTO csvimportrighe 
           (id_testa, CodiceCliente, Incassato, PercentualeProvvigione, Tipo) 
           VALUES (?, ?, ?, ?, ?)`,
          [idTesta, client.id, incassato, percentuale, tipo]
        );

        successCount++;
      } catch (error: any) {
        failCount++;
        console.error(`❌ Errore riga ${rowNumber}:`, error.message);

        // Log errore (opzionale: crea tabella ImportErrors)
        try {
          await connection.execute(
            `INSERT INTO importerrors (id_testa, row_number, error_message, raw_data, created_at) 
             VALUES (?, ?, ?, ?, NOW())`,
            [idTesta, rowNumber, error.message, JSON.stringify(row).substring(0, 1000)]
          );
        } catch (logError) {
          console.error('Errore nel logging:', logError);
        }
      }
    }

    // 6. Aggiorna statistiche testata
    await connection.execute(
      `UPDATE csvimportrighe 
       SET successful_rows = ?, failed_rows = ?, updated_at = NOW()
       WHERE id = ?`,
      [successCount, failCount, idTesta]
    );

    await connection.commit();

    const stats: ImportStats = {
      total: records.length,
      success: successCount,
      failed: failCount,
      new_clients: newClients,
      updated_clients: updatedClients,
      idTesta,
    };

    return {
      success: true,
      message: `✅ Importazione completata: ${successCount}/${records.length} righe OK, ${newClients} nuovi clienti, ${failCount} errori`,
      stats,
    };
  } catch (error: any) {
    await connection.rollback();
    console.error('❌ Errore importazione:', error);
    return {
      success: false,
      message: `Errore: ${error.message}`,
      stats: null,
    };
  } finally {
    connection.release();
  }
}

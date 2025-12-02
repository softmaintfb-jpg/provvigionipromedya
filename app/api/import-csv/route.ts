import { NextRequest, NextResponse } from 'next/server';
import pool from '@/app/lib/database';
import { parse } from 'csv-parse/sync';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';

interface CsvRow {
  [key: string]: string;
}

export async function POST(request: NextRequest) {
  const connection = await pool.getConnection();
  
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const csvType = formData.get('csvType') as string; // 'vendite' | 'assistenza'

    if (!file) {
      return NextResponse.json(
        { success: false, message: 'Nessun file caricato' },
        { status: 400 }
      );
    }

    // Leggi contenuto file
    const fileContent = await file.text();
    const filename = file.name;

    // Parse CSV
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
      return NextResponse.json(
        { success: false, message: 'File CSV vuoto' },
        { status: 400 }
      );
    }

    await connection.beginTransaction();

    // 1. Crea testata importazione (confermato = 1)
    const [testaResult] = await connection.execute<ResultSetHeader>(
      `INSERT INTO csvimporttesta (dataINS, confermato) 
       VALUES (NOW(), 1)`
    );
    const idTesta = testaResult.insertId;

    let successCount = 0;
    let failCount = 0;
    let newClientsCount = 0;
    const errors: string[] = [];
    const newClientCodes: string[] = [];

    // 2. Importa righe in base al tipo
    for (let i = 0; i < records.length; i++) {
      const row = records[i];
      const rowNumber = i + 1; // +2 per header + indice base 0

      try {
        let codiceCliente: string;
        let descrizione: string;
        let incassato: string;
        let provvigioni: string;
        let dataFattura: string;
        let tipo: string;

        if (csvType === 'vendite') {
          // File DA (daxj): colonne A=Cod.cliente, B=Ragione sociale, J=Data fattura (indice 9), N=Imponibile, P=Commissione
          const keys = Object.keys(row);
          codiceCliente = row[keys[0]] || ''; // Colonna A
          descrizione = row[keys[1]] || ''; // Colonna B
          dataFattura = row[keys[8]] || ''; // Colonna I (Data fattura) - indice 8
          incassato = row[keys[13]] || '0'; // Colonna N (Imponibile) - indice 13
          provvigioni = row[keys[15]] || '0'; // Colonna P (Commissione) - indice 15
          tipo = 'vendite';
        } else {
          // File TA (taxj): colonne F=Cod.cliente, G=Ragione sociale, J=Data fattura (indice 9), M=Imponibile, N=Commissione
          const keys = Object.keys(row);
          codiceCliente = row[keys[5]] || ''; // Colonna F
          descrizione = row[keys[6]] || ''; // Colonna G
          dataFattura = row[keys[9]] || ''; // Colonna J (Data fattura) - indice 9
          incassato = row[keys[12]] || '0'; // Colonna M (Imponibile) - indice 12
          provvigioni = row[keys[13]] || '0'; // Colonna N (Commissione) - indice 13
          tipo = 'assistenza';
        }

        // Pulisci codice cliente (rimuovi zeri iniziali)
        codiceCliente = codiceCliente.replace(/^0+/, '').trim();

        if (!codiceCliente) {
          throw new Error('Codice cliente vuoto');
        }

        // Pulisci descrizione
        descrizione = descrizione.trim();
        if (!descrizione) {
          descrizione = 'CLIENTE NON TROVATO';
        }

        // 3. Controlla se il cliente esiste
        const [clientiRows] = await connection.execute<RowDataPacket[]>(
          'SELECT id FROM clienti WHERE codice = LPAD(?, 7, \'0\')',
          [codiceCliente]
        );

        // Se il cliente non esiste, crealo con la descrizione dal CSV
        if (clientiRows.length === 0) {
          await connection.execute<ResultSetHeader>(
            'INSERT INTO clienti (codice, descrizione) VALUES (LPAD(?, 7, \'0\'), ?)',
            [codiceCliente, descrizione]
          );
          newClientsCount++;
          newClientCodes.push(codiceCliente.padStart(7, '0') + ' ' + descrizione);
        }

        // Parse valori numerici (formato italiano)
        const incassatoNum = parseDecimal(incassato);
        const provvigioniNum = parseDecimal(provvigioni);

        // Formatta data fattura per MySQL (YYYY-MM-DD)
        const dataFatturaFormatted = parseDataFattura(dataFattura, tipo);
        console.log(`Riga ${rowNumber}: DataFattura="${dataFattura}" → "${dataFatturaFormatted}"`);
        // 4. Inserisci riga con codice cliente formattato e data fattura
        await connection.execute(
          `INSERT INTO csvimportrighe (id_testa, CodiceCliente, Incassato, PercentualeProvvigione, Tipo, dataFattura) 
           VALUES (?, LPAD(?, 7, '0'), ?, ?, ?, ?)`,
          [idTesta, codiceCliente, incassatoNum, provvigioniNum, tipo, dataFatturaFormatted]
        );

        successCount++;
      } catch (error: any) {
        failCount++;
        errors.push(`Riga ${rowNumber}: ${error.message}`);
      }
    }

    await connection.commit();

    return NextResponse.json({
      success: true,
      message: `✅ Importazione completata: ${successCount}/${records.length} righe importate${newClientsCount > 0 ? `, ${newClientsCount} nuovi clienti creati` : ''}`,
      stats: {
        total: records.length,
        success: successCount,
        failed: failCount,
        newClients: newClientsCount,
        newClientCodes: newClientCodes.join(' - '),
        idTesta: idTesta,
      },
      errors: errors.slice(0, 10), // Primi 10 errori
    });

  } catch (error: any) {
    await connection.rollback();
    console.error('❌ Errore importazione:', error);
    return NextResponse.json(
      { success: false, message: `Errore: ${error.message}` },
      { status: 500 }
    );
  } finally {
    connection.release();
  }
}

// Helper per parse decimali formato italiano
function parseDecimal(value: string): number {
  if (!value || value.trim() === '') return 0;
  
  const cleaned = value
    .trim()
    .replace(/\s/g, '')
    .replace(/\./g, '') // Rimuovi separatori migliaia
    .replace(',', '.'); // Virgola decimale → punto
  
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : parsed;
}

// Helper per parse data fattura
function parseDataFattura(value: string, tipo: string): string | null {
  if (!value || value.trim() === '') return null;

  const cleaned = value.trim();

  // **SOLO PER VENDITE**: Formato compatto ddmmyy (es: "270125" = 27/01/2025)
  if (tipo === 'vendite') {
    const formatoCompatto = /^(\d{2})(\d{2})(\d{2})$/;
    const matchCompatto = cleaned.match(formatoCompatto);
    
    if (matchCompatto) {
      const [, giorno, mese, anno] = matchCompatto;
      // Assumo anni 20xx (aggiungi 20 davanti)
      const annoCompleto = `20${anno}`;
      return `${annoCompleto}-${mese}-${giorno}`;
    }
  }

  // Formato italiano con PUNTO: DD.MM.YYYY (quello presente nei tuoi file)
  const formatoItalianoConPunto = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/;
  const matchPunto = cleaned.match(formatoItalianoConPunto);
  
  if (matchPunto) {
    const [, giorno, mese, anno] = matchPunto;
    return `${anno}-${mese.padStart(2, '0')}-${giorno.padStart(2, '0')}`;
  }

  // Formato italiano: DD/MM/YYYY o DD-MM-YYYY
  const formatoItaliano = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/;
  const matchItaliano = cleaned.match(formatoItaliano);
  
  if (matchItaliano) {
    const [, giorno, mese, anno] = matchItaliano;
    return `${anno}-${mese.padStart(2, '0')}-${giorno.padStart(2, '0')}`;
  }

  // Formato ISO: YYYY-MM-DD
  const formatoISO = /^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/;
  const matchISO = cleaned.match(formatoISO);
  
  if (matchISO) {
    const [, anno, mese, giorno] = matchISO;
    return `${anno}-${mese.padStart(2, '0')}-${giorno.padStart(2, '0')}`;
  }

  // Formato americano: MM/DD/YYYY o MM-DD-YYYY
  const formatoAmericano = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/;
  const matchAmericano = cleaned.match(formatoAmericano);
  
  if (matchAmericano) {
    const [, mese, giorno, anno] = matchAmericano;
    // Prova a determinare se è DD/MM o MM/DD
    const meseNum = parseInt(mese);
    const giornoNum = parseInt(giorno);
    
    // Se mese > 12, allora è sicuramente giorno/mese
    if (meseNum > 12) {
      return `${anno}-${giorno.padStart(2, '0')}-${mese.padStart(2, '0')}`;
    }
    // Altrimenti assume formato mese/giorno (americano)
    return `${anno}-${mese.padStart(2, '0')}-${giorno.padStart(2, '0')}`;
  }

  console.warn(`⚠️ Formato data non riconosciuto: "${value}". Restituisco NULL.`);
  return null;
}

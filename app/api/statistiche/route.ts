import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/database";
import type { RowDataPacket } from "mysql2/promise";
import { parse } from "path";

interface StatisticaAzienda {
  codiceAzienda: string;
  descrizioneAzienda: string;
  totaleIncassato: number;
  totaleProvvigioni: number;
  percentualeMedia: number;
  numeroClienti: number;
  numeroAssistenza: number;
  numeroVendite: number;
}

interface StatisticaCliente {
  codiceCliente: string;
  descrizioneCliente: string;
  dataFattura: string; // Added property
  totaleIncassato: number;
  totaleProvvigioniBase: number;
  percentualeProvvigioneMedia: number;
  numeroAziende: number;
  provvigioniAssistenza: number;
  provvigioniVendite: number;
  associazioni: {
    codiceAzienda: string;
    descrizioneAzienda: string;
    percentualeAssociata: number;
    provvigioniFinali: number;
  }[];
}

export async function GET(request: NextRequest) {
  const connection = await pool.getConnection();

  try {
    // Recupera parametri query
    const { searchParams } = new URL(request.url);
    const mese = searchParams.get("mese"); // Formato: YYYY-MM
    const tipologia = searchParams.get("tipologia"); // 'assistenza' | 'vendite' | 'all'

    // Costruisce WHERE clause dinamico
    let whereClause = "WHERE t.confermato = 1";
    const params: any[] = [];

    if (mese) {
      whereClause += ' AND DATE_FORMAT(t.dataINS, "%Y-%m") = ?';
      params.push(mese);
    }

    if (tipologia && tipologia !== "all") {
      whereClause += " AND r.tipo = ?";
      params.push(tipologia);
    }

    // 1. STATISTICHE PER AZIENDA (con date)
    const [aziendeStats] = await connection.execute<RowDataPacket[]>(
      `
      SELECT 
        a.codice AS codiceAzienda,
        a.descrizione AS descrizioneAzienda,
        COALESCE(SUM(
          CASE 
            WHEN aa.servizio = 1 AND aa.id_s = a.id 
              AND (aa.daData IS NULL OR r.dataFattura >= aa.daData)
              AND (aa.aData IS NULL OR r.dataFattura <= aa.aData)
            THEN r.Incassato
            WHEN aa.proprietario = 1 AND aa.id_p = a.id 
              AND (aa.daData IS NULL OR r.dataFattura >= aa.daData)
              AND (aa.aData IS NULL OR r.dataFattura <= aa.aData)
            THEN r.Incassato
            ELSE 0
          END
        ), 0) AS totaleIncassato,
        COALESCE(SUM(
          CASE 
            WHEN aa.servizio = 1 AND aa.id_s = a.id 
              AND (aa.daData IS NULL OR r.dataFattura >= aa.daData)
              AND (aa.aData IS NULL OR r.dataFattura <= aa.aData)
            THEN (r.PercentualeProvvigione * aa.percentuale / 100)
            WHEN aa.proprietario = 1 AND aa.id_p = a.id 
              AND (aa.daData IS NULL OR r.dataFattura >= aa.daData)
              AND (aa.aData IS NULL OR r.dataFattura <= aa.aData)
            THEN (r.PercentualeProvvigione * aa.percentuale / 100)
            ELSE 0
          END
        ), 0) AS totaleProvvigioni,
        COALESCE(SUM(
          CASE 
            WHEN r.tipo = 'vendite' AND aa.servizio = 1 AND aa.id_s = a.id 
              AND (aa.daData IS NULL OR r.dataFattura >= aa.daData)
              AND (aa.aData IS NULL OR r.dataFattura <= aa.aData)
            THEN (r.PercentualeProvvigione * aa.percentuale / 100)
            WHEN r.tipo = 'vendite' AND aa.proprietario = 1 AND aa.id_p = a.id 
              AND (aa.daData IS NULL OR r.dataFattura >= aa.daData)
              AND (aa.aData IS NULL OR r.dataFattura <= aa.aData)
            THEN (r.PercentualeProvvigione * aa.percentuale / 100)
            ELSE 0
          END
        ), 0) AS provvigioniVendite,
        COALESCE(SUM(
          CASE 
            WHEN r.tipo = 'assistenza' AND aa.servizio = 1 AND aa.id_s = a.id 
              AND (aa.daData IS NULL OR r.dataFattura >= aa.daData)
              AND (aa.aData IS NULL OR r.dataFattura <= aa.aData)
            THEN (r.PercentualeProvvigione * aa.percentuale / 100)
            WHEN r.tipo = 'assistenza' AND aa.proprietario = 1 AND aa.id_p = a.id 
              AND (aa.daData IS NULL OR r.dataFattura >= aa.daData)
              AND (aa.aData IS NULL OR r.dataFattura <= aa.aData)
            THEN (r.PercentualeProvvigione * aa.percentuale / 100)
            ELSE 0
          END
        ), 0) AS provvigioniAssistenza,
        COALESCE(
          AVG(
            CASE 
              WHEN r.Incassato > 0 THEN (r.PercentualeProvvigione / r.Incassato * 100)
              ELSE 0
            END
          ), 0
        ) AS percentualeMedia,
        COUNT(DISTINCT r.CodiceCliente) AS numeroClienti,
        SUM(CASE WHEN r.tipo = 'assistenza' THEN 1 ELSE 0 END) AS numeroAssistenza,
        SUM(CASE WHEN r.tipo = 'vendite' THEN 1 ELSE 0 END) AS numeroVendite
      FROM aziende a
      LEFT JOIN associazioneaziende aa ON (
        (aa.servizio = 1 AND aa.id_s = a.id) OR 
        (aa.proprietario = 1 AND aa.id_p = a.id)
      )
      LEFT JOIN csvimportrighe r ON r.CodiceCliente = aa.codiceCliente
        AND (aa.daData IS NULL OR r.dataFattura >= aa.daData)
        AND (aa.aData IS NULL OR r.dataFattura <= aa.aData)
      LEFT JOIN csvimporttesta t ON r.id_testa = t.id
      ${whereClause}
      GROUP BY a.id, a.codice, a.descrizione
      HAVING totaleProvvigioni > 0
      ORDER BY totaleProvvigioni DESC
    `,
      params
    );

    // 2. STATISTICHE CLIENTI
    const [clientiRows] = await connection.execute<RowDataPacket[]>(
      `
      SELECT 
        c.codice AS codiceCliente,
        c.descrizione AS descrizioneCliente,
        COALESCE(SUM(r.Incassato), 0) AS totaleIncassato,
        MAX(r.dataFattura) as dataFattura,
        COALESCE(SUM(r.PercentualeProvvigione), 0) AS totaleProvvigioniBase,
        COALESCE(
          CASE 
            WHEN SUM(r.Incassato) > 0 
            THEN (SUM(r.PercentualeProvvigione) / SUM(r.Incassato) * 100)
            ELSE 0
          END, 0
        ) AS percentualeProvvigioneMedia,
        COUNT(DISTINCT 
          CASE 
            WHEN aa.servizio = 1 THEN aa.id_s
            WHEN aa.proprietario = 1 THEN aa.id_p
          END
        ) AS numeroAziende,
        SUM(CASE WHEN r.tipo = 'assistenza' THEN r.PercentualeProvvigione ELSE 0 END) AS provvigioniAssistenza,
        SUM(CASE WHEN r.tipo = 'vendite' THEN r.PercentualeProvvigione ELSE 0 END) AS provvigioniVendite
      FROM clienti c
      LEFT JOIN csvimportrighe r ON r.CodiceCliente = c.codice
      LEFT JOIN csvimporttesta t ON r.id_testa = t.id
      LEFT JOIN associazioneaziende aa ON aa.codiceCliente = c.codice
      ${whereClause}
      GROUP BY c.codice, c.descrizione
      HAVING totaleIncassato > 0
      ORDER BY totaleProvvigioniBase DESC
      LIMIT 100
    `,
      params
    );

    // 3. Per ogni cliente, recupera le associazioni CON DATE VALIDE
    const statisticheClienti: StatisticaCliente[] = [];

    for (const cliente of clientiRows) {
      const [associazioni] = await connection.execute<RowDataPacket[]>(
        `
        SELECT 
          a.codice AS codiceAzienda,
          a.descrizione AS descrizioneAzienda,
          aa.percentuale AS percentualeAssociata,
          aa.daData,
          aa.aData,
          (? * aa.percentuale / 100) AS provvigioniFinali,
          aa.servizio,
          aa.proprietario
        FROM associazioneaziende aa
        LEFT JOIN aziende a ON (
          (aa.servizio = 1 AND aa.id_s = a.id) OR 
          (aa.proprietario = 1 AND aa.id_p = a.id)
        )
        WHERE aa.codiceCliente = ? AND a.id IS NOT NULL
        ORDER BY aa.daData DESC, provvigioniFinali DESC
      `,
        [cliente.totaleProvvigioniBase, cliente.codiceCliente]
      );

      statisticheClienti.push({
        codiceCliente: cliente.codiceCliente,
        descrizioneCliente: cliente.descrizioneCliente,
        dataFattura : cliente.dataFattura,
        totaleIncassato: parseFloat(cliente.totaleIncassato),
        totaleProvvigioniBase: parseFloat(cliente.totaleProvvigioniBase),
        percentualeProvvigioneMedia: parseFloat(
          cliente.percentualeProvvigioneMedia
        ),
        numeroAziende: parseInt(cliente.numeroAziende),
        provvigioniAssistenza: parseFloat(cliente.provvigioniAssistenza),
        provvigioniVendite: parseFloat(cliente.provvigioniVendite),
        associazioni: associazioni.map((ass) => ({
          codiceAzienda: ass.codiceAzienda,
          daData: ass.daData,
          aData: ass.aData,
          descrizioneAzienda: ass.descrizioneAzienda,
          percentualeAssociata: parseFloat(ass.percentualeAssociata),
          provvigioniFinali: parseFloat(ass.provvigioniFinali),
        })),
      });
    }

    // 4. STATISTICHE GLOBALI
    const [globaliRows] = await connection.execute<RowDataPacket[]>(
      `
      SELECT 
        COALESCE(SUM(r.Incassato), 0) AS totaleIncassatoGlobale,
        COALESCE(SUM(r.PercentualeProvvigione), 0) AS totaleProvvigioniGlobale,
        COUNT(DISTINCT r.CodiceCliente) AS numeroClientiTotale,
        COUNT(*) AS numeroRigheTotale,
        SUM(CASE WHEN r.tipo = 'assistenza' THEN r.PercentualeProvvigione ELSE 0 END) AS provvigioniAssistenza,
        SUM(CASE WHEN r.tipo = 'vendite' THEN r.PercentualeProvvigione ELSE 0 END) AS provvigioniVendite,
        SUM(CASE WHEN r.tipo = 'assistenza' THEN 1 ELSE 0 END) AS numeroAssistenza,
        SUM(CASE WHEN r.tipo = 'vendite' THEN 1 ELSE 0 END) AS numeroVendite
      FROM csvimportrighe r
      LEFT JOIN csvimporttesta t ON r.id_testa = t.id
      ${whereClause}
    `,
      params
    );

    const statsGlobali = globaliRows[0];

    // 5. LISTA MESI DISPONIBILI
    const [mesiDisponibili] = await connection.execute<RowDataPacket[]>(`
      SELECT DISTINCT 
        DATE_FORMAT(dataINS, '%Y-%m') AS mese,
        DATE_FORMAT(dataINS, '%M %Y') AS meseFormattato
      FROM csvimporttesta
      WHERE confermato = 1
      ORDER BY mese DESC
    `);

    return NextResponse.json({
      success: true,
      data: {
        globali: {
          totaleIncassato: parseFloat(statsGlobali.totaleIncassatoGlobale),
          totaleProvvigioni: parseFloat(statsGlobali.totaleProvvigioniGlobale),
          percentualeMedia:
            statsGlobali.totaleIncassatoGlobale > 0
              ? (parseFloat(statsGlobali.totaleProvvigioniGlobale) /
                  parseFloat(statsGlobali.totaleIncassatoGlobale)) *
                100
              : 0,
          numeroClienti: parseInt(statsGlobali.numeroClientiTotale),
          numeroRighe: parseInt(statsGlobali.numeroRigheTotale),
          provvigioniAssistenza: parseFloat(statsGlobali.provvigioniAssistenza),
          provvigioniVendite: parseFloat(statsGlobali.provvigioniVendite),
          numeroAssistenza: parseInt(statsGlobali.numeroAssistenza),
          numeroVendite: parseInt(statsGlobali.numeroVendite),
        },
        aziende: aziendeStats.map((az) => ({
          codiceAzienda: az.codiceAzienda,
          descrizioneAzienda: az.descrizioneAzienda,
          totaleIncassato: parseFloat(az.totaleIncassato),
          totaleProvvigioni: parseFloat(az.totaleProvvigioni),
          provvigioniVendite: parseFloat(az.provvigioniVendite),
          provvigioniAssistenza: parseFloat(az.provvigioniAssistenza),
          percentualeMedia: parseFloat(az.percentualeMedia),
          numeroClienti: parseInt(az.numeroClienti),
          numeroAssistenza: parseInt(az.numeroAssistenza),
          numeroVendite: parseInt(az.numeroVendite),
        })),
        clienti: statisticheClienti,
        mesiDisponibili: mesiDisponibili.map((m) => ({
          value: m.mese,
          label: m.meseFormattato,
        })),
      },
    });
  } catch (error: any) {
    console.error("❌ Errore recupero statistiche:", error);
    return NextResponse.json(
      { success: false, message: `Errore: ${error.message}` },
      { status: 500 }
    );
  } finally {
    connection.release();
  }
}

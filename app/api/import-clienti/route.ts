import { NextRequest, NextResponse } from 'next/server';
import { importClientiFromExcel } from '@/app/lib/excelImporter';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('excelFile') as File;

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'Nessun file caricato' },
        { status: 400 }
      );
    }

    // Valida estensione file
    const fileName = file.name.toLowerCase();
    if (!fileName.endsWith('.xlsx') && !fileName.endsWith('.xls')) {
      return NextResponse.json(
        { success: false, error: 'Formato file non valido. Accettati: XLSX, XLS' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await importClientiFromExcel(buffer);

    if (result.success) {
      return NextResponse.json(result, { status: 200 });
    } else {
      return NextResponse.json(result, { status: 500 });
    }
  } catch (error: any) {
    console.error('Import clienti error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Errore durante l\'importazione' },
      { status: 500 }
    );
  }
}

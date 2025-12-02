export interface Cliente {
  id?: number;
  codice: string;
  descrizione: string;
  created_at?: Date;
  updated_at?: Date;
}

export interface CsvImportTesta {
  id?: number;
  dataINS: Date;
  confermato: boolean;
  filename: string;
  total_rows: number;
  successful_rows: number;
  failed_rows: number;
}

export interface CsvImportRiga {
  id?: number;
  id_testa: number;
  CodiceCliente: number;
  Incassato: number;
  PercentualeProvvigione: number;
  Tipo: 'assistenza' | 'servizi';
  created_at?: Date;
}

export interface ImportError {
  id?: number;
  id_testa: number;
  row_number: number;
  error_message: string;
  raw_data: string;
  created_at?: Date;
}

export interface ImportStats {
  new_clients: number;
  existing_clients: number;
  successful_rows: number;
  failed_rows: number;
  errors: Array<{
    row: number;
    message: string;
  }>;
}

export interface ImportResult {
  success: boolean;
  id_testa?: number;
  stats?: ImportStats;
  error?: string;
}

export enum CsvType {
  TYPE_1 = 1,
  TYPE_2 = 2,
}

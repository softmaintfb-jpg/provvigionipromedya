'use client';

import { useState } from 'react';
import { Card, Upload, Button, message, Spin, Statistic, Row, Col, Alert } from 'antd';
import { UploadOutlined, InboxOutlined, UserAddOutlined, EditOutlined, ExclamationCircleOutlined, MinusCircleOutlined } from '@ant-design/icons';
import type { UploadFile } from 'antd/es/upload/interface';

const { Dragger } = Upload;

export default function ImportClientiSection() {
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any>(null);

  const handleImport = async () => {
    if (fileList.length === 0) {
      message.warning('Seleziona un file Excel');
      return;
    }

    setLoading(true);
    setResults(null);

    const formData = new FormData();
    formData.append('excelFile', fileList[0].originFileObj as Blob);

    try {
      const res = await fetch('/api/import-clienti', { method: 'POST', body: formData });
      const data = await res.json();

      if (data.success) {
        setResults(data.stats);
        message.success('Importazione clienti completata!');
        setFileList([]);
      } else {
        message.error(data.error || 'Errore durante importazione');
      }
    } catch (error: any) {
      console.error('Import error:', error);
      message.error('Errore di connessione al server');
    } finally {
      setLoading(false);
    }
  };

  const resetImport = () => {
    setResults(null);
    setFileList([]);
  };

  if (loading) {
    return (
      <Card>
        <div style={{ textAlign: 'center', padding: 60 }}>
          <Spin size="large" />
          <h2 style={{ marginTop: 24 }}>Importazione clienti in corso...</h2>
          <p>Attendere, il file è in elaborazione</p>
        </div>
      </Card>
    );
  }

  if (results) {
    return (
      <Card title={<><UserAddOutlined /> Importazione Clienti Completata</>}>
        <Row gutter={16} style={{ marginBottom: 24 }}>
          <Col xs={24} sm={12} md={6}>
            <Card>
              <Statistic
                title="Totale Righe"
                value={results.total_rows}
                valueStyle={{ color: '#1890ff' }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card>
              <Statistic
                title="Nuovi Clienti"
                value={results.new_clients}
                prefix={<UserAddOutlined />}
                valueStyle={{ color: '#52c41a' }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card>
              <Statistic
                title="Aggiornati"
                value={results.updated_clients}
                prefix={<EditOutlined />}
                valueStyle={{ color: '#722ed1' }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card>
              <Statistic
                title="Saltati"
                value={results.skipped_rows}
                prefix={<MinusCircleOutlined />}
                valueStyle={{ color: '#faad14' }}
              />
            </Card>
          </Col>
        </Row>

        {results.failed_rows > 0 && (
          <Alert
            message={`Errori: ${results.failed_rows}`}
            type="warning"
            showIcon
            style={{ marginBottom: 16 }}
          />
        )}

        {results.errors && results.errors.length > 0 && (
          <Alert
            message={`Dettaglio Errori (${results.errors.length})`}
            description={
              <div style={{ maxHeight: 200, overflowY: 'auto' }}>
                {results.errors.map((error: any, index: number) => (
                  <div key={index} style={{ marginBottom: 8 }}>
                    <strong>Riga {error.row}:</strong> {error.message}
                  </div>
                ))}
              </div>
            }
            type="error"
            showIcon
            style={{ marginBottom: 24 }}
          />
        )}

        <Alert
          message="Riepilogo Importazione"
          description={
            <div>
              <p>✅ <strong>{results.new_clients}</strong> nuovi clienti creati</p>
              <p>🔄 <strong>{results.updated_clients}</strong> clienti aggiornati</p>
              <p>⊘ <strong>{results.skipped_rows}</strong> righe saltate (codice vuoto)</p>
              <p>❌ <strong>{results.failed_rows}</strong> errori</p>
            </div>
          }
          type="success"
          showIcon
          style={{ marginBottom: 24 }}
        />

        <Button type="primary" icon={<UploadOutlined />} onClick={resetImport}>
          Nuova Importazione
        </Button>
      </Card>
    );
  }

  return (
    <Card title={<><UploadOutlined /> Importa Clienti da Excel</>}>
      <Alert
        message="Formato File Excel"
        description={
          <div>
            <p><strong>Struttura richiesta:</strong></p>
            <ul style={{ marginTop: 8, paddingLeft: 20 }}>
              <li><strong>Colonna A:</strong> Codice Agenzia</li>
              <li><strong>Colonna B:</strong> Codice Cliente</li>
              <li><strong>Colonna C:</strong> Ragione Sociale/Descrizione</li>
            </ul>
            <p style={{ marginTop: 8 }}>
              ℹ️ La prima riga (intestazioni) verrà saltata automaticamente.<br />
              ℹ️ Tutte le righe del file verranno processate.<br />
              ℹ️ Righe con codice vuoto verranno saltate.
            </p>
          </div>
        }
        type="info"
        showIcon
        style={{ marginBottom: 24 }}
      />

      <Dragger
        maxCount={1}
        accept=".xlsx,.xls"
        fileList={fileList}
        beforeUpload={() => false}
        onChange={(info) => setFileList(info.fileList.slice(-1))}
        style={{ marginBottom: 16 }}
      >
        <p className="ant-upload-drag-icon">
          <InboxOutlined />
        </p>
        <p className="ant-upload-text">Trascina qui il file Excel</p>
        <p className="ant-upload-hint">
          Supporto per .xlsx e .xls<br />
          Colonna A = Agenzia | Colonna B = Codice | Colonna C = Descrizione
        </p>
      </Dragger>

      <Button
        type="primary"
        size="large"
        block
        onClick={handleImport}
        disabled={fileList.length === 0}
        icon={<UploadOutlined />}
      >
        Importa Clienti
      </Button>
    </Card>
  );
}

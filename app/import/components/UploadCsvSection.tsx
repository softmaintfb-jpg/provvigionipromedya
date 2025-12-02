"use client";

import { useState } from "react";
import {
  Upload,
  Button,
  Card,
  Alert,
  Progress,
  Space,
  Radio,
  Typography,
  List,
} from "antd";
import {
  InboxOutlined,
  FileTextOutlined,
  CheckCircleOutlined,
} from "@ant-design/icons";
import type { UploadProps, UploadFile } from "antd";
import { useRouter } from "next/navigation";

const { Dragger } = Upload;
const { Title, Text } = Typography;

type CsvType = "vendite" | "assistenze";

export default function UploadCsvSection() {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<any>(null);
  const [csvType, setCsvType] = useState<CsvType>("vendite");
  const [fileList, setFileList] = useState<UploadFile[]>([]);

  const props: UploadProps = {
    name: "file",
    multiple: false,
    accept: ".csv",
    fileList: fileList,
    beforeUpload: (file) => {
      setFileList([file]);
      return false; // Previeni upload automatico
    },
    onRemove: () => {
      setFileList([]);
      setResult(null);
    },
  };

  const handleImport = async () => {
    if (fileList.length === 0) {
      return;
    }

    setUploading(true);
    setProgress(0);
    setResult(null);

    const formData = new FormData();
    formData.append("file", fileList[0] as any);
    formData.append("csvType", csvType);

    try {
      // Simula progresso
      const progressInterval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      const response = await fetch("/api/import-csv", {
        method: "POST",
        body: formData,
      });

      clearInterval(progressInterval);
      const data = await response.json();

      setProgress(100);

      if (data.success) {
        setResult({
          success: true,
          message: data.message,
          stats: data.stats,
          errors: data.errors || [],
        });
      } else {
        setResult({
          success: false,
          message: data.message || "Errore durante l'importazione",
        });
      }
    } catch (error) {
      setProgress(0);
      setResult({
        success: false,
        message: "Errore di connessione al server",
      });
    } finally {
      setUploading(false);
    }
  };

  const getTypeDescription = () => {
    switch (csvType) {
      case "vendite":
        return {
          title: "CSV Vendite",
          description:
            "File daxj - Importa: Codice (A), Ragione Sociale (B), Incassato (N), Provvigioni (O)",
          example: "daxj077092025.csv",
          color: "#52c41a",
        };
      case "assistenze":
        return {
          title: "CSV Assistenze",
          description:
            "File aaxj - Importa: Codice (F), Ragione Sociale (G), Incassato (M), Provvigioni (O)",
          example: "taxj077092025.csv",
          color: "#1890ff",
        };
    }
  };

  const typeInfo = getTypeDescription();

  return (
    <Card>
      <Space direction="vertical" size="large" style={{ width: "100%" }}>
        {/* Selezione Tipo CSV */}
        <div>
          <Title level={5}>Seleziona il tipo di file CSV</Title>
          <Radio.Group
            value={csvType}
            onChange={(e) => {
              setCsvType(e.target.value);
              setFileList([]);
              setResult(null);
            }}
            buttonStyle="solid"
            size="large"
            disabled={uploading}
          >
            <Radio.Button value="vendite">
              <FileTextOutlined /> CSV Provvigioni Vendite (DAXJ)
            </Radio.Button>
            <Radio.Button value="assistenze">
              <FileTextOutlined /> CSV Appalto e Servizio (AAXJ)
            </Radio.Button>
          </Radio.Group>
        </div>

        {/* Info Tipo Selezionato */}
        <Alert
          message={typeInfo.title}
          description={
            <div>
              <Text>{typeInfo.description}</Text>
              <br />
              <Text type="secondary">Esempio: {typeInfo.example}</Text>
            </div>
          }
          type="info"
          showIcon
          style={{ borderLeft: `4px solid ${typeInfo.color}` }}
        />

        {/* Upload Area */}
        <Dragger {...props} disabled={uploading}>
          <p className="ant-upload-drag-icon">
            <InboxOutlined style={{ color: typeInfo.color }} />
          </p>
          <p className="ant-upload-text">
            Trascina qui il file {typeInfo.title}
          </p>
          <p className="ant-upload-hint">
            Oppure clicca per selezionare il file CSV da importare
            <br />
            <Text type="secondary">Formato supporto: .csv (max 50MB)</Text>
          </p>
        </Dragger>

        {/* Pulsante Import */}
        {fileList.length > 0 && !result && (
          <Button
            type="primary"
            size="large"
            block
            loading={uploading}
            onClick={handleImport}
            icon={<CheckCircleOutlined />}
            style={{
              background: typeInfo.color,
              borderColor: typeInfo.color,
              height: 50,
              fontSize: 16,
            }}
          >
            {uploading
              ? "Importazione in corso..."
              : `Importa ${typeInfo.title}`}
          </Button>
        )}

        {/* Progress Bar */}
        {uploading && (
          <Progress
            percent={progress}
            status="active"
            strokeColor={typeInfo.color}
          />
        )}

        {/* Risultato */}
        {result && (
          <>
            <Alert
              message={
                result.success ? "✅ Importazione completata" : "❌ Errore"
              }
              description={
                <div>
                  <p>{result.message}</p>
                  {result.stats && (
                    <div style={{ marginTop: 10 }}>
                      <p>
                        <strong>Statistiche:</strong>
                      </p>
                      <ul style={{ marginBottom: 0 }}>
                        <li>
                          Totale righe: <strong>{result.stats.total}</strong>
                        </li>
                        <li>
                          Importate con successo:{" "}
                          <strong style={{ color: "#52c41a" }}>
                            {result.stats.success}
                          </strong>
                        </li>
                        <li>
                          Fallite:{" "}
                          <strong
                            style={{
                              color:
                                result.stats.failed > 0 ? "#ff4d4f" : "inherit",
                            }}
                          >
                            {result.stats.failed}
                          </strong>
                        </li>
                        {result.stats.newClients > 0 && (
                          <li>
                            Nuovi clienti creati:{" "}
                            <strong style={{ color: "#faad14" }}>
                              {result.stats.newClients}
                            </strong>
                            {result.stats.newClientCodes && (
                              <div
                                style={{
                                  marginTop: 8,
                                  padding: "8px 12px",
                                  background: "#fffbe6",
                                  border: "1px solid #ffe58f",
                                  borderRadius: 4,
                                  fontSize: 13,
                                  color: "#614700",
                                }}
                              >
                                <Text strong style={{ color: "#614700" }}>
                                  Codici:{" "}
                                </Text>
                                <Text
                                  style={{
                                    color: "#614700",
                                    fontFamily: "monospace",
                                  }}
                                >
                                  {result.stats.newClientCodes}
                                </Text>
                              </div>
                            )}
                          </li>
                        )}
                        <li>
                          ID Importazione:{" "}
                          <strong>{result.stats.idTesta}</strong>
                        </li>
                        <li>
                          <Button
                            type="primary"
                            size="large"
                            block
                            onClick={() => router.push("/statistiche")}
                            icon={<CheckCircleOutlined />}
                            style={{
                              background: typeInfo.color,
                              borderColor: typeInfo.color,
                              height: 50,
                              fontSize: 16,
                            }}
                          >
                            {"Visualizza Risultato"}
                          </Button>
                        </li>
                      </ul>
                    </div>
                  )}
                </div>
              }
              type={result.success ? "success" : "error"}
              showIcon
              closable
              onClose={() => {
                setResult(null);
                setFileList([]);
              }}
            />

            {/* Errori */}
            {result.errors && result.errors.length > 0 && (
              <Alert
                message="⚠️ Errori rilevati"
                description={
                  <List
                    size="small"
                    dataSource={result.errors}
                    renderItem={(item: string) => <List.Item>{item}</List.Item>}
                  />
                }
                type="warning"
                showIcon
              />
            )}
          </>
        )}

        {/* Legend */}
        <Card size="small" style={{ background: "#fafafa" }}>
          <Space direction="vertical" size="small">
            <Text strong>ℹ️ Informazioni Importazione:</Text>
            <div style={{ paddingLeft: 20 }}>
              <Text>
                <span style={{ color: "#52c41a", fontWeight: "bold" }}>
                  ● DAXJ (Vendite):
                </span>{" "}
                Codice (A), Ragione Sociale (B), Incassato (N), Provvigioni (O)
              </Text>
              <br />
              <Text>
                <span style={{ color: "#1890ff", fontWeight: "bold" }}>
                  ● AAXJ (Appalto e Servizio):
                </span>{" "}
                Codice (F), Ragione Sociale (G), Incassato (M), Provvigioni (O)
              </Text>
              <br />
              <Text type="secondary" style={{ fontSize: 12 }}>
                💡 Se il cliente non esiste verrà creato automaticamente con la
                ragione sociale dal CSV
              </Text>
            </div>
          </Space>
        </Card>
      </Space>
    </Card>
  );
}

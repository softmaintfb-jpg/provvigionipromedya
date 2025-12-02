"use client";

import { useState, useEffect } from "react";
import { 
  Card, 
  Row, 
  Col, 
  Statistic, 
  Table, 
  Spin, 
  Alert, 
  Typography,
  Tag,
  Space,
  Badge,
  Button,
  Select,
  Radio,
  Divider
} from "antd";
import {
  DollarOutlined,
  PercentageOutlined,
  TeamOutlined,
  BankOutlined,
  UserOutlined,
  TrophyOutlined,
  RiseOutlined,
  ArrowLeftOutlined,
  FilterOutlined,
  ReloadOutlined,
  LineChartOutlined
} from "@ant-design/icons";
import { useRouter } from "next/navigation";
import type { ColumnsType } from "antd/es/table";

const { Title, Text } = Typography;
const { Option } = Select;

interface StatisticheGlobali {
  totaleIncassato: number;
  totaleProvvigioni: number;
  percentualeMedia: number;
  numeroClienti: number;
  numeroRighe: number;
  provvigioniAssistenza: number;
  provvigioniVendite: number;
  numeroAssistenza: number;
  numeroVendite: number;
}

interface StatisticaAzienda {
  codiceAzienda: string;
  descrizioneAzienda: string;
  totaleIncassato: number;
  totaleProvvigioni: number;
  percentualeMedia: number;
  numeroClienti: number;
  provvigioniAssistenza?: number; // aggiungi se non già presente
  provvigioniVendite?: number;    // aggiungi se non già presente
}

interface AssociazioneCliente {
  codiceAzienda: string;
  descrizioneAzienda: string;
  percentualeAssociata: number;
  provvigioniFinali: number;
  daData?: string; // Data di inizio associazione
  aData?: string;  // Data di fine associazione
}

interface StatisticaCliente {
  codiceCliente: string;
  descrizioneCliente: string;
  totaleIncassato: number;
  totaleProvvigioniBase: number;
  percentualeProvvigioneMedia: number;
  numeroAziende: number;
  provvigioniAssistenza: number;
  provvigioniVendite: number;
  associazioni: AssociazioneCliente[];
}

export default function StatistichePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [globali, setGlobali] = useState<StatisticheGlobali | null>(null);
  const [aziende, setAziende] = useState<StatisticaAzienda[]>([]);
  const [clienti, setClienti] = useState<StatisticaCliente[]>([]);
  const [mesiDisponibili, setMesiDisponibili] = useState<any[]>([]);
  
  // Filtri
  const [meseSelezionato, setMeseSelezionato] = useState<string>('all');
  const [tipologiaSelezionata, setTipologiaSelezionata] = useState<string>('all');

  useEffect(() => {
    fetchStatistiche();
  }, [meseSelezionato, tipologiaSelezionata]);

  const fetchStatistiche = async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      if (meseSelezionato !== 'all') params.append('mese', meseSelezionato);
      if (tipologiaSelezionata !== 'all') params.append('tipologia', tipologiaSelezionata);

      const response = await fetch(`/api/statistiche?${params.toString()}`);
      const result = await response.json();

      if (result.success) {
        setGlobali(result.data.globali);
        setAziende(result.data.aziende);
        setClienti(result.data.clienti);
        setMesiDisponibili(result.data.mesiDisponibili);
      } else {
        setError(result.message);
      }
    } catch (err: any) {
      setError("Errore nel caricamento delle statistiche");
    } finally {
      setLoading(false);
    }
  };

  // Colonne Tabella Aziende
  const colonneAziende: ColumnsType<StatisticaAzienda> = [
    {
      title: "#",
      key: "rank",
      width: 60,
      align: "center",
      fixed: "left",
      render: (_, __, index) => (
        <Badge 
          count={index + 1} 
          style={{ 
            backgroundColor: index < 3 ? '#faad14' : '#1890ff',
            fontWeight: 'bold'
          }} 
        />
      )
    },
    {
      title: "Codice",
      dataIndex: "codiceAzienda",
      key: "codiceAzienda",
      width: 100,
      fixed: "left",
      render: (cod) => (
        <Tag color="blue">{cod}</Tag>
      )
    },
    {
      title: "Azienda",
      dataIndex: "descrizioneAzienda",
      key: "descrizioneAzienda",
      width: 250,
      render: (text) => <Text strong>{text}</Text>
    },
    {
      title: "Incassato",
      dataIndex: "totaleIncassato",
      key: "totaleIncassato",
      align: "right",
      width: 150,
      sorter: (a, b) => a.totaleIncassato - b.totaleIncassato,
      render: (val) => (
        <Text style={{ color: '#1890ff', fontWeight: 600 }}>
          € {val.toLocaleString("it-IT", { minimumFractionDigits: 2 })}
        </Text>
      )
    },
    {
      title: "Provvigioni",
      dataIndex: "totaleProvvigioni",
      key: "totaleProvvigioni",
      align: "right",
      width: 150,
      sorter: (a, b) => a.totaleProvvigioni - b.totaleProvvigioni,
      render: (val) => (
        <Text strong style={{ color: '#52c41a' }}>
          € {val.toLocaleString("it-IT", { minimumFractionDigits: 2 })}
        </Text>
      )
    },
    {
      title: "Assistenza",
      dataIndex: "provvigioniAssistenza",
      key: "provvigioniAssistenza",
      align: "right",
      width: 120,
      sorter: (a, b) => (a.provvigioniAssistenza ?? 0) - (b.provvigioniAssistenza ?? 0),
      render: (val) => (
        <Tag color="blue" style={{ fontSize: 11 }}>
          € {(val ?? 0).toLocaleString("it-IT", { minimumFractionDigits: 2 })}
        </Tag>
      )
    },
    {
      title: "Vendite",
      dataIndex: "provvigioniVendite",
      key: "provvigioniVendite",
      align: "right",
      width: 120,
      sorter: (a, b) => (a.provvigioniVendite ?? 0) - (b.provvigioniVendite ?? 0),
      render: (val) => (
        <Tag color="green" style={{ fontSize: 11 }}>
          € {(val ?? 0).toLocaleString("it-IT", { minimumFractionDigits: 2 })}
        </Tag>
      )
    }
  ];

  // Colonne Tabella Clienti
  const colonneClienti: ColumnsType<StatisticaCliente> = [
    {
      title: "#",
      key: "rank",
      width: 60,
      align: "center",
      fixed: "left",
      render: (_, __, index) => {
        if (index < 3) {
          const colors = ['#faad14', '#d9d9d9', '#cd7f32'];
          return <TrophyOutlined style={{ fontSize: 18, color: colors[index] }} />;
        }
        return <Text type="secondary">{index + 1}</Text>;
      }
    },
    {
      title: "Codice",
      dataIndex: "codiceCliente",
      key: "codiceCliente",
      width: 120,
      fixed: "left",
      render: (cod) => <Tag color="green">{cod}</Tag>
    },
    {
      title: "Cliente",
      dataIndex: "descrizioneCliente",
      key: "descrizioneCliente",
      width: 250,
      render: (text) => <Text strong>{text}</Text>
    },
    {
      title: "Ultima Data Fattura",
      dataIndex: "dataFattura",
      key: "dataFattura",
      align: "center",
      width: 140,
      render: (val) => val ? new Date(val).toLocaleDateString('it-IT') : 'N/D'
    },
    {
      title: "Incassato",
      dataIndex: "totaleIncassato",
      key: "totaleIncassato",
      align: "right",
      width: 140,
      sorter: (a, b) => a.totaleIncassato - b.totaleIncassato,
      render: (val) => (
        <Text style={{ color: '#1890ff' }}>
          € {val.toLocaleString("it-IT", { minimumFractionDigits: 2 })}
        </Text>
      )
    },
    {
      title: "Provv. Base",
      dataIndex: "totaleProvvigioniBase",
      key: "totaleProvvigioniBase",
      align: "right",
      width: 140,
      sorter: (a, b) => a.totaleProvvigioniBase - b.totaleProvvigioniBase,
      render: (val) => (
        <Text strong style={{ color: '#52c41a' }}>
          € {val.toLocaleString("it-IT", { minimumFractionDigits: 2 })}
        </Text>
      )
    },
    {
      title: "Assist.",
      dataIndex: "provvigioniAssistenza",
      key: "provvigioniAssistenza",
      align: "right",
      width: 120,
      sorter: (a, b) => a.provvigioniAssistenza - b.provvigioniAssistenza,
      render: (val) => (
        <Tag color="blue" style={{ fontSize: 11 }}>
          € {val.toLocaleString("it-IT", { minimumFractionDigits: 2 })}
        </Tag>
      )
    },
    {
      title: "Vendite",
      dataIndex: "provvigioniVendite",
      key: "provvigioniVendite",
      align: "right",
      width: 120,
      sorter: (a, b) => a.provvigioniVendite - b.provvigioniVendite,
      render: (val) => (
        <Tag color="green" style={{ fontSize: 11 }}>
          € {val.toLocaleString("it-IT", { minimumFractionDigits: 2 })}
        </Tag>
      )
    },
    {
      title: "Aziende",
      dataIndex: "numeroAziende",
      key: "numeroAziende",
      align: "center",
      width: 80,
      sorter: (a, b) => a.numeroAziende - b.numeroAziende,
      render: (val) => (
        <Badge count={val} showZero style={{ backgroundColor: val > 1 ? '#faad14' : '#1890ff' }} />
      )
    }
  ];

  if (loading) {
    return (
      <div style={{ padding: "100px 20px", textAlign: "center" }}>
        <Spin size="large" />
        <div style={{ marginTop: 16 }}>
          <Text type="secondary">Caricamento statistiche...</Text>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: 20 }}>
        <Alert message="Errore" description={error} type="error" showIcon />
      </div>
    );
  }

  return (
    <div style={{ 
      padding: "20px",
      background: '#F0F2F5',
      minHeight: "100vh"
    }}>
      {/* Header */}
      <Card 
        style={{ 
          marginBottom: 20,
          borderRadius: 8,
          boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
          background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
          border: "none"
        }}
        bodyStyle={{ padding: "16px 24px" }}
      >
        <Row align="middle" justify="space-between">
          <Col>
            <Button
              type="text"
              icon={<ArrowLeftOutlined />}
              onClick={() => router.push("/")}
              style={{ 
                fontSize: 16,
                color: "white",
                fontWeight: 500
              }}
            >
              Torna Indietro
            </Button>
          </Col>
          <Col flex={1} style={{ textAlign: "center" }}>
            <Title level={3} style={{ margin: 0, color: "white" }}>
              <LineChartOutlined /> Statistiche Provvigioni
            </Title>
          </Col>
          <Col style={{ width: 140 }} />
        </Row>
      </Card>

      {/* Filtri */}
      <Card
        title={
          <Space>
            <FilterOutlined style={{ color: "#667eea" }} />
            <Text strong style={{ color: "#667eea" }}>Filtri di Ricerca</Text>
          </Space>
        }
        style={{ 
          marginBottom: 20,
          borderRadius: 8,
          boxShadow: "0 2px 8px rgba(0,0,0,0.1)"
        }}
        extra={
          <Button
            icon={<ReloadOutlined />}
            onClick={() => {
              setMeseSelezionato('all');
              setTipologiaSelezionata('all');
            }}
            style={{
              borderColor: "#667eea",
              color: "#667eea"
            }}
          >
            Reset
          </Button>
        }
      >
        <Row gutter={16}>
          <Col xs={24} sm={12} md={10}>
            <Space direction="vertical" size={4} style={{ width: '100%' }}>
              <Text type="secondary" strong>Mese di Riferimento</Text>
              <Select
                value={meseSelezionato}
                onChange={setMeseSelezionato}
                style={{ width: '100%' }}
                placeholder="Seleziona mese"
              >
                <Option value="all">📅 Tutti i mesi</Option>
                {mesiDisponibili.map(mese => (
                  <Option key={mese.value} value={mese.value}>
                    {mese.label}
                  </Option>
                ))}
              </Select>
            </Space>
          </Col>

          <Col xs={24} sm={12} md={10}>
            <Space direction="vertical" size={4} style={{ width: '100%' }}>
              <Text type="secondary" strong>Tipologia</Text>
              <Radio.Group
                value={tipologiaSelezionata}
                onChange={(e) => setTipologiaSelezionata(e.target.value)}
                buttonStyle="solid"
                style={{ width: '100%', display: 'flex' }}
              >
                <Radio.Button value="all" style={{ flex: 1, textAlign: 'center' }}>
                  Tutte
                </Radio.Button>
                <Radio.Button value="assistenza" style={{ flex: 1, textAlign: 'center' }}>
                  🛠️ Appalto e Servizi
                </Radio.Button>
                <Radio.Button value="vendite" style={{ flex: 1, textAlign: 'center' }}>
                  💰 Provvigioni Vendite
                </Radio.Button>
              </Radio.Group>
            </Space>
          </Col>
        </Row>
      </Card>

      {/* Statistiche Globali */}
      {globali && (
        <Card 
          title={
            <Space>
              <RiseOutlined style={{ color: "#667eea" }} />
              <Text strong style={{ color: "#667eea" }}>Panoramica Generale</Text>
            </Space>
          }
          style={{ 
            marginBottom: 20,
            borderRadius: 8,
            boxShadow: "0 2px 8px rgba(0,0,0,0.1)"
          }}
        >
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={12} lg={8}>
              <Card 
                bordered={false} 
                style={{ 
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  borderRadius: 8
                }}
              >
                <Statistic
                  title={<span style={{ color: "rgba(255,255,255,0.9)" }}>Totale Wolters Kluwer SRL</span>}
                  value={globali.totaleIncassato}
                  precision={2}
                  prefix={<DollarOutlined style={{ color: "white" }} />}
                  suffix="€"
                  valueStyle={{ color: 'white', fontSize: 22, fontWeight: 600 }}
                />
              </Card>
             </Col>
             <Col xs={24} sm={12} lg={8}>
              <Card 
                bordered={false} 
                style={{ 
                  background: 'linear-gradient(135deg, #52c41a 0%, #389e0d 100%)',
                  borderRadius: 8
                }}
              >
                <Statistic
                  title={<span style={{ color: "rgba(255,255,255,0.9)" }}>Totale Provvigioni Vendite</span>}
                  value={globali.provvigioniVendite}
                  precision={2}
                  prefix={<DollarOutlined style={{ color: "white" }} />}
                  suffix="€"
                  valueStyle={{ color: 'white', fontSize: 22, fontWeight: 600 }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12} lg={8}>
              <Card 
                bordered={false} 
                style={{ 
                  background: 'linear-gradient(135deg, #1890ff 0%, #0050b3 100%)',
                  borderRadius: 8
                }}
              >
                <Statistic
                  title={<span style={{ color: "rgba(255,255,255,0.9)" }}>Totale Appalto e Servizi</span>}
                  value={globali.provvigioniAssistenza}
                  precision={2}
                  prefix={<DollarOutlined style={{ color: "white" }} />}
                  suffix="€"
                  valueStyle={{ color: 'white', fontSize: 22, fontWeight: 600 }}
                />
              </Card>
            </Col>
          </Row>
        </Card>
      )}

      {/* Statistiche Aziende */}
      <Card 
        title={
          <Space>
            <BankOutlined style={{ color: "#667eea" }} />
            <Text strong style={{ color: "#667eea" }}>Classifica Aziende</Text>
          </Space>
        }
        style={{ 
          marginBottom: 20,
          borderRadius: 8,
          boxShadow: "0 2px 8px rgba(0,0,0,0.1)"
        }}
      >
        <Table
          columns={colonneAziende}
          dataSource={aziende}
          rowKey="codiceAzienda"
          pagination={{ 
            pageSize: 10,
            showSizeChanger: true,
            showTotal: (total) => `Totale: ${total} aziende`
          }}
          scroll={{ x: 1000 }}
          size="middle"
        />
      </Card>

      {/* Statistiche Clienti */}
      <Card 
        title={
          <Space>
            <UserOutlined style={{ color: "#667eea" }} />
            <Text strong style={{ color: "#667eea" }}>Top Clienti con Associazioni</Text>
          </Space>
        }
        style={{
          borderRadius: 8,
          boxShadow: "0 2px 8px rgba(0,0,0,0.1)"
        }}
      >
        <Table
          columns={colonneClienti}
          dataSource={clienti}
          rowKey="codiceCliente"
          pagination={{ 
            pageSize: 20,
            showSizeChanger: true,
            showTotal: (total) => `Totale: ${total} clienti`
          }}
          scroll={{ x: 1200 }}
          size="middle"
          expandable={{
            expandedRowRender: (record) => {
              if (record.associazioni.length === 0) {
                return (
                  <Alert 
                    message="Nessuna associazione azienda" 
                    type="info" 
                    showIcon 
                    style={{ margin: 8 }}
                  />
                );
              }

              return (
                <div style={{ padding: 16, background: '#fafafa', borderRadius: 4 }}>
                    <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                      <Text strong>
                        <BankOutlined /> Associazioni Aziende
                      </Text>
                      <Table
                        columns={[
                          {
                            title: "Azienda",
                            dataIndex: "descrizioneAzienda",
                            key: "descrizioneAzienda",
                            render: (text) => <Text strong>{text}</Text>
                          },
                          {
                            title: "% Associata",
                            dataIndex: "percentualeAssociata",
                            key: "percentualeAssociata",
                            align: "center",
                            width: 120,
                            render: (val) => <Tag color="orange">{val.toFixed(2)}%</Tag>
                          },
                          {
                            title: "Provvigioni Finali",
                            dataIndex: "provvigioniFinali",
                            key: "provvigioniFinali",
                            align: "right",
                            width: 150,
                            render: (val) => (
                              <Text strong style={{ color: '#52c41a' }}>
                                € {val.toLocaleString("it-IT", { minimumFractionDigits: 2 })}
                              </Text>
                            )
                          },
                          {
                            title: "Date Associazione",
                            key: "dateAssociazione",
                            align: "center",
                            render: (_, record) => {
                              const { daData, aData } = record;
                              const formatDate = (dateStr?: string) => {
                                if (!dateStr) return 'N/D';
                                const d = new Date(dateStr);
                                if (isNaN(d.getTime())) return 'N/D';
                                return d.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: '2-digit' });
                              };
                              const da = formatDate(daData);
                              const a = formatDate(aData);
                              return `${da} - ${a}`;
                            }
                          }
                        ]}
                        dataSource={record.associazioni}
                        rowKey="codiceAzienda"
                        pagination={false}
                        size="small"
                        bordered
                      />
                    </Space>
                </div>
              );
            },
            rowExpandable: (record) => record.numeroAziende > 0,
            expandIcon: ({ expanded, onExpand, record }) =>
              record.numeroAziende > 0 ? (
                <Badge 
                  count={record.numeroAziende}
                  style={{ 
                    backgroundColor: expanded ? '#52c41a' : '#1890ff',
                    cursor: 'pointer'
                  }}
                  onClick={e => onExpand(record, e)}
                />
              ) : null
          }}
        />
      </Card>
    </div>
  );
}

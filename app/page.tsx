"use client";

import {
  Layout,
  Card,
  Row,
  Col,
  Button,
  Space,
  Statistic,
  Typography,
  Timeline,
} from "antd";
import {
  LineChartOutlined,
  UploadOutlined,
  UserAddOutlined,
  TeamOutlined,
  BankOutlined,
  FileTextOutlined,
  RiseOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
} from "@ant-design/icons";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";

const { Header, Content } = Layout;
const { Title, Paragraph } = Typography;

export default function Home() {
  const router = useRouter();
  const [stats, setStats] = useState<{
    totalClienti: number;
    totalAziende: number;
    importazioniMese: number;
    ultimaImportazione: string | null;
  }>({
    totalClienti: 0,
    totalAziende: 0,
    importazioniMese: 0,
    ultimaImportazione: null,
  });

  useEffect(() => {
    // Carica statistiche dal backend
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/index');
        const data = await response.json();
        setStats({
          totalClienti: data.totalClienti || 0,
          totalAziende: data.totalAziende || 0,
          importazioniMese: data.importazioniMese || 0,
          ultimaImportazione: data.ultimaImportazione || null,
        });
    } catch (error) {
      console.error("Errore caricamento statistiche:", error);
    }
  };

  const quickActions = [
    {
      title: "Statistiche",
      description: "Visualizza le statistiche",
      icon: <LineChartOutlined style={{ fontSize: 48, color: "#667eea" }} />,
      action: () => router.push("/statistiche"),
      color: "#667eea",
    },
    {
      title: "Gestione Anagrafiche Aziende",
      description: "Gestisci le aziende e le loro configurazioni",
      icon: <BankOutlined style={{ fontSize: 48, color: "#764ba2" }} />,
      action: () => router.push("/aziende"),
      color: "#764ba2",
    },
    {
      title: "Gestione Anagrafiche Clienti",
      description: "Visualizza e modifica l'anagrafica clienti",
      icon: <TeamOutlined style={{ fontSize: 48, color: "#48bb78" }} />,
      action: () => router.push("/clienti"),
      color: "#48bb78",
    },
    {
      title: "Importa CSV | Vendite e Assistenza",
      description:
        "Carica i file CSV delle provvigioni e importa automaticamente i dati",
      icon: <UploadOutlined style={{ fontSize: 48, color: "#ed8936" }} />,
      action: () => router.push("/import"),
      color: "#ed8936",
    },
  ];

  const recentActivities = [
    
    {
      title: "Importazione CSV completata",
      description: "45 righe importate con successo",
      time: "2 ore fa",
      color: "green",
      icon: <CheckCircleOutlined />,
    },
    {
      title: "Nuovi clienti aggiunti",
      description: "12 nuovi clienti inseriti",
      time: "5 ore fa",
      color: "blue",
      icon: <UserAddOutlined />,
    },
    {
      title: "Aggiornamento azienda",
      description: "Configurazione modificata per Promedya S.r.l.",
      time: "1 giorno fa",
      color: "orange",
      icon: <BankOutlined />,
    },
  ];

  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Header
        style={{
          background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
          padding: "0 50px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            height: 64,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <LineChartOutlined style={{ fontSize: 32, color: "white" }} />
            <div>
              <h2 style={{ margin: 0, color: "white", fontSize: 24 }}>
                Promedya | Sistema Gestione Provvigioni
              </h2>
            </div>
          </div>
        </div>
      </Header>

      <Content
        style={{
          padding: 50,
          background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
          minHeight: "calc(100vh - 64px)",
        }}
      >
        <div style={{ maxWidth: 1400, margin: "0 auto" }}>
          {/* Hero Section */}
          <Card
            style={{
              marginBottom: 32,
              borderRadius: 20,
              background: "rgba(255, 255, 255, 0.95)",
              backdropFilter: "blur(10px)",
              boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
            }}
            bordered={false}
          >
            <Row gutter={[32, 32]} align="middle">
              <Col xs={24} lg={12}>
                <Space
                  direction="vertical"
                  size="large"
                  style={{ width: "100%" }}
                >
                  <div>
                    <Title
                      level={1}
                      style={{
                        margin: 0,
                        fontSize: 48,
                        background:
                          "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                        WebkitBackgroundClip: "text",
                        WebkitTextFillColor: "transparent",
                      }}
                    >
                      Benvenuto! 👋
                    </Title>
                    <Paragraph
                      style={{ fontSize: 18, color: "#718096", marginTop: 16 }}
                    >
                      Sistema di gestione provvigioni Promedya. Importa,
                      gestisci e analizza i tuoi dati in modo semplice ed
                      efficace.
                    </Paragraph>
                  </div>
                  <Space size="middle">
                    {/* <Button
                      type="primary"
                      size="large"
                      icon={<UploadOutlined />}
                      onClick={() => router.push("/import")}
                      style={{
                        height: 50,
                        borderRadius: 25,
                        background:
                          "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                        border: "none",
                        fontSize: 16,
                        fontWeight: 600,
                      }}
                    >
                      Nuova Importazione
                    </Button> */}
                    {/* <Button 
                      size="large" 
                      icon={<FileTextOutlined />}
                      onClick={() => router.push('/dashboard')}
                      style={{
                        height: 50,
                        borderRadius: 25,
                        fontSize: 16
                      }}
                    >
                      Visualizza Report
                    </Button> */}
                  </Space>
                </Space>
              </Col>
              <Col xs={24} lg={12}>
                <Row gutter={[16, 16]}>
                  {/* <Col span={12}>
                    <Card
                      style={{
                        borderRadius: 15,
                        borderLeft: "4px solid #667eea",
                        background:
                          "linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)",
                      }}
                    >
                      <Statistic
                        title="Clienti Totali"
                        value={stats.totalClienti}
                        prefix={<TeamOutlined />}
                        valueStyle={{ color: "#667eea", fontWeight: 700 }}
                      />
                    </Card>
                  </Col>
                  <Col span={12}>
                    <Card
                      style={{
                        borderRadius: 15,
                        borderLeft: "4px solid #764ba2",
                        background:
                          "linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)",
                      }}
                    >
                      <Statistic
                        title="Aziende"
                        value={stats.totalAziende}
                        prefix={<BankOutlined />}
                        valueStyle={{ color: "#764ba2", fontWeight: 700 }}
                      />
                    </Card>
                  </Col> */}
                  {/* <Col span={12}>
                    <Card
                      style={{
                        borderRadius: 15,
                        borderLeft: "4px solid #48bb78",
                        background:
                          "linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)",
                      }}
                    >
                      <Statistic
                        title="Import. Mese"
                        value={stats.importazioniMese}
                        prefix={<RiseOutlined />}
                        valueStyle={{ color: "#48bb78", fontWeight: 700 }}
                      />
                    </Card>
                  </Col> */}
                  <Col span={24}>
                    <Card
                      style={{
                        borderRadius: 15,
                        borderLeft: "4px solid #ed8936",
                        background:
                          "linear-gradient(135dx, #f5f7fa 0%, #c3cfe2 100%)",
                      }}
                    >
                      <Statistic
                        title="Ultima Import."
                        value={stats.ultimaImportazione || "N/A"}
                        prefix={<ClockCircleOutlined />}
                        valueStyle={{
                          color: "#ed8936",
                          fontWeight: 900,
                          fontSize: 32,
                        }}
                      />
                    </Card>
                  </Col>
                </Row>
              </Col>
            </Row>
          </Card>

          {/* Quick Actions */}
          <Title
            level={2}
            style={{
              color: "white",
              marginBottom: 24,
              textShadow: "2px 2px 4px rgba(0,0,0,0.2)",
            }}
          >
            Azioni Rapide
          </Title>
          <Row gutter={[24, 24]} style={{ marginBottom: 32 }}>
            {quickActions.map((action, index) => (
              <Col xs={24} sm={12} lg={6} key={index}>
                <Card
                  hoverable
                  style={{
                    borderRadius: 20,
                    height: "100%",
                    transition: "all 0.3s ease",
                    cursor: "pointer",
                    background: "rgba(255, 255, 255, 0.95)",
                    backdropFilter: "blur(10px)",
                    boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
                  }}
                  bodyStyle={{ padding: 32, textAlign: "center" }}
                  onClick={action.action}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = "translateY(-10px)";
                    e.currentTarget.style.boxShadow =
                      "0 20px 40px rgba(0,0,0,0.3)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow =
                      "0 10px 30px rgba(0,0,0,0.2)";
                  }}
                >
                  <div style={{ marginBottom: 16 }}>{action.icon}</div>
                  <Title
                    level={4}
                    style={{ marginBottom: 8, color: action.color }}
                  >
                    {action.title}
                  </Title>
                  <Paragraph
                    style={{ color: "#718096", margin: 0, fontSize: 14 }}
                  >
                    {action.description}
                  </Paragraph>
                </Card>
              </Col>
            ))}
          </Row>

          {/* Recent Activities */}
          
          <Row gutter={[24, 24]}>
      {/*      <Col xs={24} lg={16}>
              <Card
                title={
                  <Space>
                    <FileTextOutlined style={{ color: "#667eea" }} />
                    <span>Guide Rapide</span>
                  </Space>
                }
                style={{
                  borderRadius: 20,
                  background: "rgba(255, 255, 255, 0.95)",
                  backdropFilter: "blur(10px)",
                  boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
                }}
              >
                <Row gutter={[16, 16]}>
                <Col span={8}>
                    <Card
                      hoverable
                      style={{
                        borderRadius: 12,
                        background:
                          "linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)",
                        borderLeft: "4px solid #667eea",
                      }}
                    >
                      <Space direction="vertical" size="small">
                        <UploadOutlined
                          style={{ fontSize: 32, color: "#667eea" }}
                        />
                        <Title level={5} style={{ margin: 0 }}>
                          Import CSV
                        </Title>
                        <Paragraph
                          style={{ fontSize: 12, margin: 0, color: "#718096" }}
                        >
                          Scopri come importare i file CSV delle provvigioni
                        </Paragraph>
                      </Space>
                    </Card>
                  </Col>
                  <Col span={8}>
                    <Card
                      hoverable
                      style={{
                        borderRadius: 12,
                        background:
                          "linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)",
                        borderLeft: "4px solid #764ba2",
                      }}
                    >
                      <Space direction="vertical" size="small">
                        <UserAddOutlined
                          style={{ fontSize: 32, color: "#764ba2" }}
                        />
                        <Title level={5} style={{ margin: 0 }}>
                          Gestione Anagrafiche Clienti
                        </Title>
                        <Paragraph
                          style={{ fontSize: 12, margin: 0, color: "#718096" }}
                        >
                          Impara a gestire l'anagrafica clienti
                        </Paragraph>
                      </Space>
                    </Card>
                  </Col>
                  <Col span={8}>
                    <Card
                      hoverable
                      style={{
                        borderRadius: 12,
                        background:
                          "linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)",
                        borderLeft: "4px solid #48bb78",
                      }}
                    >
                      <Space direction="vertical" size="small">
                        <BankOutlined
                          style={{ fontSize: 32, color: "#48bb78" }}
                        />
                        <Title level={5} style={{ margin: 0 }}>
                          Config. Aziende
                        </Title>
                        <Paragraph
                          style={{ fontSize: 12, margin: 0, color: "#718096" }}
                        >
                          Configura le impostazioni aziendali
                        </Paragraph>
                      </Space>
                    </Card>
                  </Col>
                </Row>
              </Card>
            </Col> */}

            {/* <Col xs={24} lg={8}>
              <Card
                title={
                  <Space>
                    <ClockCircleOutlined style={{ color: "#667eea" }} />
                    <span>Attività Recenti</span>
                  </Space>
                }
                style={{
                  borderRadius: 20,
                  background: "rgba(255, 255, 255, 0.95)",
                  backdropFilter: "blur(10px)",
                  boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
                  height: "100%",
                }}
              >
                <Timeline
                  items={recentActivities.map((activity) => ({
                    color: activity.color,
                    dot: activity.icon,
                    children: (
                      <div>
                        <div style={{ fontWeight: 600, color: "#2d3748" }}>
                          {activity.title}
                        </div>
                        <div style={{ fontSize: 12, color: "#718096" }}>
                          {activity.description}
                        </div>
                        <div
                          style={{
                            fontSize: 11,
                            color: "#a0aec0",
                            marginTop: 4,
                          }}
                        >
                          {activity.time}
                        </div>
                      </div>
                    ),
                  }))}
                />
              </Card>
            </Col> */}
          </Row>
        </div>
      </Content>
    </Layout>
  );
}

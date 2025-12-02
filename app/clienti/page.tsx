"use client";

import { useState, useEffect } from "react";
import {
  Layout,
  Table,
  Input,
  Button,
  Space,
  message,
  Popconfirm,
  Card,
  Typography,
  Tag,
  Badge,
  InputNumber,
  Modal,
  Alert,
  Select,
  Checkbox,
  Form,
} from "antd";
import {
  SearchOutlined,
  DeleteOutlined,
  ReloadOutlined,
  ArrowLeftOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  EditOutlined,
  SaveOutlined,
  CloseOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import { useRouter } from "next/navigation";
import type { ColumnsType } from "antd/es/table";

const { Header, Content } = Layout;
const { Title, Text } = Typography;

interface Associazione {
  id: number;
  id_p: number;
  percentuale: number;
  proprietario: number;
  servizio: number;
  codice_azienda: string;
  desc_azienda: string;
  daData: string | null;
  aData: string | null;
}

interface Cliente {
  id: number;
  codice: string;
  descrizione: string;
  associazioni: Associazione[];
}

interface Azienda {
  id: number;
  codice: string;
  descrizione: string;
}

interface EditingState {
  [key: number]: number;
}

interface EditingDatesState {
  [key: number]: {
    daData: string | null;
    aData: string | null;
  };
}

export default function ClientiPage() {
  const router = useRouter();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [clienti, setClienti] = useState<Cliente[]>([]);
  const [aziende, setAziende] = useState<Azienda[]>([]);
  const [search, setSearch] = useState("");
  const [editingClienteId, setEditingClienteId] = useState<number | null>(null);
  const [editingPercentuali, setEditingPercentuali] = useState<EditingState>({});
  const [editingDates, setEditingDates] = useState<EditingDatesState>({});
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [editDescModalVisible, setEditDescModalVisible] = useState(false);
  const [currentCliente, setCurrentCliente] = useState<Cliente | null>(null);
  const [newAssociazione, setNewAssociazione] = useState({
    id_azienda: null as number | null,
    proprietario: false,
    servizio: false,
  });
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 50,
    total: 0,
  });

  useEffect(() => {
    fetchClienti();
    fetchAziende();
  }, [pagination.current, pagination.pageSize]);

  const fetchClienti = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: pagination.current.toString(),
        pageSize: pagination.pageSize.toString(),
        search: search,
      });

      const res = await fetch(`/api/clienti?${params}`);
      const data = await res.json();

      if (data.success) {
        setClienti(data.data);
        setPagination({
          ...pagination,
          total: data.pagination.total,
        });
      } else {
        message.error(data.error || "Errore caricamento clienti");
      }
    } catch (error) {
      message.error("Errore di connessione");
    } finally {
      setLoading(false);
    }
  };

  const fetchAziende = async () => {
    try {
      const res = await fetch("/api/aziende/list");
      const data = await res.json();
      if (data.success) {
        setAziende(data.data);
      }
    } catch (error) {
      console.error("Error fetching aziende:", error);
    }
  };

  const handleSearch = () => {
    setPagination({ ...pagination, current: 1 });
    fetchClienti();
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await fetch(`/api/clienti?id=${id}`, { method: "DELETE" });
      const data = await res.json();

      if (data.success) {
        message.success("Cliente eliminato");
        fetchClienti();
      } else {
        message.error(data.error || "Errore eliminazione");
      }
    } catch (error) {
      message.error("Errore di connessione");
    }
  };

  const handleStartEditing = (cliente: Cliente) => {
    setEditingClienteId(cliente.id);
    const initialStatePerc: EditingState = {};
    const initialStateDates: EditingDatesState = {};
    
    cliente.associazioni.forEach((ass) => {
      initialStatePerc[ass.id] = ass.percentuale;
      initialStateDates[ass.id] = {
        daData: ass.daData ? ass.daData.split('T')[0] : null, // Formatta la data per input type="date"
        aData: ass.aData ? ass.aData.split('T')[0] : null,
      };
    });
    
    setEditingPercentuali(initialStatePerc);
    setEditingDates(initialStateDates);
  };

  const handleCancelEditing = () => {
    setEditingClienteId(null);
    setEditingPercentuali({});
    setEditingDates({});
  };

  const handlePercentualeChange = (
    associazioneId: number,
    value: number | null
  ) => {
    setEditingPercentuali((prev) => ({
      ...prev,
      [associazioneId]: value || 0,
    }));
  };

  const handleDateChange = (
    associazioneId: number,
    field: 'daData' | 'aData',
    value: string | null
  ) => {
    setEditingDates((prev) => ({
      ...prev,
      [associazioneId]: {
        ...prev[associazioneId],
        [field]: value,
      },
    }));
  };

  const isAssociazioneAttiva = (ass: Associazione): boolean => {
    const now = new Date();
    const daData = ass.daData ? new Date(ass.daData) : null;
    const aData = ass.aData ? new Date(ass.aData) : null;

    if (!daData && !aData) return true; // Sempre attiva se non ci sono date
    if (daData && !aData) return now >= daData; // Attiva da daData in poi
    if (!daData && aData) return now <= aData; // Attiva fino ad aData
    // Se una delle date è null, considera la data odierna per quella data
    const effectiveDaData = daData || now;
    const effectiveAData = aData || now;
    return now >= effectiveDaData && now <= effectiveAData; // Attiva nel range
  };

  const calcolaSommaPercentuali = (
    associazioni: Associazione[],
    useEditing: boolean = false
  ): number => {
    // Filtra solo associazioni ATTIVE
    const associazioniAttive = associazioni.filter(isAssociazioneAttiva);

    if (useEditing && Object.keys(editingPercentuali).length > 0) {
      return associazioniAttive.reduce((sum, a) => {
        return sum + (editingPercentuali[a.id] ?? a.percentuale);
      }, 0);
    }
    return associazioniAttive.reduce((sum, a) => sum + a.percentuale, 0);
  };

  const handleSavePercentuali = async (cliente: Cliente) => {
    const somma = calcolaSommaPercentuali(cliente.associazioni, true);

    if (Math.abs(somma - 100) > 0.01) {
      Modal.error({
        title: "Errore: Somma Percentuali Non Valida",
        content: (
          <div>
            <p>
              <strong>La somma delle percentuali ATTIVE deve essere 100%</strong>
            </p>
            <div style={{ marginTop: 16, background: "#fff7e6", padding: 12, borderRadius: 4 }}>
              <p><strong>Dettagli:</strong></p>
              <ul style={{ marginLeft: 20 }}>
                <li>
                  Somma attuale (solo associazioni attive):{" "}
                  <strong style={{ color: somma > 100 ? "#ff4d4f" : "#faad14" }}>
                    {somma.toFixed(2)}%
                  </strong>
                </li>
                <li>
                  Differenza:{" "}
                  <strong style={{ color: "#ff4d4f" }}>
                    {(somma - 100).toFixed(2)}%
                  </strong>
                </li>
              </ul>
            </div>
            <p style={{ marginTop: 12, color: "#666" }}>
              ⚠️ Solo le associazioni ATTIVE (con date valide) vengono considerate nel calcolo
            </p>
          </div>
        ),
        width: 500,
      });
      return;
    }

    setLoading(true);
    try {
      const updates = Object.entries(editingPercentuali).map(
        async ([id, percentuale]) => {
          const dates = editingDates[parseInt(id)];
          const res = await fetch(`/api/associazioni/${id}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
              percentuale,
              daData: dates?.daData || null,
              aData: dates?.aData || null,
            }),
          });
          return res.json();
        }
      );

      const results = await Promise.all(updates);
      const hasErrors = results.some((r) => !r.success);

      if (hasErrors) {
        message.error("Errore durante il salvataggio di alcune percentuali");
      } else {
        message.success("Tutte le percentuali sono state aggiornate con successo");
        handleCancelEditing();
        fetchClienti();
      }
    } catch (error) {
      message.error("Errore di connessione");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAddModal = (cliente: Cliente) => {
    setCurrentCliente(cliente);
    setNewAssociazione({
      id_azienda: null,
      proprietario: false,
      servizio: false,
    });
    setAddModalVisible(true);
  };

  const handleAddAssociazione = async () => {
    if (!currentCliente || !newAssociazione.id_azienda) {
      message.warning("Seleziona un'azienda");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/associazioni/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          codicecliente: currentCliente.codice,
          id_azienda: newAssociazione.id_azienda,
          proprietario: newAssociazione.proprietario,
          servizio: newAssociazione.servizio,
        }),
      });

      const data = await res.json();

      if (data.success) {
        message.success("Associazione aggiunta con successo (percentuale: 0%)");
        setAddModalVisible(false);
        fetchClienti();
      } else {
        message.error(data.error || "Errore durante l'aggiunta");
      }
    } catch (error) {
      message.error("Errore di connessione");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAssociazione = async (associazioneId: number) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/associazioni/delete/${associazioneId}`, {
        method: 'DELETE',
      });
      const data = await res.json();

      if (data.success) {
        message.success('Associazione eliminata con successo');
        fetchClienti();
      } else {
        message.error(data.error || 'Errore durante l\'eliminazione');
      }
    } catch (error) {
      message.error('Errore di connessione');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenEditDescModal = (cliente: Cliente) => {
    setCurrentCliente(cliente);
    form.setFieldsValue({
      descrizione: cliente.descrizione,
    });
    setEditDescModalVisible(true);
  };

  const handleUpdateDescrizione = async () => {
    if (!currentCliente) return;

    try {
      const values = await form.validateFields();
      setLoading(true);

      const res = await fetch('/api/clienti/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: currentCliente.id,
          descrizione: values.descrizione,
        }),
      });

      const data = await res.json();

      if (data.success) {
        message.success('Descrizione cliente aggiornata');
        setEditDescModalVisible(false);
        fetchClienti();
      } else {
        message.error(data.error || 'Errore durante l\'aggiornamento');
      }
    } catch (error) {
      message.error('Errore durante l\'aggiornamento');
    } finally {
      setLoading(false);
    }
  };

  const associazioniColumns: ColumnsType<Associazione> = [
    {
      title: "Codice Azienda",
      dataIndex: "codice_azienda",
      key: "codice_azienda",
      render: (text) => <strong>{text}</strong>,
    },
    {
      title: "Nome Azienda",
      dataIndex: "desc_azienda",
      key: "desc_azienda",
      ellipsis: true,
    },
    {
      title: "Da Data",
      dataIndex: "daData",
      key: "daData",
      width: 150,
      render: (value, record) => {
        const isEditing = editingClienteId !== null && editingDates[record.id] !== undefined;

        if (isEditing) {
          return (
            <Input
              type="date"
              value={editingDates[record.id]?.daData || ''}
              onChange={(e) => handleDateChange(record.id, 'daData', e.target.value || null)}
              style={{ width: 130 }}
              size="small"
            />
          );
        }

        return value ? new Date(value).toLocaleDateString('it-IT') : <Text type="secondary">-</Text>;
      },
    },
    {
      title: "A Data",
      dataIndex: "aData",
      key: "aData",
      width: 150,
      render: (value, record) => {
        const isEditing = editingClienteId !== null && editingDates[record.id] !== undefined;

        if (isEditing) {
          return (
            <Input
              type="date"
              value={editingDates[record.id]?.aData || ''}
              onChange={(e) => handleDateChange(record.id, 'aData', e.target.value || null)}
              style={{ width: 130 }}
              size="small"
            />
          );
        }

        return value ? new Date(value).toLocaleDateString('it-IT') : <Text type="secondary">-</Text>;
      },
    },
    {
      title: "Stato",
      key: "stato",
      width: 100,
      align: "center",
      render: (_, record) => {
        const attiva = isAssociazioneAttiva(record);
        return attiva ? (
          <Tag color="success">ATTIVA</Tag>
        ) : (
          <Tag color="default">SCADUTA</Tag>
        );
      },
    },
    {
      title: "Percentuale",
      dataIndex: "percentuale",
      key: "percentuale",
      width: 180,
      render: (value, record) => {
        const isEditing =
          editingClienteId !== null &&
          editingPercentuali[record.id] !== undefined;

        if (isEditing) {
          return (
            <InputNumber
              min={0}
              max={100}
              value={editingPercentuali[record.id]}
              onChange={(val) => handlePercentualeChange(record.id, val)}
              style={{ width: 120 }}
              addonAfter="%"
              precision={2}
              size="small"
            />
          );
        }

        return <Tag color="blue">{value}%</Tag>;
      },
    },
    {
      title: "Proprietario",
      dataIndex: "proprietario",
      key: "proprietario",
      width: 120,
      align: "center",
      render: (value) =>
        value === 1 ? (
          <Tag icon={<CheckCircleOutlined />} color="success">
            Sì
          </Tag>
        ) : (
          <Tag icon={<CloseCircleOutlined />} color="default">
            No
          </Tag>
        ),
    },
    {
      title: "Servizio",
      dataIndex: "servizio",
      key: "servizio",
      width: 120,
      align: "center",
      render: (value) =>
        value === 1 ? (
          <Tag icon={<CheckCircleOutlined />} color="processing">
            Sì
          </Tag>
        ) : (
          <Tag icon={<CloseCircleOutlined />} color="default">
            No
          </Tag>
        ),
    },
    {
      title: "Azioni",
      key: "actions",
      width: 100,
      align: "center",
      render: (_, record) => (
        <Popconfirm
          title="Eliminare questa associazione?"
          description="Questa azione non può essere annullata"
          onConfirm={() => handleDeleteAssociazione(record.id)}
          okText="Sì"
          cancelText="No"
        >
          <Button 
            type="link" 
            danger 
            icon={<DeleteOutlined />} 
            size="small"
            disabled={editingClienteId !== null}
          >
            Elimina
          </Button>
        </Popconfirm>
      ),
    },
  ];

  const columns: ColumnsType<Cliente> = [
    {
      title: "ID",
      dataIndex: "id",
      key: "id",
      width: 80,
      sorter: (a, b) => a.id - b.id,
    },
    {
      title: "Codice Cliente",
      dataIndex: "codice",
      key: "codice",
      width: 150,
      sorter: (a, b) => a.codice.localeCompare(b.codice),
      render: (text) => <strong>{text}</strong>,
    },
    {
      title: "Ragione Sociale",
      dataIndex: "descrizione",
      key: "descrizione",
      ellipsis: true,
    },
    {
      title: "Associazioni",
      key: "associazioni_count",
      width: 120,
      align: "center",
      render: (_, record) => (
        <Badge
          count={record.associazioni?.length || 0}
          showZero
          color={record.associazioni?.length > 0 ? "blue" : "default"}
          style={{ fontSize: 14 }}
        />
      ),
    },
    {
      title: "Somma %",
      key: "somma_percentuali",
      width: 100,
      align: "center",
      render: (_, record) => {
        const isEditing = editingClienteId === record.id;
        const somma = calcolaSommaPercentuali(
          record.associazioni || [],
          isEditing
        );
        return (
          <Tag color={somma === 100 ? "success" : "error"}>
            {somma.toFixed(2)}%
          </Tag>
        );
      },
    },
    {
      title: "Azioni",
      key: "actions",
      width:250,
      fixed: "right",
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleOpenEditDescModal(record)}
            size="small"
          >
            Modifica
          </Button>
          <Popconfirm
            title="Eliminare questo cliente?"
            description="Questa azione non può essere annullata"
            onConfirm={() => handleDelete(record.id)}
            okText="Sì"
            cancelText="No"
          >
            <Button type="link" danger icon={<DeleteOutlined />} size="small">
              Elimina
            </Button>
          </Popconfirm>
        </Space>
      ),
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
        > <Button
        type="default"
        icon={<ArrowLeftOutlined />}
        onClick={() => router.push("/")}
        style={{ background: "white" }}
      >
        Indietro
      </Button>
          <Title level={3} style={{ margin: 0, color: "white" }}>
            Clienti e Associazioni Aziende
          </Title>
         
          <Button
            type="default"
            style={{ background: "transparent", border: "none", color: "white" }}
          >
          </Button>
        </div>
      </Header>

      <Content style={{ padding: 50, background: "#f0f2f5" }}>
        <Card>
          <Space direction="vertical" style={{ width: "100%" }} size="large">
            <Space style={{ width: "100%", justifyContent: "space-between" }}>
              <Space>
                <Input
                  placeholder="Cerca per codice o ragione sociale"
                  prefix={<SearchOutlined />}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onPressEnter={handleSearch}
                  style={{ width: 300 }}
                />
                <Button
                  type="primary"
                  icon={<SearchOutlined />}
                  onClick={handleSearch}
                >
                  Cerca
                </Button>
                <Button icon={<ReloadOutlined />} onClick={fetchClienti}>
                  Ricarica
                </Button>
              </Space>
              <Title level={5} style={{ margin: 0 }}>
                Totale: {pagination.total} clienti
              </Title>
            </Space>

            <Table
              columns={columns}
              dataSource={clienti}
              rowKey="id"
              loading={loading}
              pagination={{
                current: pagination.current,
                pageSize: pagination.pageSize,
                total: pagination.total,
                showSizeChanger: true,
                showTotal: (total) => `Totale ${total} clienti`,
                onChange: (page, pageSize) => {
                  setPagination({
                    ...pagination,
                    current: page,
                    pageSize: pageSize || 50,
                  });
                },
              }}
              expandable={{
                expandedRowRender: (record) => {
                  const isEditing = editingClienteId === record.id;
                  const sommaPercentuali = calcolaSommaPercentuali(
                    record.associazioni || [],
                    isEditing
                  );

                  return (
                    <div
                      style={{
                        padding: "16px",
                        background: "#fafafa",
                        borderRadius: 8,
                      }}
                    >
                      {record.associazioni &&
                      record.associazioni.length >= 0 ? (
                        <>
                          <Space
                            style={{
                              marginBottom: 16,
                              width: "100%",
                              justifyContent: "space-between",
                            }}
                          >
                            <Title level={5} style={{ margin: 0 }}>
                              Aziende Associate ({record.associazioni.length})
                            </Title>
                            <Space>
                              <Tag
                                color={
                                  sommaPercentuali === 100 ? "success" : "error"
                                }
                                style={{ fontSize: 14 }}
                              >
                                Somma Totale: {sommaPercentuali.toFixed(2)}%
                                {sommaPercentuali !== 100 && " ⚠️"}
                              </Tag>
                              <Button
                                type="dashed"
                                icon={<PlusOutlined />}
                                onClick={() => handleOpenAddModal(record)}
                                disabled={isEditing}
                              >
                                Aggiungi Azienda
                              </Button>
                              {!isEditing ? (
                                <Button
                                  type="primary"
                                  icon={<EditOutlined />}
                                  onClick={() => handleStartEditing(record)}
                                >
                                  Modifica Percentuali
                                </Button>
                              ) : (
                                <Space>
                                  <Button
                                    type="primary"
                                    icon={<SaveOutlined />}
                                    onClick={() =>
                                      handleSavePercentuali(record)
                                    }
                                    loading={loading}
                                  >
                                    Salva
                                  </Button>
                                  <Button
                                    icon={<CloseOutlined />}
                                    onClick={handleCancelEditing}
                                  >
                                    Annulla
                                  </Button>
                                </Space>
                              )}
                            </Space>
                          </Space>

                          {isEditing && (
                            <Alert
                              message="Modalità Modifica Attiva"
                              description="Modifica le percentuali e assicurati che la somma sia 100% prima di salvare."
                              type="info"
                              showIcon
                              style={{ marginBottom: 16 }}
                            />
                          )}

                          <Table
                            columns={associazioniColumns}
                            dataSource={record.associazioni}
                            rowKey="id"
                            pagination={false}
                            size="small"
                          />
                        </>
                      ) : (
                        <Text type="secondary">
                          Nessuna azienda associata a questo cliente
                        </Text>
                      )}
                    </div>
                  );
                },
                rowExpandable: () => true,
              }}
              scroll={{ x: 1100 }}
            />
          </Space>
        </Card>
      </Content>

      {/* Modal Modifica Descrizione Cliente */}
      <Modal
        title={`Modifica Descrizione Cliente - ${currentCliente?.codice}`}
        open={editDescModalVisible}
        onOk={handleUpdateDescrizione}
        onCancel={() => setEditDescModalVisible(false)}
        okText="Salva"
        cancelText="Annulla"
        confirmLoading={loading}
      >
        <Form form={form} layout="vertical" style={{ marginTop: 20 }}>
          <Form.Item
            label="Ragione Sociale / Descrizione"
            name="descrizione"
            rules={[
              { required: true, message: 'Descrizione obbligatoria' },
              { max: 255, message: 'Massimo 255 caratteri' },
            ]}
          >
            <Input.TextArea
              placeholder="Inserisci la descrizione del cliente"
              rows={3}
              maxLength={255}
            />
          </Form.Item>
        </Form>
      </Modal>
      {/* Modal Aggiungi Associazione */}
      <Modal
        title={`Aggiungi Associazione Azienda - ${currentCliente?.descrizione}`}
        open={addModalVisible}
        onOk={handleAddAssociazione}
        onCancel={() => setAddModalVisible(false)}
        okText="Aggiungi"
        cancelText="Annulla"
        confirmLoading={loading}
      > <Space direction="vertical" style={{ width: "100%" }} size="large">
          <div>
            <Text strong>Seleziona Azienda:</Text>
            <Select
              showSearch
              style={{ width: "100%", marginTop: 8 }}
              placeholder="Cerca e seleziona azienda"
              optionFilterProp="children"
              value={newAssociazione.id_azienda}
              onChange={(value) =>
                setNewAssociazione({ ...newAssociazione, id_azienda: value })
              }
              filterOption={(input, option) =>
                (option?.label ?? "")
                  .toLowerCase()
                  .includes(input.toLowerCase())
              }
              options={aziende.map((az) => ({
                value: az.id,
                label: `${az.codice} - ${az.descrizione}`,
              }))}
            />
          </div>

          <div>
            <Checkbox
              checked={newAssociazione.proprietario}
              onChange={(e) =>
                setNewAssociazione({
                  ...newAssociazione,
                  proprietario: e.target.checked,
                })
              }
            >
              <strong>Proprietario</strong>
            </Checkbox>
          </div>

          <div>
            <Checkbox
              checked={newAssociazione.servizio}
              onChange={(e) =>
                setNewAssociazione({
                  ...newAssociazione,
                  servizio: e.target.checked,
                })
              }
            >
              <strong>Servizio</strong>
            </Checkbox>
          </div>

          <Alert
            message="Percentuale Iniziale"
            description="La percentuale verrà impostata automaticamente a 0%. Modifica le percentuali dopo aver aggiunto l'associazione."
            type="info"
            showIcon
          />
        </Space>
      </Modal>
    </Layout>
  );
}

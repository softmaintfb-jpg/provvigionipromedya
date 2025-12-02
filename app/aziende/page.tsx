'use client';

import { useState, useEffect } from 'react';
import { Layout, Table, Input, Button, Space, message, Popconfirm, Card, Modal, Form, Typography } from 'antd';
import {
  SearchOutlined,
  DeleteOutlined,
  ReloadOutlined,
  ArrowLeftOutlined,
  PlusOutlined,
  EditOutlined,
} from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import type { ColumnsType } from 'antd/es/table';

const { Header, Content } = Layout;
const { Title } = Typography;

interface Azienda {
  id: number;
  codice: string;
  descrizione: string;
}

export default function AziendePage() {
  const router = useRouter();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [aziende, setAziende] = useState<Azienda[]>([]);
  const [search, setSearch] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [editingAzienda, setEditingAzienda] = useState<Azienda | null>(null);
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 50,
    total: 0,
  });

  useEffect(() => {
    fetchAziende();
  }, [pagination.current, pagination.pageSize]);

  const fetchAziende = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: pagination.current.toString(),
        pageSize: pagination.pageSize.toString(),
        search: search,
      });

      const res = await fetch(`/api/aziende?${params}`);
      const data = await res.json();

      if (data.success) {
        setAziende(data.data);
        setPagination({
          ...pagination,
          total: data.pagination.total,
        });
      } else {
        message.error(data.error || 'Errore caricamento aziende');
      }
    } catch (error) {
      message.error('Errore di connessione');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    setPagination({ ...pagination, current: 1 });
    fetchAziende();
  };

  const handleCreate = () => {
    setEditingAzienda(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = (record: Azienda) => {
    setEditingAzienda(record);
    form.setFieldsValue({
      codice: record.codice,
      descrizione: record.descrizione,
    });
    setModalVisible(true);
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const method = editingAzienda ? 'PUT' : 'POST';
      const body = editingAzienda ? { ...values, id: editingAzienda.id } : values;

      const res = await fetch('/api/aziende', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (data.success) {
        message.success(editingAzienda ? 'Azienda aggiornata' : 'Azienda creata');
        setModalVisible(false);
        fetchAziende();
      } else {
        message.error(data.error || 'Errore durante il salvataggio');
      }
    } catch (error) {
      message.error('Errore durante il salvataggio');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await fetch(`/api/aziende?id=${id}`, { method: 'DELETE' });
      const data = await res.json();

      if (data.success) {
        message.success('Azienda eliminata');
        fetchAziende();
      } else {
        message.error(data.error || 'Errore eliminazione');
      }
    } catch (error) {
      message.error('Errore di connessione');
    }
  };

  const columns: ColumnsType<Azienda> = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 80,
      sorter: (a, b) => a.id - b.id,
    },
    {
      title: 'Codice',
      dataIndex: 'codice',
      key: 'codice',
      width: 150,
      sorter: (a, b) => a.codice.localeCompare(b.codice),
      render: (text) => <strong>{text}</strong>,
    },
    {
      title: 'Descrizione',
      dataIndex: 'descrizione',
      key: 'descrizione',
      width:300,
      ellipsis: true,
    },
    {
      title: 'Azioni',
      key: 'actions',
      width: 180,
      fixed: 'right',
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            Modifica
          </Button>
          <Popconfirm
            title="Eliminare questa azienda?"
            description="Questa azione eliminerà anche tutte le associazioni"
            onConfirm={() => handleDelete(record.id)}
            okText="Sì"
            cancelText="No"
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              Elimina
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', padding: '0 50px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 64 }}>
          <Button
            type="default"
            icon={<ArrowLeftOutlined />}
            onClick={() => router.push('/')}
            style={{ background: 'white' }}
          >
            Indietro
          </Button>
          <Title level={3} style={{ margin: 0, color: 'white' }}>
            Gestione Anagrafiche Aziende
          </Title>
          <Button
            type="default"
            style={{ background: 'transparent', border: 'none', color: 'white' }}
          />
        </div>
      </Header>

      <Content style={{ padding: 50, background: '#f0f2f5' }}>
        <Card>
          <Space direction="vertical" style={{ width: '100%' }} size="large">
            <Space style={{ width: '100%', justifyContent: 'space-between' }}>
              <Space>
                <Input
                  placeholder="Cerca per codice o descrizione"
                  prefix={<SearchOutlined />}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onPressEnter={handleSearch}
                  style={{ width: 300 }}
                />
                <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
                  Cerca
                </Button>
                <Button icon={<ReloadOutlined />} onClick={fetchAziende}>
                  Ricarica
                </Button>
              </Space>
              <Space>
                <Title level={5} style={{ margin: 0 }}>
                  Totale: {pagination.total} aziende
                </Title>
                <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
                  Nuova Azienda
                </Button>
              </Space>
            </Space>

            <Table
              columns={columns}
              dataSource={aziende}
              rowKey="id"
              loading={loading}
              pagination={{
                current: pagination.current,
                pageSize: pagination.pageSize,
                total: pagination.total,
                showSizeChanger: true,
                showTotal: (total) => `Totale ${total} aziende`,
                onChange: (page, pageSize) => {
                  setPagination({ ...pagination, current: page, pageSize: pageSize || 50 });
                },
              }}
              scroll={{ x: 1000 }}
            />
          </Space>
        </Card>
      </Content>

      {/* Modal Crea/Modifica Azienda */}
      <Modal
        title={editingAzienda ? 'Modifica Azienda' : 'Nuova Azienda'}
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => setModalVisible(false)}
        okText="Salva"
        cancelText="Annulla"
        width={600}
      >
        <Form form={form} layout="vertical" style={{ marginTop: 20 }}>
          <Form.Item
            label="Codice Azienda"
            name="codice"
            rules={[
              { required: true, message: 'Codice obbligatorio' },
              { max: 50, message: 'Massimo 50 caratteri' },
            ]}
          >
            <Input placeholder="Es: AG001" maxLength={50} />
          </Form.Item>

          <Form.Item
            label="Descrizione / Nome Azienda"
            name="descrizione"
            rules={[
              { required: true, message: 'Descrizione obbligatoria' },
              { max: 255, message: 'Massimo 255 caratteri' },
            ]}
          >
            <Input placeholder="Es: Agenzia Roma Centro" maxLength={255} />
          </Form.Item>
        </Form>
      </Modal>
    </Layout>
  );
}

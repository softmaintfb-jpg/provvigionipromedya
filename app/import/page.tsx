"use client";

import { Layout, Tabs, Button, Space, Typography } from "antd";
import {
  UploadOutlined,
  UserAddOutlined,
  ArrowLeftOutlined,
} from "@ant-design/icons";
import { useRouter } from "next/navigation";
import UploadCsvSection from "./components/UploadCsvSection";
import ImportClientiSection from "./components/ImportClientiSection";

const { Header, Content } = Layout;
const { Title } = Typography;

export default function Home() {
  const router = useRouter();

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
          <Button
            type="default"
            icon={<ArrowLeftOutlined />}
            onClick={() => router.push("/")}
            style={{ background: "white" }}
          >
            Indietro
          </Button>
          <Title level={3} style={{ margin: 0, color: "white" }}>
            Importazione Dati
          </Title>
          <Button
            type="default"
            style={{ background: "transparent", border: "none", color: "white" }}
          />
        </div>
      </Header>

      <Content style={{ padding: 50, background: "#f0f2f5" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <style jsx global>{`
            .custom-tabs .ant-tabs-nav {
              margin-bottom: 0 !important;
            }
            .custom-tabs .ant-tabs-tab {
              background: white !important;
              border: 1px solid #d9d9d9 !important;
              color: rgba(0, 0, 0, 0.65) !important;
            }
            .custom-tabs .ant-tabs-tab-active {
              background: #667eea !important;
              border-color: #667eea !important;
            }
            .custom-tabs .ant-tabs-tab-active .ant-tabs-tab-btn {
              color: white !important;
            }
            .custom-tabs .ant-tabs-tab-active .anticon {
              color: white !important;
            }
            .custom-tabs .ant-tabs-content-holder {
              background: white;
              padding: 24px;
              border: 1px solid #d9d9d9;
              border-top: none;
              border-radius: 0 0 8px 8px;
            }
          `}</style>
          <Tabs
            defaultActiveKey="csv"
            type="card"
            size="large"
            className="custom-tabs"
            items={[
              {
                key: "csv",
                label: (
                  <Space>
                    <UploadOutlined />
                    <span>Importa CSV Provvigioni</span>
                  </Space>
                ),
                children: <UploadCsvSection />,
              },
              {
                key: "clienti",
                label: (
                  <Space>
                    <UserAddOutlined />
                    <span>Importa Clienti Excel</span>
                  </Space>
                ),
                children: <ImportClientiSection />,
              },
            ]}
          />
        </div>
      </Content>
    </Layout>
  );
}

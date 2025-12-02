import { AntdRegistry } from '@ant-design/nextjs-registry';
import { ConfigProvider } from 'antd';
import itIT from 'antd/locale/it_IT';
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Promedya - Importazione CSV',
  description: 'Sistema di importazione provvigioni da file CSV',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <body style={{ margin: 0 }}>
        <AntdRegistry>
          <ConfigProvider
            locale={itIT}
            theme={{
              token: {
                colorPrimary: '#6366f1',
                borderRadius: 8,
              },
            }}
          >
            {children}
          </ConfigProvider>
        </AntdRegistry>
      </body>
    </html>
  );
}
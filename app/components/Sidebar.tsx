import {
  HomeOutlined,
  TeamOutlined,
  BankOutlined,
  ImportOutlined,
  LinkOutlined,
  BarChartOutlined // ← AGGIUNGI ICONA
} from "@ant-design/icons";
import Link from "next/link";

const menuItems = [
  {
    key: "/",
    icon: <HomeOutlined />,
    label: <Link href="/">Dashboard</Link>,
  },
  {
    key: "/clienti",
    icon: <TeamOutlined />,
    label: <Link href="/clienti">Clienti</Link>,
  },
  {
    key: "/aziende",
    icon: <BankOutlined />,
    label: <Link href="/aziende">Aziende</Link>,
  },
  {
    key: "/import",
    icon: <ImportOutlined />,
    label: <Link href="/import">Importazione CSV</Link>,
  },
  {
    key: "/associazioni",
    icon: <LinkOutlined />,
    label: <Link href="/associazioni">Associazioni</Link>,
  },
  {
    key: "/statistiche", // ← NUOVA VOCE
    icon: <BarChartOutlined />,
    label: <Link href="/statistiche">Statistiche</Link>,
  },
];

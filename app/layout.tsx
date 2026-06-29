import "./globals.css";

export const metadata = {
  title: "Notas do Grupo",
  description: "Salvar e listar notas simples para o grupo.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}

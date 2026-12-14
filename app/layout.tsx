import "./style.css";
export const metadata = { title: "LeadRevive AI | Sales workspace" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

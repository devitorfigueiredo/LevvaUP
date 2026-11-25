import { MenuInferior } from "./MenuInferior";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div style={{ maxWidth: 480, margin: "0 auto", padding: "16px 16px calc(88px + env(safe-area-inset-bottom))" }}>
        {children}
      </div>
      <MenuInferior />
    </>
  );
}

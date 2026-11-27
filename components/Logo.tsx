// Duas versões do logo; o CSS (.logo-cla/.logo-esc) mostra a do tema ativo.
export function Logo({ altura = 48 }: { altura?: number }) {
  const w = Math.round((altura * 300) / 125);
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="logo-cla" src="/marca/logo-claro.svg" alt="LevvaUp" width={w} height={altura} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="logo-esc" src="/marca/logo-escuro.svg" alt="LevvaUp" width={w} height={altura} />
    </>
  );
}

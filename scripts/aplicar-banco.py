# Aplica no Supabase as migrações que faltam (supabase/migrations), pelo terminal.
# Pede a senha do banco escondida (getpass); nada é gravado em disco nem impresso.
# Uso (na pasta levvaup): python scripts/aplicar-banco.py [ref-do-projeto]
import getpass, subprocess, sys, urllib.parse

REF = sys.argv[1] if len(sys.argv) > 1 else "hvoxjdhrttbveyulyfyh"  # levvaup-teste
JA_APLICADAS = ["0001", "0002", "0003", "0004"]  # aplicadas à mão no SQL Editor na E1
HOSTS = ["aws-1-sa-east-1.pooler.supabase.com", "aws-0-sa-east-1.pooler.supabase.com"]

def cli(args, url, mostrar=True):
    r = subprocess.run(["npx", "supabase", *args, f"--remote={url}"], capture_output=True, text=True, shell=True)
    saida = (r.stdout + r.stderr).replace(url, "<conexão>")
    if mostrar:
        print(saida.strip())
    return r.returncode, saida

def main():
    print(f"Projeto: {REF}")
    senha = getpass.getpass("Senha do banco (Supabase > Project Settings > Database), não aparece na tela: ")
    if not senha:
        sys.exit("Senha vazia. Nada foi feito.")
    s = urllib.parse.quote(senha, safe="")
    url = None
    for host in HOSTS:
        tentativa = f"postgresql://postgres.{REF}:{s}@{host}:5432/postgres"
        cod, saida = cli(["migration", "list"], tentativa, mostrar=False)
        if cod == 0:
            url = tentativa
            print(f"Conectado via {host}.")
            break
        if "password authentication failed" in saida:
            sys.exit("Senha incorreta. Nada foi feito.")
    if not url:
        sys.exit("Não consegui conectar. Nada foi feito.")
    cod, saida = cli(["migration", "list"], url, mostrar=False)
    if "0001" in saida and "|" in saida and not any(f"{v} | {v}" in saida.replace(" ", " ") for v in JA_APLICADAS):
        print("Marcando 0001–0004 como já aplicadas (foram aplicadas à mão na E1)...")
        cli(["migration", "repair", "--status", "applied", *JA_APLICADAS], url)
    print("Aplicando as migrações pendentes...")
    cod, _ = cli(["migration", "up", "--include-all"], url)
    print("\nPronto." if cod == 0 else "\nFalhou: nada da migração que deu erro foi gravado. Me mostre a mensagem acima.")
    input("Enter para fechar.")

if __name__ == "__main__":
    main()

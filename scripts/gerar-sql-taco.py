"""Gera supabase/migrations/0007_taco.sql a partir de supabase/dados/taco-4ed.json (TACO 4ª ed.).

Uso: python -I scripts/gerar-sql-taco.py   (só biblioteca padrão; falha se algum alimento ficar sem categoria)
Categoria = grupo TACO + palavras-chave explícitas (aves, bovinas, suínas, tubérculos, verduras, temperos).
"""
import json
import pathlib
import sys
from collections import Counter

RAIZ = pathlib.Path(__file__).resolve().parent.parent
ENTRADA = RAIZ / "supabase" / "dados" / "taco-4ed.json"
SAIDA = RAIZ / "supabase" / "migrations" / "0007_taco.sql"

MACROS = ["energia_kcal", "proteina_g", "lipidio_g", "carboidrato_g", "fibra_g", "sodio_mg"]

DIRETO = {
    "Cereais e derivados": "cereais",
    "Frutas e derivados": "frutas",
    "Gorduras e óleos": "gorduras",
    "Pescados e frutos do mar": "pescados",
    "Leite e derivados": "leite",
    "Bebidas (alcoólicas e não alcoólicas)": "bebidas",
    "Ovos e derivados": "ovos",
    "Produtos açucarados": "doces",
    "Alimentos preparados": "preparacoes",
    "Leguminosas e derivados": "leguminosas",
    "Nozes e sementes": "oleaginosas",
    "Outros alimentos industrializados": "industrializados",
}

# Carnes e derivados: ordem importa (Linguiça, frango → aves).
CARNE_TEMPERO = {"Caldo de carne, tablete", "Caldo de galinha, tablete"}
AVES = ["frango", "peru", "pato", "codorna", "chester", "galinha"]
BOVINAS = ["bovin", "boi", "quibe", "croquete, de carne"]
SUINAS = ["porco", "lombo", "pernil", "toucinho", "linguiça", "presunto", "apresuntado", "mortadela", "salame", "bacon"]

# Verduras, hortaliças e derivados: tubérculos (e derivados de mandioca/polvilho), folhas, o resto é legume.
TUBERCULOS = ["batata", "mandioca", "inhame", "cará", "mandioquinha", "puba", "polvilho", "pão, de queijo"]
FOLHAS = {"Alface", "Couve", "Rúcula", "Agrião", "Espinafre", "Repolho", "Chicória", "Almeirão", "Acelga",
          "Mostarda", "Catalonha", "Taioba", "Serralha", "Caruru", "Alfavaca", "Manjericão", "Salsa",
          "Cebolinha", "Coentro"}

# Miscelâneas: temperos por palavra-chave, o resto é industrializado.
TEMPEROS = {"Sal", "Shoyu", "Tempero a base de sal", "Pimenta", "Canela", "Cravo"}


def tem(nome, chaves):
    n = nome.lower()
    return any(k in n for k in chaves)


def categoria(a):
    g, nome = a["grupo_taco"], a["nome"]
    primeira = nome.split(",")[0].strip()
    if g in DIRETO:
        return DIRETO[g]
    if g == "Carnes e derivados":
        if nome in CARNE_TEMPERO:
            return "temperos"
        if tem(nome, AVES):
            return "aves"
        if tem(nome, BOVINAS):
            return "carnes-bovinas"
        if tem(nome, SUINAS):
            return "carnes-suinas"
        return None
    if g == "Verduras, hortaliças e derivados":
        if tem(nome, TUBERCULOS):
            return "tuberculos"
        return "verduras" if primeira in FOLHAS else "legumes"
    if g == "Miscelâneas":
        return "temperos" if primeira in TEMPEROS else "industrializados"
    return None


def txt(v):
    return "null" if v is None else "'" + str(v).replace("'", "''") + "'"


def num(v):
    return "null" if v is None else repr(float(v))


def linha(a, cat):
    n = a["nutrientes_100g"]
    outros = {k: v for k, v in n.items() if k not in MACROS}
    tracos = "array[" + ", ".join(txt(t) for t in a["tracos"]) + "]::text[]" if a["tracos"] else "'{}'::text[]"
    campos = [txt(a["taco_numero"]), txt(cat), txt(a["nome"]), txt(a["estado"]), txt(a["preparo"])]
    campos += [num(n[k]) for k in MACROS]
    campos += [txt(json.dumps(outros, ensure_ascii=False, separators=(",", ":"))), tracos]
    return "  (" + ", ".join(campos) + ")"


def principal():
    dados = json.loads(ENTRADA.read_text(encoding="utf-8"))
    alimentos = dados["alimentos"]
    sem = [(a["taco_numero"], a["nome"], a["grupo_taco"]) for a in alimentos if categoria(a) is None]
    if sem:
        sys.exit("Alimentos sem categoria: " + repr(sem))
    numeros = [a["taco_numero"] for a in alimentos]
    assert len(numeros) == len(set(numeros)) == 597, "esperava 597 alimentos com número TACO único"
    # Espelha os checks >= 0 da 0006 (carboidrato fica de fora: a TACO calcula por diferença).
    negativos = [(a["taco_numero"], k) for a in alimentos for k in MACROS
                 if k != "carboidrato_g" and (a["nutrientes_100g"][k] or 0) < 0]
    assert not negativos, negativos

    # Autoverificação das regras com casos conhecidos.
    por_nome = {a["nome"]: categoria(a) for a in alimentos}
    for nome, esperado in [
        ("Frango, peito, sem pele, cru", "aves"), ("Lingüiça, frango, crua", "aves"),
        ("Lingüiça, porco, crua", "carnes-suinas"), ("Carne, bovina, picanha, com gordura, crua", "carnes-bovinas"),
        ("Quibe, frito", "carnes-bovinas"), ("Caldo de galinha, tablete", "temperos"),
        ("Couve, manteiga, crua", "verduras"), ("Couve-flor, crua", "legumes"),
        ("Batata, doce, cozida", "tuberculos"), ("Farinha, de mandioca, crua", "tuberculos"),
        ("Sal, grosso", "temperos"), ("Café, pó, torrado", "industrializados"),
        ("Arroz, tipo 1, cozido", "cereais"),
    ]:
        assert por_nome[nome] == esperado, (nome, por_nome[nome], esperado)

    contagem = Counter(categoria(a) for a in alimentos)
    linhas = ",\n".join(linha(a, categoria(a)) for a in sorted(alimentos, key=lambda a: a["taco_numero"]))
    sql = f"""-- GERADO por scripts/gerar-sql-taco.py a partir de supabase/dados/taco-4ed.json. Não editar à mão.
-- TACO 4ª ed. (NEPA/UNICAMP, 2011): {len(alimentos)} alimentos, por 100 g, status 'revisao' até aprovação.
-- null = indisponível; traços gravados como 0 e listados em `tracos`. Idempotente: (fonte_id, fonte_ref) único.
-- Cada linha gera uma versão em conteudo_versoes (autor null), base para restaurar a primeira edição.
-- Categorias: {", ".join(f"{k} {v}" for k, v in sorted(contagem.items()))}

insert into public.alimentos (fonte_id, fonte_ref, categoria_id, nome, estado, preparo, porcao_ref_g,
  {", ".join(MACROS)}, outros_nutrientes, tracos, status)
select f.id, v.ref, c.id, v.nome, v.estado, v.preparo, 100,
  {", ".join("v." + m for m in MACROS)}, v.outros::jsonb, v.tracos, 'revisao'
from (values
{linhas}
) as v (ref, cat, nome, estado, preparo, {", ".join(MACROS)}, outros, tracos)
join public.fontes f on f.sigla = 'TACO'
join public.categorias c on c.tipo = 'alimento' and c.slug = v.cat
on conflict (fonte_id, fonte_ref) do nothing;

-- Falha (e desfaz) se alguma linha não entrou, por exemplo categoria ausente.
do $$
begin
  if (select count(*) from public.alimentos a join public.fontes f on f.id = a.fonte_id where f.sigla = 'TACO') <> {len(alimentos)} then
    raise exception 'Importação da TACO incompleta';
  end if;
end $$;
"""
    SAIDA.write_text(sql, encoding="utf-8", newline="\n")
    print(f"{SAIDA.name}: {len(alimentos)} alimentos, {SAIDA.stat().st_size} bytes")
    for k, v in sorted(contagem.items(), key=lambda kv: -kv[1]):
        print(f"  {k}: {v}")


if __name__ == "__main__":
    principal()

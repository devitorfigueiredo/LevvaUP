# Converte a planilha oficial TACO 4ª ed. (NEPA/UNICAMP, 2011) em supabase/dados/taco-4ed.json.
# Fonte: https://www.nepa.unicamp.br/publicacoes/tabela-taco-excel/  (aba "CMVCol taco3", valores por 100 g)
# Uso: python -I scripts/converter-taco.py caminho/taco.xlsx supabase/dados/taco-4ed.json
# Regras: número → valor; "Tr" (traço) → 0 e registrado em "tracos"; "NA" (não aplicável) → 0;
# vazio, "*" ou qualquer outro texto → null (indisponível). Nada é estimado.
import sys, json, re, zipfile
import xml.etree.ElementTree as ET

NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
ABA = "CMVCol taco3"

COLUNAS = {  # índice da coluna → (campo, unidade)
    2: ("umidade_pct", "%"), 3: ("energia_kcal", "kcal"), 5: ("proteina_g", "g"), 6: ("lipidio_g", "g"),
    7: ("colesterol_mg", "mg"), 8: ("carboidrato_g", "g"), 9: ("fibra_g", "g"), 10: ("cinzas_g", "g"),
    11: ("calcio_mg", "mg"), 12: ("magnesio_mg", "mg"), 14: ("manganes_mg", "mg"), 15: ("fosforo_mg", "mg"),
    16: ("ferro_mg", "mg"), 17: ("sodio_mg", "mg"), 18: ("potassio_mg", "mg"), 19: ("cobre_mg", "mg"),
    20: ("zinco_mg", "mg"), 21: ("retinol_mcg", "mcg"), 22: ("re_mcg", "mcg"), 23: ("rae_mcg", "mcg"),
    24: ("tiamina_mg", "mg"), 25: ("riboflavina_mg", "mg"), 26: ("piridoxina_mg", "mg"),
    27: ("niacina_mg", "mg"), 28: ("vitamina_c_mg", "mg"),
}
PRINCIPAIS = {"energia_kcal", "proteina_g", "carboidrato_g", "lipidio_g", "fibra_g", "sodio_mg"}

def col_idx(ref):
    n = 0
    for ch in re.match(r"[A-Z]+", ref).group():
        n = n * 26 + ord(ch) - 64
    return n - 1

def linhas_da_aba(caminho, aba):
    z = zipfile.ZipFile(caminho)
    comp = [
        "".join(t.text or "" for t in si.iter("{%s}t" % NS["m"]))
        for si in ET.fromstring(z.read("xl/sharedStrings.xml")).findall("m:si", NS)
    ]
    nomes = [s.get("name") for s in ET.fromstring(z.read("xl/workbook.xml")).find("m:sheets", NS)]
    x = ET.fromstring(z.read(f"xl/worksheets/sheet{nomes.index(aba) + 1}.xml"))
    for row in x.find("m:sheetData", NS):
        vals = {}
        for c in row:
            v = c.find("m:v", NS)
            if v is not None:
                vals[col_idx(c.get("r"))] = comp[int(v.text)] if c.get("t") == "s" else v.text
        if vals:
            yield [vals.get(j) for j in range(max(vals) + 1)]

def valor(bruto):
    if bruto is None:
        return None, False
    s = str(bruto).strip()
    if s == "Tr":
        return 0.0, True
    if s == "NA":
        return 0.0, False
    try:
        return round(float(s.replace(",", ".")), 4), False
    except ValueError:
        return None, False

ESTADOS = ["cru", "crua", "cozido", "cozida", "frito", "frita", "assado", "assada", "grelhado", "grelhada",
           "refogado", "refogada", "torrado", "torrada", "desidratado", "desidratada", "enlatado", "enlatada"]

def estado_e_preparo(nome):
    partes = [p.strip().lower() for p in nome.split(",")]
    for p in partes[1:]:
        for e in ESTADOS:
            if p == e or p.startswith(e + " "):
                return ("cru" if e in ("cru", "crua") else "preparado"), p
    return None, None

def converter(entrada):
    grupo, alimentos = None, []
    for l in linhas_da_aba(entrada, ABA):
        num, desc = (l + [None, None])[:2]
        if num and str(num).strip().isdigit() and desc:
            nutr, tracos = {}, []
            for idx, (campo, _u) in COLUNAS.items():
                v, tr = valor(l[idx] if idx < len(l) else None)
                nutr[campo] = v
                if tr:
                    tracos.append(campo)
            estado, preparo = estado_e_preparo(desc)
            alimentos.append({
                "taco_numero": int(num), "nome": desc.strip(), "grupo_taco": grupo,
                "estado": estado, "preparo": preparo, "nutrientes_100g": nutr, "tracos": tracos,
                "principais_indisponiveis": sorted(c for c in PRINCIPAIS if nutr.get(c) is None),
            })
        elif num and not desc and not str(num).strip().isdigit() and len([c for c in l if c]) == 1:
            grupo = str(num).strip()
    return alimentos

if __name__ == "__main__":
    dados = converter(sys.argv[1])
    assert len(dados) >= 500, f"esperava mais de 500 alimentos, veio {len(dados)}"
    nums = [a["taco_numero"] for a in dados]
    assert len(nums) == len(set(nums)), "número TACO repetido"
    assert all(a["grupo_taco"] for a in dados), "alimento sem grupo"
    arroz = next(a for a in dados if a["taco_numero"] == 1)
    assert arroz["nome"] == "Arroz, integral, cozido" and round(arroz["nutrientes_100g"]["energia_kcal"]) == 124
    saida = {
        "fonte": "TACO — Tabela Brasileira de Composição de Alimentos, 4ª edição revisada e ampliada. NEPA/UNICAMP, 2011.",
        "url": "https://www.nepa.unicamp.br/publicacoes/tabela-taco-excel/",
        "base": "valores por 100 g de parte comestível",
        "legenda": {"null": "indisponível (não analisado na TACO)", "tracos": "traço (Tr) registrado como 0"},
        "alimentos": dados,
    }
    with open(sys.argv[2], "w", encoding="utf-8", newline="\n") as f:
        json.dump(saida, f, ensure_ascii=False, indent=1)
    print(len(dados), "alimentos;", "grupos:", sorted({a["grupo_taco"] for a in dados}))

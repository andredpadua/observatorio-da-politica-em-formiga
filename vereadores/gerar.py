#!/usr/bin/env python3
"""Gera vereadores.js (aba "Vereadores") com os dados do sistema da Câmara de Formiga (SAPL).

Uso: python3 vereadores/gerar.py     (de qualquer pasta; só usa a biblioteca padrão e o curl)
Se algo falhar no meio, o vereadores.js antigo fica como estava.

A Câmara de Formiga não publica o voto de cada vereador em campo próprio. O nome sai de duas fontes:
  1. curadoria.json > votos: quando a observação do registro diz quem votou contra ou a favor;
  2. votação unânime + lista de presença da reunião, tirando o presidente quando os votos são um a menos que os presentes.
O que não fecha entra só na conta de "sem nome".
"""
import collections, datetime, difflib, json, pathlib, re, subprocess, sys, time, unicodedata
from concurrent.futures import ThreadPoolExecutor

AQUI = pathlib.Path(__file__).resolve().parent
API = "https://sapl.formiga.mg.leg.br/api/"
SITE = "https://sapl.formiga.mg.leg.br/"
LEGISLATURA, INICIO = 2, "2025-01-01"            # 20ª legislatura (2025 a 2028)
CADEIRAS, DERRUBA = 10, 6                        # 10 vereadores; derrubar veto exige maioria absoluta
HOJE = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=3)).date().isoformat()
CUR = json.loads((AQUI / "curadoria.json").read_text(encoding="utf-8"))

# ---------- leitura da API ----------
def baixar(caminho):
    for n in range(6):
        r = subprocess.run(["curl", "-sSf", "--compressed", "-m", "60", API + caminho], capture_output=True, text=True)
        try:
            return json.loads(r.stdout)
        except ValueError:
            time.sleep(1 + n)
    raise RuntimeError(f"SAPL não respondeu: {caminho} {r.stderr.strip()}")

def tudo(caminho, filtro=""):
    itens, pagina = [], 1
    while True:
        d = baixar(f"{caminho}/?page_size=100&page={pagina}&o=id{filtro}")   # sem ordem fixa, o SAPL repete e pula registros entre páginas
        itens += d["results"]
        if not d["pagination"]["next_page"]:
            unicos = len({x["id"] for x in itens})
            if unicos != d["pagination"]["total_entries"]:
                raise RuntimeError(f"{caminho}: vieram {unicos} de {d['pagination']['total_entries']} registros")
            return itens
        pagina += 1

anos = range(int(INICIO[:4]), int(HOJE[:4]) + 1)
pedidos = {
    "parlamentares": ("parlamentares/parlamentar",), "filiacoes": ("parlamentares/filiacao",),
    "mandatos": ("parlamentares/mandato", f"&legislatura={LEGISLATURA}"), "mesas": ("parlamentares/mesadiretora",),
    "na_mesa": ("parlamentares/composicaomesa",), "cargos": ("parlamentares/cargomesa",),
    "comissoes": ("comissoes/comissao",), "periodos": ("comissoes/periodo",), "composicoes": ("comissoes/composicao",),
    "participacoes": ("comissoes/participacao",), "cargos_com": ("comissoes/cargocomissao",),
    "autores": ("base/autor",), "autorias": ("materia/autoria",), "anexadas": ("materia/anexada",),
    "votacoes": ("sessao/registrovotacao",), "sessoes": ("sessao/sessaoplenaria", f"&legislatura={LEGISLATURA}"),
    "ordem": ("sessao/ordemdia",), "expediente": ("sessao/expedientemateria",),
    "presenca_ordem": ("sessao/presencaordemdia",), "presenca_sessao": ("sessao/sessaoplenariapresenca",),
    **{f"materias{a}": ("materia/materialegislativa", f"&ano={a}") for a in anos},
    **{f"normas{a}": ("norma/normajuridica", f"&ano={a}") for a in anos},
}
with ThreadPoolExecutor(5) as ex:
    D = dict(zip(pedidos, ex.map(lambda p: tudo(*p), pedidos.values())))

por_id = lambda nome: {x["id"]: x for x in D[nome]}
materias = {m["id"]: m for a in anos for m in D[f"materias{a}"]}
normas = [n for a in anos for n in D[f"normas{a}"]]
tipo = lambda i: materias[i]["tipo"]
ROTULO = {1: "PL", 2: "PL Complementar", 5: "Emenda à Lei Orgânica"}
VETO, SUBST = 7, {11: 1, 12: 2, 26: 1, 27: 2}    # substitutivo -> tipo do projeto que ele troca
EMENDA, INDICACAO, MOCAO, REQUERIMENTO = 9, 13, 15, 14

# ---------- textos ----------
def sem_acento(t):
    return re.sub(r"\W+", " ", unicodedata.normalize("NFD", t or "").encode("ascii", "ignore").decode().lower()).strip()
def frase(ementa):
    t = " ".join((ementa or "").split()).strip("“”\" ")
    r = re.search(r"cr[ée]dito (?:suplementar|especial|adicional)", t, re.I)
    v = re.search(r"R\$ ?([\d.]+,\d\d)", t)
    if r and v:                                  # crédito no orçamento: diz o valor e, quando há, a secretaria
        s = re.search(r"(Secretaria Municipal d[eao]s? [A-ZÁ-Ú][\wÀ-ÿ]+(?:(?:,| e| de| do| da)? [A-ZÁ-Ú][\wÀ-ÿ]+)*)", t[v.end():])
        return f"Verba extra de R$ {re.sub(',00$', '', v[1])} no orçamento" + (f" ({s[1].replace('Municipal ', '')})" if s else "")
    letras = [c for c in t if c.isalpha()]
    if letras and sum(c.isupper() for c in letras) / len(letras) > .6:
        t = t.capitalize()
        for nome in ("Formiga", "Minas Gerais", "Câmara Municipal", "Poder Executivo", "SUS"):
            t = re.sub(nome, nome, t, flags=re.I)
    t = re.split(r",? e dá outras providências|\(?Encaminhad[oa] através", t, flags=re.I)[0].strip(" .(”“\"")
    t = re.sub(r"^Dispõe sobre (a |o |as |os )?", "", t)
    t = t[:1].upper() + t[1:]
    return t if len(t) <= 170 else t[:167].rsplit(" ", 1)[0] + "…"

titulo = lambda i: CUR["titulos"].get(str(i)) or frase(materias[i]["ementa"])
rotulo = lambda i: f"{ROTULO[tipo(i)]} {materias[i]['numero']}/{materias[i]['ano']}"
def no_genero(cargo, sexo):
    cargo = " ".join(cargo.split()).replace("Primeiro-", "1º ").replace("Segundo-", "2º ")
    if sexo == "F":
        cargo = cargo.replace("º Secretário", "ª Secretária")
        cargo = re.sub(r"^Relator\b", "Relatora", cargo)
    p, *resto = cargo.split(" ")
    return " ".join([p.capitalize() if p[0].isalpha() else p] + [x.lower() for x in resto]).replace("-Presidente", "-presidente")

# ---------- ligação entre substitutivo/veto e projeto ----------
achar = {(tipo(i), m["numero"], m["ano"]): i for i, m in materias.items()}
principal = {}
for x in D["anexadas"]:
    p, f = x["materia_principal"], x["materia_anexada"]
    if p in materias and f in materias and not x["data_desanexacao"] and (tipo(f) == VETO or tipo(f) in SUBST) and tipo(p) in ROTULO:
        principal[f] = p
for i, m in materias.items():
    if i in principal:
        continue
    if tipo(i) in SUBST:                         # substitutivo leva o mesmo número do projeto
        p = achar.get((SUBST[tipo(i)], m["numero"], m["ano"]))
        if p: principal[i] = p
    elif tipo(i) == VETO:                        # veto sem anexo: lê o número do projeto na ementa
        r = re.search(r"Projeto\s*(de Lei)?\s*(Complementar)?\s*n\s*º?\s*0*(\d+)/(\d{4})", " ".join(m["ementa"].split()), re.I)
        p = r and achar.get((2 if r[2] else 1, int(r[3]), int(r[4])))
        if p: principal[i] = p
vetos = {p: v for v, p in principal.items() if tipo(v) == VETO}
troca = collections.defaultdict(list)
for f, p in principal.items():
    if tipo(f) in SUBST: troca[p].append(f)

# ---------- vereadores ----------
P, comissoes = por_id("parlamentares"), por_id("comissoes")
cargos, cargos_com, periodos = por_id("cargos"), por_id("cargos_com"), por_id("periodos")
vale = lambda ini, fim, dia=HOJE: ini <= dia and (not fim or fim >= dia)
def mesa_em(dia):
    return next((m for m in D["mesas"] if vale(m["data_inicio"], m["data_fim"], dia)), None)
def presidente(dia):
    m = mesa_em(dia) or mesa_em(dia[:4] + "-06-30")
    return next((c["parlamentar"] for c in D["na_mesa"] if m and c["mesa_diretora"] == m["id"] and cargos[c["cargo"]]["descricao"] == "Presidente"), None)
mesa = mesa_em(HOJE)
na_mesa = {c["parlamentar"]: cargos[c["cargo"]]["descricao"] for c in D["na_mesa"] if mesa and c["mesa_diretora"] == mesa["id"]}
nova = CUR.get("mesa_nova") or {}
if nova and nova["inicio"] <= HOJE < nova["inicio"][:4] + "-12-32" and not (mesa and mesa["data_inicio"][:4] == nova["inicio"][:4]):
    na_mesa = {int(k): v for k, v in nova["cargos"].items()}      # já tomou posse, mas o SAPL ainda não mostra
futuro = {int(k): v for k, v in nova["cargos"].items()} if nova and nova["inicio"] > HOJE else {}

ultima = {}                                       # composição em vigor de cada comissão
for c in D["composicoes"]:
    p, k = periodos[c["periodo"]], comissoes[c["comissao"]]
    if vale(p["data_inicio"], p["data_fim"]) and k["ativa"] and not (k["data_fim_comissao"] and k["data_fim_comissao"] < HOJE):
        if c["comissao"] not in ultima or p["data_inicio"] > periodos[ultima[c["comissao"]]["periodo"]]["data_inicio"]:
            ultima[c["comissao"]] = c
vigentes = {c["id"]: c["comissao"] for c in ultima.values()}
ORDEM = {"Presidente": 0, "Relator": 1, "Membro": 2, "Membro suplente": 3, "Suplente": 3}
em_comissao = collections.defaultdict(dict)
for p in D["participacoes"]:
    if p["composicao"] in vigentes and not p["data_desligamento"]:
        nome = re.sub(r"\s+", " ", comissoes[vigentes[p["composicao"]]]["nome"]).strip(" .").replace("Comissão Permanente", "Comissão")
        em_comissao[p["parlamentar"]][nome] = cargos_com[p["cargo"]]["nome"]

no_mandato = {m["parlamentar"] for m in D["mandatos"]}
de_autor = {a["id"]: a["object_id"] for a in D["autores"] if a["tipo"] == 2 and a["object_id"] in no_mandato}
EXECUTIVO = {a["id"] for a in D["autores"] if a["id"] in (2, 18)}      # Poder Executivo e Coronel Laércio
autoria, assinam, da_prefeitura = collections.defaultdict(dict), collections.defaultdict(set), set()
for a in D["autorias"]:
    v, m = de_autor.get(a["autor"]), a["materia"]
    if m not in materias: continue
    if v:
        autoria[v][m] = True
        assinam[m].add(v)
    elif a["autor"] in EXECUTIVO:
        da_prefeitura.add(m)

# ---------- votações de projetos e vetos ----------
sessoes = por_id("sessoes")
sessao_de = {("o", o["id"]): o["sessao_plenaria"] for o in D["ordem"]} | {("e", o["id"]): o["sessao_plenaria"] for o in D["expediente"]}
presentes = collections.defaultdict(set)
for p in D["presenca_sessao"]: presentes[p["sessao_plenaria"]].add(p["parlamentar"])
na_ordem = collections.defaultdict(set)
for p in D["presenca_ordem"]: na_ordem[p["sessao_plenaria"]].add(p["parlamentar"])
presentes.update(na_ordem)                        # na votação vale a presença na ordem do dia
regs = collections.defaultdict(list)
for r in D["votacoes"]:
    i = r["materia"]
    if i not in materias or r["tipo_resultado_votacao"] not in (2, 3, 4, 5, 7): continue
    s = sessao_de.get(("o", r["ordem"])) or sessao_de.get(("e", r["expediente"]))
    if s not in sessoes: continue
    contra = r["tipo_resultado_votacao"] == 7
    alvo = principal.get(i, i) if tipo(i) in SUBST else i
    if tipo(alvo) in ROTULO and contra and alvo in vetos and not r["numero_votos_sim"]:
        alvo = vetos[alvo]                        # veto votado com o número do projeto
    if tipo(alvo) == VETO or tipo(alvo) in ROTULO:
        regs[alvo].append((sessoes[s]["data_inicio"], r["id"], s, r))
votacoes, sem_nome, aprovado, rejeitado = [], 0, {}, {}
for i, rs in regs.items():
    dia, _, s, r = max(rs, key=lambda x: x[:2])   # a votação mais recente
    veto, sim, nao, abst = tipo(i) == VETO, r["numero_votos_sim"], r["numero_votos_nao"], r["numero_abstencoes"]
    caiu = r["tipo_resultado_votacao"] == 7 or re.match(r"\s*rejeitad", r["observacao"] or "", re.I)
    if veto and caiu and not nao: sim, nao = 0, sim            # registro lançado como "aprovada", mas o texto diz que o veto caiu
    if not veto: (rejeitado if caiu else aprovado)[i] = dia
    nomes, pres = CUR["votos"].get(str(i)), presentes.get(s, set())
    if nomes and nomes["dia"] == dia:
        v = {str(k): x for x in "SNA" for k in nomes.get(x, [])}
    elif abst or (sim and nao):
        v = {}
    else:
        n, chefe = sim + nao, presidente(dia)
        quem = pres if len(pres) == n else pres - {chefe} if len(pres) == n + 1 and chefe in pres else set()
        v = {str(k): "S" if sim else "N" for k in sorted(quem)}
    if len(v) != sim + nao + abst or not v:
        sem_nome += 1
        continue
    p = principal.get(i) if veto else i
    res = ("Veto derrubado" if nao >= DERRUBA else "Veto mantido") if veto else ("Rejeitado" if caiu else "Aprovado")
    parcial = veto and "parcial" in materias[i]["ementa"].lower()
    votacoes.append({"id": i, "veto": veto, "r": f"Veto {'parcial ' if parcial else ''}ao {rotulo(p)}" if p and veto else rotulo(i) if not veto else materias[i]["__str__"],
                     "t": titulo(p) if p else frase(materias[i]["ementa"]), "d": dia, "res": res,
                     "pl": f"{sim} a {nao}" + (f", com {abst} {'abstenção' if abst == 1 else 'abstenções'}" if abst else ""),
                     "pref": i in da_prefeitura, "v": v})
for x in CUR["votacoes_noticia"]:                 # votações que o sistema ainda não registrou, contadas pela Câmara em notícia
    if x["id"] not in regs: votacoes.append(x)
votacoes.sort(key=lambda x: (x["d"], x["id"]), reverse=True)

# ---------- situação dos projetos de vereadores ----------
meus = sorted({m for v in autoria.values() for m in v if tipo(m) in ROTULO})
curta = lambda d: "/".join(reversed(d.split("-")))
pauta = collections.defaultdict(list)
for o in D["ordem"]:
    if o["data_ordem"] <= HOJE: pauta[principal.get(o["materia"], o["materia"])].append(o["data_ordem"])
def lei(i):
    k = str(i)
    if k in CUR["leis"]: return next((n for n in normas if n["id"] == CUR["leis"][k]), None)
    e, m = sem_acento(materias[i]["ementa"])[:110], materias[i]
    if len(e) < 45: return None
    tipos = {1: {4}, 2: {3}, 5: {2}}[tipo(i)]
    nota = lambda n: difflib.SequenceMatcher(None, e, sem_acento(n["ementa"])[:110], autojunk=False).ratio()
    c = sorted(((nota(n), n["id"], n) for n in normas if n["tipo"] in tipos and n["data"] > m["data_apresentacao"]), key=lambda x: x[:2], reverse=True)
    return c[0][2] if c and c[0][0] >= .88 and (len(c) == 1 or c[0][0] - c[1][0] > .04) else None
def situacao(i):
    if i in rejeitado and i not in aprovado: return "fora", "Rejeitado em plenário", ""
    n = lei(i)
    if n:
        nome = {4: "Lei", 3: "Lei Complementar", 2: "Emenda à Lei Orgânica"}[n["tipo"]]
        num = n["numero"].replace(".", "").split("/")[0]
        return "lei", f"Virou {nome} nº {num[:-3] + '.' if len(num) > 3 else ''}{num[-3:]}, de {n['data'][:4]}", f"{SITE}norma/{n['id']}"
    if str(i) in CUR["situacoes"]: return tuple(CUR["situacoes"][str(i)])
    if i in aprovado: return "and", f"Aprovado pela Câmara em {curta(aprovado[i])}", ""
    if not materias[i]["em_tramitacao"]: return "fora", "Tramitação encerrada", ""
    if pauta[i]: return "and", f"Esteve na pauta de votação de {curta(max(pauta[i]))}", ""
    return "and", "Em tramitação", ""
sit = {i: situacao(i) for i in meus}
projetos = {i: {"r": rotulo(i), "t": titulo(i), "d": materias[i]["data_apresentacao"], "s": sit[i][0], "st": sit[i][1],
                **({"lei": sit[i][2]} if sit[i][2] else {}), "n": len(assinam[i])} for i in meus}

# ---------- perfis ----------
perfis = []
(AQUI / "fotos").mkdir(exist_ok=True)
for m in D["mandatos"]:
    if not vale(m["data_inicio_mandato"], m["data_fim_mandato"]): continue
    k = m["parlamentar"]; q = P[k]
    fora = m["tipo_afastamento"]
    foto = AQUI / "fotos" / f"{k}.jpg"           # as fotos da Câmara são PNG sem fundo: convertidas à mão para JPG
    conta = collections.Counter({EMENDA: "eme", INDICACAO: "ind", MOCAO: "moc", REQUERIMENTO: "req"}.get(tipo(x), "") for x in autoria[k])
    sigla, extenso = CUR["partidos"][str(k)]
    perfis.append({"id": k, "nome": CUR["nomes"].get(str(k), q["nome_parlamentar"]), "completo": q["nome_completo"], "sexo": q["sexo"],
        "partido": sigla, "partidoNome": extenso,
        "foto": f"vereadores/fotos/{k}.jpg" if foto.exists() else "", "url": f"{SITE}parlamentar/{k}", "bio": CUR["bios"].get(str(k), ""),
        "ativo": not fora, "estado": "Afastado do mandato" if fora else "", "suplente": not m["titular"], "desde": m["data_inicio_mandato"],
        "mesa": no_genero(na_mesa[k], q["sexo"]) if k in na_mesa else "", "mesaNova": no_genero(futuro[k], q["sexo"]) if k in futuro else "",
        "comissoes": sorted(([no_genero(c, q["sexo"]), n] for n, c in em_comissao[k].items()), key=lambda x: (ORDEM.get(x[0].replace("Relatora", "Relator").split(" ")[0] if "suplente" not in x[0] else "Suplente", 9), x[1])),
        "autor": sorted((i for i in autoria[k] if tipo(i) in ROTULO), key=lambda i: (projetos[i]["d"], i), reverse=True),
        "outras": {x: conta[x] for x in ("eme", "ind", "moc", "req")}})
perfis.sort(key=lambda p: unicodedata.normalize("NFD", p["nome"]).encode("ascii", "ignore").lower())

# ---------- conferência e gravação ----------
erros = []
if len([p for p in perfis if p["ativo"]]) != CADEIRAS: erros.append(f"{len([p for p in perfis if p['ativo']])} vereadores em exercício (a Câmara tem {CADEIRAS})")
if len(votacoes) < 150: erros.append(f"só {len(votacoes)} votações com nome")
if len(projetos) < 150: erros.append(f"só {len(projetos)} projetos")
if erros:
    sys.exit("vereadores.js NÃO foi atualizado: " + "; ".join(erros))
dados = {"atualizado": HOJE, "mesaNova": nova.get("inicio", "") if futuro else "", "mesaNovaFonte": nova.get("fonte", "") if futuro else "",
         "semNome": sem_nome, "votosAte": max(r[0] for rs in regs.values() for r in rs), "perfis": perfis, "projetos": projetos, "votacoes": votacoes}
linhas = ",\n".join(f"{json.dumps(k)}:" + (("[\n" + ",\n".join(json.dumps(x, ensure_ascii=False, separators=(",", ":")) for x in v) + "\n]") if isinstance(v, list)
    else json.dumps(v, ensure_ascii=False, separators=(",", ":"))) for k, v in dados.items())
(AQUI.parent / "vereadores.js").write_text("/* Gerado por vereadores/gerar.py com dados do SAPL da Câmara de Formiga. Não edite à mão. */\nconst PERFIS = {\n" + linhas + "\n};\n", encoding="utf-8")
print(f"vereadores.js: {len(perfis)} perfis, {len(projetos)} projetos, {len(votacoes)} votações com nome, {sem_nome} só com o placar, registros até {dados['votosAte']}.")
faltam = [f"{i} ({rotulo(i)}): {materias[i]['ementa'][:140]}" for i in projetos if str(i) not in CUR["titulos"]]
print("Sem título simples em curadoria.json:", *(faltam or ["nenhum"]), sep="\n  ")

/* Aba Emendas (pedida pelo André em 2026-12-22): emendas parlamentares recebidas pela cidade, ano a ano.
   Dados em emendas/dados.js, gerado por emendas.py; textos à mão em emendas/curadoria.json. Igual nos 12 sites de cidade.
   O ano novo aparece sozinho, com um botão por ano, assim que os dados trouxerem a primeira emenda dele. */
(() => {
 const D = document.getElementById("emendas"); if (!D || typeof EMENDAS === "undefined") return;
 const cidade = D.dataset.cidade, anos = Object.keys(EMENDAS.anos).sort().reverse(), PASSO = 12;
 const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
 const link = (u, t) => /^https:\/\//.test(u || "") ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t);
 const cheio = v => "R$ " + Math.round(v).toLocaleString("pt-BR");
 const curto = v => {
  const f = (n, c) => n.toLocaleString("pt-BR", {maximumFractionDigits: c});
  return v >= 999500 ? `R$ ${f(v / 1e6, 1)} ${Math.round(v / 1e5) / 10 >= 2 ? "milhões" : "milhão"}` : v >= 1000 ? `R$ ${f(v / 1000, 0)} mil` : cheio(v);
 };
 const mes = m => m ? "janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro".split(" ")[+m.slice(4) - 1] + " de " + m.slice(0, 4) : "";
 const data = d => d.split("-").reverse().join("/");
 const limpa = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
 const soma = L => L.reduce((s, x) => s + x.pago, 0);
 const lista = q => q.length > 4 ? q.slice(0, 4).join(", ") + ` e mais ${q.length - 4}` : q.length > 1 ? q.slice(0, -1).join(", ") + " e " + q.at(-1) : q[0];
 const DESTINO = {P: "Prefeitura", E: "Entidades", S: "Escolas estaduais", O: "Polícia e outros órgãos do Estado"};
 /* em janeiro, enquanto a Prefeitura não receber nada do ano novo, abre no anterior */
 let ano = anos.find(a => EMENDAS.anos[a].some(x => x.g === "P" && x.pago)) || anos[0], filtro = "", busca = "", mostra = PASSO;

 const selo = x => x.esf === "F" || /Total/.test(x.situacao) ? ["ok", "Paga"] : x.pago ? ["pend", "Paga em parte"] : x.situacao === "Empenhado" ? ["pend", "Reservada, falta pagar"] : ["ini", "Aprovada, falta pagar"];
 const cartao = x => {
  const [c, t] = selo(x), falta = x.previsto > x.pago + 1;
  return `<div><p class="topo"><span class="em-tipo">Emenda ${x.esf === "F" ? "federal" : "estadual"}${x.pix ? ", Pix" : ""}</span><span class="st ${c}">${t}</span></p>
   <h3>${cheio(x.pago || x.previsto)} <small>${esc(x.autor)}${x.partido ? ` (${esc(x.partido)})` : ""}</small></h3>
   <p class="quem">${esc(x.cargo)}</p>
   <dl><div><dt>Para quem</dt><dd>${esc(x.para)}</dd></div>
   <div><dt>Para quê</dt><dd>${x.oque.length ? x.oque.map(esc).join("; ") + (x.mais ? ` e mais ${x.mais}` : "") : "Sem descrição na fonte"}</dd></div>
   <div><dt>Quem intermediou</dt>${x.ponte ? `<dd>${esc(lista(x.ponte.quem))}, segundo ${link(x.ponte.url, x.ponte.fonte)}</dd>` : `<dd class="nao">Não informado</dd>`}</div>
   ${x.pago && falta ? `<div><dt>Falta pagar</dt><dd>${cheio(x.previsto - x.pago)}</dd></div>` : ""}</dl>
   <p class="src">${x.esf === "F" ? `Último pagamento em ${mes(x.mes)}. ${link(x.url, "Portal da Transparência")}` : `Indicação ${esc(x.id.slice(1))}. ${link(x.url, "Portal de Emendas de Minas")}`}</p></div>`;
 };
 const deComissao = x => `<div><p class="topo"><span class="em-tipo">Registro do Congresso</span></p><h3>${curto(x.pago)} <small>${esc(lista(x.ponte.quem))}</small></h3><p class="quem">Pediu${x.ponte.quem.length > 1 ? "ram" : ""} à ${esc(x.autor.replace("Bancada", "bancada"))}</p>
   <dl><div><dt>Para quem</dt><dd>${esc(x.para)}</dd></div><div><dt>Para quê</dt><dd>${esc(x.oque[0] || "Sem descrição na fonte")}</dd></div></dl><p class="src">${link(x.ponte.url, x.ponte.fonte[0].toUpperCase() + x.ponte.fonte.slice(1))}</p></div>`;
 const deFonte = p => `<div><p class="topo"><span class="em-tipo">${esc(p.data || "")}</span></p><h3>${p.valor ? curto(p.valor) + " " : ""}<small>${esc(p.quem)}</small></h3><p class="quem">${esc(p.acao[0].toUpperCase() + p.acao.slice(1))}</p>
   <dl><div><dt>Para quê</dt><dd>${esc(p.titulo)}</dd></div><div><dt>O que diz a fonte</dt><dd>${esc(p.texto)}</dd></div></dl><p class="src">${p.fontes.map(f => link(f.url, f.nome)).join(" · ")}</p></div>`;

 function pagina(){
  const L = EMENDAS.anos[ano], P = L.filter(x => x.g === "P"), E = L.filter(x => x.g === "E"), falta = P.filter(x => x.previsto > x.pago + 1);
  const total = soma(P), F = soma(P.filter(x => x.esf === "F")), G = {};
  for (const x of P) if (x.pago) (G[x.autor] ??= {v: 0, p: x.partido}).v += x.pago;
  const R = Object.entries(G).sort((a, b) => b[1].v - a[1].v), mx = R[0]?.[1].v || 1, com = L.filter(x => x.ponte), pontes = EMENDAS.pontes.filter(p => String(p.ano) === ano);
  D.innerHTML = `<header class="hero band"><div class="wrap">
  <div><p class="kick">Emendas parlamentares em ${esc(cidade)}</p>
   <h1>${total ? `${curto(total)} para a Prefeitura em ${ano}` : `Nada pago à Prefeitura em ${ano} até agora`}</h1>
   <p class="lead">${total ? "É o dinheiro que deputados e senadores mandaram de Brasília e de Belo Horizonte e que já foi pago." : "As emendas do ano estão na lista abaixo, com a situação de cada uma."} ${R[0] ? `Quem mais mandou foi ${/^(Comissão|Bancada)/.test(R[0][0]) ? "a " : /^Bloco/.test(R[0][0]) ? "o " : ""}${esc(R[0][0])}${R[0][1].p ? ` (${esc(R[0][1].p)})` : ""}, com ${curto(R[0][1].v)}.` : ""}</p>
   ${anos.length > 1 ? `<div class="chips" role="group" aria-label="Ano">${anos.map(a => `<button type="button" class="chip" data-ano="${a}" aria-pressed="${a === ano}">${a}</button>`).join("")}</div>` : ""}</div>
  <div class="fig"><h2>Quem mandou mais para a Prefeitura</h2><div class="bars">${R.slice(0, 8).map(([k, {v}], n) => `<div class="bar wide"><span>${esc(k)}</span><i class="${n ? "" : "hi"}" style="width:${(v / mx * 100).toFixed(1)}%"></i><span>${curto(v).replace(/ milh(ão|ões)/, " mi")}</span></div>`).join("")}</div>
   <p class="src" style="margin:12px 0 0">Soma das emendas pagas à Prefeitura em ${ano}.</p></div>
 </div></header>
 <main>
  <section class="s band"><div class="wrap"><h2 class="sec">Em números</h2><p class="sub">Dados federais de ${data(EMENDAS.federais)} e estaduais de ${data(EMENDAS.estaduais)}.</p>
   <div class="kpis">${[
    [F, "de emendas federais", "Indicadas por deputados federais, senadores, bancadas e comissões do Congresso. Dinheiro pago à Prefeitura."],
    [total - F, "de emendas estaduais", "Indicadas por deputados e bancadas da Assembleia de Minas. Dinheiro pago à Prefeitura."],
    [falta.reduce((s, x) => s + x.previsto - x.pago, 0), "ainda para chegar", `Emendas estaduais já aprovadas para a Prefeitura e não pagas por inteiro: ${falta.length}.`],
    [soma(E), "para entidades da cidade", "Associações, fundações e consórcios com sede aqui. Parte pode ser gasta em outros municípios. Não entra na soma da Prefeitura."]
   ].filter(k => k[0] >= 1).map(([v, r, d]) => `<div class="kpi"><b>${curto(v)}</b><span>${r}</span><p>${d}</p></div>`).join("")}</div></div></section>
  <section class="s band"><div class="wrap"><h2 class="sec">Quem fez a ponte</h2>
   <p class="sub">Nas emendas de comissão, o Congresso registra qual deputado ou senador fez o pedido. Nas outras, o nome do vereador ou do deputado que intermediou só aparece quando um documento ou uma reportagem conta.</p>
   ${com.length + pontes.length ? `<div class="items">${pontes.map(deFonte).join("")}${com.map(deComissao).join("")}</div>` : `<p>Nenhuma emenda de ${ano} em ${esc(cidade)} tem intermediário registrado.</p>`}</div></section>
  <section class="s band" id="em-todas"><div class="wrap"><h2 class="sec">Todas as emendas de ${ano}</h2><p class="sub">Da maior para a menor, com quem designou, o valor e o destino.</p>
   <label class="em-busca">Procurar por deputado, entidade ou assunto<input type="search" autocomplete="off" value="${esc(busca)}"></label>
   <div class="chips">${["", "P", "E", "S", "O"].filter(g => !g || L.some(x => x.g === g)).map(g => `<button type="button" class="chip" data-g="${g}" aria-pressed="${g === filtro}">${g ? DESTINO[g] : "Todas"}</button>`).join("")}</div>
   <p class="em-conta" aria-live="polite"></p><div class="items" id="em-lista">${L.map(cartao).join("")}</div><button type="button" class="chip em-mais">Ver mais</button></div></section>
  <section class="s band"><div class="wrap"><h2 class="sec">Como ler</h2><div class="cols">
   <div><h3>O que é uma emenda</h3><p>É a parte do orçamento federal ou estadual que cada deputado ou senador decide para onde vai: uma obra, um hospital, um equipamento.</p></div>
   <div><h3>Emenda Pix</h3><p>O dinheiro federal cai direto na conta da Prefeitura, sem convênio. A Prefeitura precisa publicar um plano dizendo em que vai gastar.</p></div>
   <div><h3>Quando entra na conta</h3><p>As federais aparecem quando o dinheiro é pago, mesmo que a emenda seja de um ano anterior. As estaduais aparecem desde a aprovação.</p></div>
   <div><h3>De onde vêm os dados</h3><p>${link("https://portaldatransparencia.gov.br/emendas", "Portal da Transparência")}, do governo federal, e ${link("https://dados.mg.gov.br/dataset/portal_emendas_estaduais", "Dados Abertos de Minas")}, do governo estadual. A atualização é semanal.</p></div>
  </div></div></section>
 </main>`;
  aplica();
 }
 /* os cartões ficam todos na página (a Lupa pesquisa neles); aqui só se escolhe quais aparecem */
 function aplica(){
  const L = EMENDAS.anos[ano], P = limpa(busca).split(/\s+/).filter(Boolean), C = D.querySelector("#em-lista").children;
  let n = 0, v = 0;
  L.forEach((x, i) => {
   const t = limpa([x.autor, x.partido, x.cargo, x.para, ...x.oque, ...(x.ponte?.quem || [])].join(" "));
   const ok = (!filtro || x.g === filtro) && P.every(p => t.includes(p));
   if (ok) { n++; v += x.pago; }
   C[i].hidden = !ok || n > mostra;
  });
  D.querySelector(".em-conta").textContent = n ? `${n} emenda${n > 1 ? "s" : ""}, ${curto(v)} já pago${v >= 2e6 || v < 999500 ? "s" : ""}.` : "Nenhuma emenda com esse filtro.";
  const m = D.querySelector(".em-mais"); m.hidden = n <= mostra; if (n > mostra) m.textContent = `Ver mais (faltam ${n - mostra})`;
  for (const b of D.querySelectorAll("[data-g]")) b.setAttribute("aria-pressed", b.dataset.g === filtro);
 }
 D.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.ano) { ano = b.dataset.ano; filtro = busca = ""; mostra = PASSO; pagina(); D.querySelector(`[data-ano="${ano}"]`).focus(); }
  else if ("g" in b.dataset) { filtro = b.dataset.g; mostra = PASSO; aplica(); }
  else if (b.matches(".em-mais")) { const C = [...D.querySelectorAll("#em-lista > div:not([hidden])")].at(-1); mostra += 24; aplica(); let p = C.nextElementSibling; while (p?.hidden) p = p.nextElementSibling; if (p) { p.tabIndex = -1; p.focus({preventScroll: true}); } }
 });
 D.addEventListener("input", e => { if (e.target.matches(".em-busca input")) { busca = e.target.value; mostra = PASSO; aplica(); } });
 pagina();
})();

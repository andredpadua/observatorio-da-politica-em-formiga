/* Faixa "Últimas" da cidade (pedido do André em 2026-12-23). Igual nos 12 sites; a cidade vem de data-cidade na seção.
   As manchetes são colhidas a cada 5 minutos pelo repositório do site de Minas (.github/scripts/ultimas_cidades.py). */
(() => {
 const S = document.getElementById("ultimas"); if (!S) return;
 const UL = document.getElementById("ult-list"), B = document.getElementById("ult-mais");
 const FONTE = `https://raw.githubusercontent.com/andredpadua/observatorio-de-minas-gerais/ultimas/cidade-${S.dataset.cidade}.json`;
 const NOMES = {camara: "Câmara", prefeitura: "Prefeitura", dinheiro: "Dinheiro público", demandas: "Serviços", hoje: "Política"};
 const POUCAS = 5, VALIDADE = 3 * 864e5; /* manchete com mais de três dias sai, mesmo se a coleta parar */
 let todas = [], aberto = false;
 const fmt = (d, o) => new Intl.DateTimeFormat("pt-BR", {timeZone: "America/Sao_Paulo", ...o}).format(d);
 const dia = d => fmt(d, {dateStyle: "short"});
 function quando(d){
  const h = fmt(d, {hour: "2-digit", minute: "2-digit"}), agora = Date.now();
  return dia(d) === dia(agora) ? h : dia(d) === dia(agora - 864e5) ? "ontem " + h : fmt(d, {day: "2-digit", month: "2-digit"});
 }
 const el = (tag, classe, texto) => { const e = document.createElement(tag); e.className = classe; e.textContent = texto; return e; };
 function desenha(){
  UL.replaceChildren(...todas.slice(0, aberto ? todas.length : POUCAS).map(i => {
   const li = document.createElement("li"), d = new Date(i.data);
   const t = el("time", "", quando(d)); t.dateTime = i.data;
   const g = el("a", "tag", NOMES[i.aba] || NOMES.hoje); g.href = "#" + (NOMES[i.aba] ? i.aba : "hoje");
   const a = el("a", "tit", i.titulo); a.href = i.url; a.target = "_blank"; a.rel = "noopener";
   a.append(el("span", "fon", i.fonte || ""));
   li.append(t, g, a);
   return li;
  }));
  B.hidden = todas.length <= POUCAS;
  B.textContent = aberto ? "Ver menos" : "Ver mais manchetes";
  S.hidden = !todas.length;
 }
 const vale = i => i && typeof i.titulo === "string" && /^https?:\/\//.test(i.url) && Date.now() - new Date(i.data) < VALIDADE;
 async function busca(){
  try {
   const r = await fetch(FONTE + "?t=" + Math.floor(Date.now() / 120000), {cache: "no-store"});
   if (!r.ok) return;
   const j = await r.json();
   if (Array.isArray(j.itens)) { todas = j.itens.filter(vale); desenha(); }
  } catch (e) { /* sem internet: fica o que já estava na tela */ }
 }
 B.addEventListener("click", () => { aberto = !aberto; desenha(); });
 document.addEventListener("visibilitychange", () => { if (!document.hidden) busca(); });
 setInterval(() => { if (!document.hidden) busca(); }, 300000);
 busca();
})();

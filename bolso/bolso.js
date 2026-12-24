/* Aba No seu bolso (pedida pelo André em 2026-12-23): o que pesa no bolso de quem mora na cidade. Igual nos 12 sites de cidade.
   Dados em bolso/dados.js. As notícias e os projetos que falam de IPTU, tarifas, taxas e preços vêm sozinhos das edições e da pauta
   do index.html; bolso:true ou bolso:false no item da edição ou da pauta põe ou tira daqui. */
(() => {
 const D = document.getElementById("bolso"); if (!D || typeof BOLSO === "undefined") return;
 const cidade = D.dataset.cidade, FIXO = typeof CIDADE !== "undefined" ? CIDADE : typeof LAVRAS !== "undefined" ? LAVRAS : FORMIGA;
 const TEMA = /IPTU|ITBI|Código Tributário|tarifa|cesta básica|gasolina|conta de (água|luz)|passage(m|ns) (de|do|dos) ônibus|taxas? (de|do) (lixo|coleta|ilumina|religa)|taxas e multas/i;
 const ST = {tram: ["pend", "Em tramitação"], vista: ["pend", "Pedido de vista"], apr: ["ok", "Aprovado"], vetd: ["ok", "Veto derrubado"], arq: ["fora", "Arquivado"]};
 const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
 const link = (u, t) => /^https?:\/\//.test(u || "") ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t);
 const fonte = x => `<span class="src">Fonte: ${link(x.url, x.fonte)}</span>`;
 const curta = d => /^\d{4}-\d{2}-\d{2}$/.test(d) ? d.slice(8) + "/" + d.slice(5, 7) + "/" + d.slice(2, 4) : String(d ?? "");
 /* "2027-02" vale até o fim do mês */
 const fim = s => { const [y, m, d] = String(s).split("-").map(Number); return d ? new Date(y, m - 1, d) : new Date(y, m || 12, 0); };
 const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
 const entra = (x, titulo, resto) => x.bolso ?? (/imposto/i.test(titulo) || TEMA.test(titulo + " " + resto)); /* "imposto" só no título: no texto, costuma ser notícia de orçamento */

 const vistas = new Set(), N = [...EDICOES.flatMap(E => E.itens.filter(i => entra(i, i.titulo, i.resumo))), ...BOLSO.noticias]
  .filter(i => !vistas.has(i.url) && vistas.add(i.url)).sort((x, y) => x.data < y.data ? 1 : x.data > y.data ? -1 : 0).slice(0, 12);
 const P = FIXO.pauta.filter(x => entra(x, x.projeto, x.oque));
 const A = [...BOLSO.agenda].sort((x, y) => fim(x.data) - fim(y.data)), vem = A.filter(x => fim(x.data) >= hoje), foi = A.filter(x => fim(x.data) < hoje).reverse();
 const datas = (L, src) => L.map(x => `<li class="${fim(x.data) < hoje ? "past" : ""}"><span class="d">${esc(x.rotulo)}${fim(x.data) < hoje ? "<small>já passou</small>" : ""}</span><div><p>${esc(x.evento)}</p>${src ? fonte(x) : ""}</div></li>`).join("");
 const parte = (id, titulo, sub, corpo) => `<section class="s band" id="${id}"><div class="wrap"><h2 class="sec">${titulo}</h2>${sub ? `<p class="sub">${sub}</p>` : ""}${corpo}</div></section>`;
 const foto = i => /^https:\/\//.test(i.img || "") ? `<figure class="foto${i.foco === "inteira" ? " inteira" : ""}"${/^\d+%$/.test(i.foco) ? ` style="--foco:${i.foco}"` : ""}><img src="${esc(i.img)}" alt="" loading="lazy" referrerpolicy="no-referrer"><figcaption>Foto: ${esc(i.credito || "reprodução de " + i.fonte)}</figcaption></figure>` : "";

 D.innerHTML = `<header class="hero band"><div class="wrap">
  <div><p class="kick">No seu bolso</p><h1>O que pesa no bolso de quem mora em ${esc(cidade)}</h1><p class="lead">${esc(BOLSO.lead)}</p></div>
  <div class="fig"><h2>Próximas datas que pesam no bolso</h2><ul class="ag">${datas(vem.slice(0, 4)) || "<li><div><p>Sem datas marcadas.</p></div></li>"}</ul></div>
 </div></header>
 <main>
  ${parte("bo-num", "Quanto custa em " + esc(cidade), "Impostos, tarifas e preços, com a data de cada valor.", `<div class="kpis" id="bo-kpis">${BOLSO.numeros.map(k => `<div class="kpi"><b>${esc(k.valor)}</b><span>${esc(k.rotulo)}</span><p>${esc(k.detalhe)}</p><span class="src">${esc(k.periodo)}. Fonte: ${link(k.url, k.fonte)}</span></div>`).join("")}</div>`)}
  ${N.length ? parte("bo-noticias", "Notícias que mexem no bolso", "", `<div class="grid" id="bo-list">${N.map(i => `<article class="${i.img ? "com-foto" : ""}">${foto(i)}<span class="tag">${esc(i.tag)}</span><h3>${link(i.url, i.titulo)}</h3><p>${esc(i.resumo)}</p><span class="src">${esc(i.fonte)} · ${esc(curta(i.data))}</span>${i.angulo ? `<p class="ang">Ângulo: ${esc(i.angulo)}</p>` : ""}</article>`).join("")}</div>`) : ""}
  ${P.length ? parte("bo-camara", "Na Câmara, com efeito no bolso", "Projetos sobre impostos, taxas e tarifas.", `<div class="items">${P.map(x => `<div><span class="when">${esc(curta(x.atualizado))}</span><h3>${esc(x.projeto)}</h3><p>${esc(x.oque)}</p><p><span class="st ${(ST[x.st] || ST.tram)[0]}">${(ST[x.st] || ST.tram)[1]}</span> ${esc(x.situacao)}</p>${fonte(x)}</div>`).join("")}</div>`) : ""}
  ${parte("bo-cal", "Calendário do bolso", "Vencimentos, reajustes e mudanças com data marcada.", `<ul class="ag" id="bo-ag">${datas([...vem, ...foi], true)}</ul>
   <p class="bo-estado">IPVA, conta de luz, salário mínimo e o que mais vale para o estado todo: <a href="https://andredpadua.github.io/observatorio-de-minas-gerais/#bolso">No seu bolso, no site de Minas</a>.</p>`)}
 </main>`;
 for (const f of D.querySelectorAll(".foto img")) f.addEventListener("error", () => { f.closest("article").classList.remove("com-foto"); f.parentNode.remove(); });
})();

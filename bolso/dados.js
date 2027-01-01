/* No seu bolso, Formiga. Atualize só com fonte conferida.
   numeros: valor em vigor de cada conta, com a data em "periodo". agenda: data "AAAA-MM-DD" ou "AAAA-MM" (sem dia marcado).
   noticias: só as que NÃO estão em EDICOES (as de lá entram sozinhas); mesmo formato dos itens das edições. */
const BOLSO = {
 "lead": "Ônibus, IPTU, água e combustível na cidade.",
 "numeros": [
  {"rotulo": "Passagem de ônibus", "valor": "R$ 5,50", "detalhe": "Em dinheiro. No cartão eletrônico, R$ 5.", "fonte": "Prefeitura de Formiga", "url": "https://www.formiga.mg.gov.br/noticias/tarifa-do-transporte-coletivo-urbano-de-formiga-sera-atualizada-a-partir-de-14-de-agosto", "periodo": "Desde 14/8/2026"},
  {"rotulo": "Parcelas do IPTU", "valor": "até 4", "detalhe": "Foi a regra de 2026 para valores acima de R$ 100. A cota única e a primeira parcela venceram em 15 de julho.", "fonte": "Prefeitura de Formiga", "url": "https://www.formiga.mg.gov.br/iptu-2026-disponivel-a-partir-de-15-de-maio", "periodo": "IPTU 2026"},
  {"rotulo": "Reajuste da água e do esgoto", "valor": "5,17%", "detalhe": "O percentual é o mesmo para todas as categorias e faixas de consumo. Entidades filantrópicas têm tarifa com 50% de desconto sobre a da categoria pública.", "fonte": "Últimas Notícias", "url": "https://ultimasnoticias.inf.br/noticia/saae-tarifas-reajuste/", "periodo": "Desde as contas de outubro de 2026"},
  {"rotulo": "Gasolina comum, o litro", "valor": "R$ 6,21", "detalhe": "Preço médio em 8 postos, de R$ 5,97 a R$ 6,59. O etanol sai em média por R$ 4,39.", "fonte": "ANP, via Atlas Público", "url": "https://atlaspublico.com.br/infograficos/precos-do-combustivel/mg/formiga", "periodo": "23/12/2026"}
 ],
 "agenda": [
  {"data": "2027-01-01", "rotulo": "1º jan 2027", "evento": "O salário mínimo passa de R$ 1.621 para R$ 1.743.", "fonte": "CNN Brasil", "url": "https://www.cnnbrasil.com.br/economia/governo-publica-decreto-e-novo-salario-minimo-passara-a-valer-a-partir-de-1o-de-janeiro-de-2027/"},
  {"data": "2027-01-01", "rotulo": "1º jan 2027", "evento": "Cartórios ficam 4,63% mais caros. Reconhecer firma passa a custar R$ 11,73.", "fonte": "Gazeta de Varginha", "url": "https://www.gazetadevarginha.com.br/post/virada-do-ano-chega-com-aumento-nos-cart%C3%B3rios-de-minas-veja-os-novos-pre%C3%A7os"},
  {"data": "2027-01-04", "rotulo": "4 jan 2027", "evento": "Bancos começam a aceitar o pagamento do IPVA 2027.", "fonte": "SEF-MG", "url": "https://www.fazenda.mg.gov.br/noticias/2026/2026.12.15_IPVA_2027/"},
  {"data": "2027-02-15", "rotulo": "15 fev 2027", "evento": "Começam os vencimentos do IPVA 2027, pelo final da placa, em cota única ou três parcelas.", "fonte": "SEF-MG", "url": "https://www.fazenda.mg.gov.br/noticias/2026/2026.12.15_IPVA_2027/"}
 ],
 "noticias": [
  {"tag": "Conta de luz", "titulo": "Conta de luz segue sem cobrança extra em janeiro", "resumo": "A Aneel manteve a bandeira verde, em vigor desde outubro. As chuvas e o nível dos reservatórios reduzem o uso de usinas mais caras.", "angulo": "Na bandeira amarela, a primeira com cobrança, o acréscimo é de R$ 1,88 a cada 100 kWh.", "fonte": "Últimas Notícias", "url": "https://ultimasnoticias.inf.br/noticia/com-bandeira-tarifaria-verde-energia-nao-tera-custo-extra-em-janeiro/", "data": "2026-12-24"}
 ]
};

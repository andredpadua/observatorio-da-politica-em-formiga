/* No seu bolso, Formiga. Atualize só com fonte conferida.
   numeros: valor em vigor de cada conta, com a data em "periodo". agenda: data "AAAA-MM-DD" ou "AAAA-MM" (sem dia marcado).
   noticias: só as que NÃO estão em EDICOES (as de lá entram sozinhas); mesmo formato dos itens das edições. */
const BOLSO = {
 "lead": "Ônibus, IPTU, água e combustível na cidade.",
 "numeros": [
  {"rotulo": "Passagem de ônibus", "valor": "R$ 5,50", "detalhe": "Em dinheiro. No cartão eletrônico, R$ 5.", "fonte": "Prefeitura de Formiga", "url": "https://www.formiga.mg.gov.br/noticias/tarifa-do-transporte-coletivo-urbano-de-formiga-sera-atualizada-a-partir-de-14-de-agosto", "periodo": "Desde 14/8/2026"},
  {"rotulo": "Parcelas do IPTU", "valor": "até 4", "detalhe": "Foi a regra de 2026 para valores acima de R$ 100. A cota única e a primeira parcela venceram em 15 de julho.", "fonte": "Prefeitura de Formiga", "url": "https://www.formiga.mg.gov.br/iptu-2026-disponivel-a-partir-de-15-de-maio", "periodo": "IPTU 2026"},
  {"rotulo": "Gasolina comum, o litro", "valor": "R$ 6,28", "detalhe": "Preço médio em 8 postos, de R$ 6,07 a R$ 6,59. O etanol sai em média por R$ 4,43.", "fonte": "ANP, via Atlas Público", "url": "https://atlaspublico.com.br/infograficos/precos-do-combustivel/mg/formiga", "periodo": "17/12/2026"}
 ],
 "agenda": [
  {"data": "2027-01-04", "rotulo": "4 jan 2027", "evento": "Bancos começam a aceitar o pagamento do IPVA 2027.", "fonte": "SEF-MG", "url": "https://www.fazenda.mg.gov.br/noticias/2026/2026.12.15_IPVA_2027/"},
  {"data": "2027-02-15", "rotulo": "15 fev 2027", "evento": "Começam os vencimentos do IPVA 2027, pelo final da placa, em cota única ou três parcelas.", "fonte": "SEF-MG", "url": "https://www.fazenda.mg.gov.br/noticias/2026/2026.12.15_IPVA_2027/"}
 ],
 "noticias": []
};

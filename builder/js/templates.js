/* templates.js — modelos de projeto (estrutura como dado) */
const col=(id,h,type='text',o={})=>({id,h,type,...o});
const money=(id,h,o={})=>col(id,h,'money',o);
const sel=(id,h,opts,o={})=>col(id,h,'select',{opts,...o});
const calc=(id,h,op,a,b,o={})=>col(id,h,'calc',{op,a,b,...o});
const tbl=(id,cols,rows,o={})=>({t:'table',id,cols,init:rows,total:!!o.total});
const txt=(id,rows=4,label='')=>({t:'text',id,rows,label});
const photos=(id,n,cols,h,label='')=>({t:'photos',id,n,cols,h,label});
const check=(id,items,progress=true)=>({t:'check',id,items,progress});
const hint=x=>({t:'hint',x});
const lbl=x=>({t:'label',x});
const card=(title,blocks)=>({title,blocks});
const bare=blocks=>({bare:true,blocks});
const section=(id,title,icon,cards)=>({id,title,icon,mural:true,cards});
const STATUS3=['','A fazer','Em andamento','Pronto'];

const TEMPLATES=[
{id:'estudio',name:'Estúdio fotográfico',icon:'camera',desc:'Do conceito à inauguração: cenários, obra, orçamento, equipamentos e cronograma.',theme:null,
 sections:()=>[
 section('capa','Capa e dados do projeto','stars',[
  bare([{t:'summary',id:'resumo1',cards:[
    {label:'Previsto',icon:'wallet2',kind:'sum',table:'orc',col:'prev'},
    {label:'Realizado',icon:'receipt',kind:'sum',table:'orc',col:'real'},
    {label:'Saldo',icon:'graph-up-arrow',kind:'diff',table:'orc',col:'prev',table2:'orc',col2:'real'},
    {label:'Inauguração',icon:'check2-circle',kind:'check'}]}]),
  card('',[photos('capa',1,1,300,'Foto de capa / moodboard'),{t:'info',id:'dados',fields:['Nome do estúdio','Responsável','Endereço / local','Início do projeto','Inauguração prevista']}])]),
 section('visao','Visão e objetivos','bullseye',[
  card('Propósito do estúdio',[txt('prop',4)]),
  card('Público-alvo e tipos de ensaio',[tbl('pub',[col('seg','Público / segmento'),col('tipo','Tipo de ensaio'),money('tk','Ticket médio'),col('obs','Observações')],5)]),
  card('Metas do negócio',[tbl('metas',[col('meta','Meta'),col('ind','Indicador'),col('prazo','Prazo'),sel('st','Status',['','Não iniciada','Em andamento','Concluída'])],5)]),
  card('Ideias e anotações',[txt('ideias',5)])]),
 section('ident','Identidade visual','palette',[
  bare([hint('Estética clean: tons neutros, areia e off-white. Clique em uma cor para trocar.')]),
  card('Paleta de cores',[{t:'palette',id:'pal',colors:['#F7F3EC','#EDE3D3','#D9C8B0','#8C7B6A','#4A4036']}]),
  card('Tipografia e logotipo',[tbl('tipo',[col('uso','Uso'),col('fonte','Fonte escolhida'),col('obs','Observações')],[['Títulos'],['Textos'],['Logotipo']])]),
  card('Referências de identidade',[photos('refid',4,2,220)])]),
 section('cen','Cenários e referências','camera',[
  bare([hint('Registre ideias de cenários, fundos, luz e composição. Adicione quantos cenários quiser.'),
   {t:'repeat',id:'cenarios',title:'Cenário',add:'Novo cenário',n:3,children:[
    photos('fotos',3,3,200),lbl('Conceito'),txt('conc',2),lbl('Cores / texturas'),txt('cores',2),
    tbl('itens',[col('item','Item necessário'),money('custo','Custo estimado (R$)',{sum:true})],4,{total:true})]}])]),
 section('obra','Planejamento da construção','bricks',[
  card('Layout e áreas',[tbl('areas',[col('amb','Ambiente'),col('metr','Metragem'),col('func','Função'),col('nec','Necessidades'),sel('st','Status',STATUS3)],[['Recepção'],['Estúdio principal'],['Camarim / troca'],['Edição / atendimento'],['Estoque / apoio'],['Banheiro']])]),
  card('Obra e instalações',[tbl('inst',[col('item','Item'),col('resp','Responsável'),col('prazo','Prazo'),col('obs','Observações'),sel('st','Status',STATUS3)],[['Elétrica / pontos de força'],['Iluminação de apoio'],['Ar-condicionado / acústica'],['Pintura / paredes infinitas'],['Piso'],['Internet / segurança']])]),
  card('Planta e inspirações',[photos('planta',2,2,260)])]),
 section('orc','Orçamento por etapa','cash-coin',[
  bare([{t:'summary',id:'resumo2',cards:[
    {label:'Previsto',icon:'wallet2',kind:'sum',table:'orc',col:'prev'},
    {label:'Realizado',icon:'receipt',kind:'sum',table:'orc',col:'real'},
    {label:'Saldo',icon:'graph-up-arrow',kind:'diff',table:'orc',col:'prev',table2:'orc',col2:'real'},
    {label:'Inauguração',icon:'check2-circle',kind:'check'}]},
   hint('Preencha previsto e realizado. A diferença e o total são calculados sozinhos (verde = dentro do orçamento, vermelho = estourou).')]),
  card('',[tbl('orc',[col('etapa','Etapa'),money('prev','Previsto (R$)',{sum:true}),money('real','Realizado (R$)',{sum:true}),calc('dif','Diferença (R$)','sub','prev','real',{sum:true}),col('obs','Obs.')],
   [['Projeto / arquitetura'],['Obra e reforma'],['Instalações'],['Mobiliário'],['Equipamentos'],['Cenários e fundos'],['Identidade visual / marketing'],['Documentação / licenças'],['Reserva de segurança']],{total:true})]),
  card('Anotações financeiras',[txt('fin',4)])]),
 section('equip','Equipamentos e mobiliário','lightbulb',[
  card('Equipamentos fotográficos',[tbl('eq',[col('item','Item'),col('qtd','Qtd','number',{w:60}),money('prev','Previsto (R$)',{sum:true}),money('pago','Pago (R$)',{sum:true}),col('forn','Fornecedor'),sel('st','Status',['','Pesquisando','Comprado','Entregue'])],[['Câmeras / lentes'],['Flashes / tochas'],['Softboxes / modificadores'],['Tripés / suportes'],['Fundos de papel / tecido'],['Computador / calibração']],{total:true})]),
  card('Mobiliário e decoração',[tbl('mob',[col('item','Item'),col('qtd','Qtd','number',{w:60}),money('prev','Previsto (R$)',{sum:true}),money('pago','Pago (R$)',{sum:true}),col('forn','Fornecedor'),sel('st','Status',['','Pesquisando','Comprado','Entregue'])],[['Sofá / poltronas'],['Banquetas / cadeiras'],['Espelho'],['Araras / cabideiros'],['Plantas / objetos'],['Mesa de atendimento']],{total:true})]),
  card('Referências de produtos',[photos('prod',3,3,200)])]),
 section('crono','Cronograma de execução','calendar3',[
  card('',[tbl('crono',[col('etapa','Etapa'),col('ini','Início','date'),col('prev','Fim previsto','date'),col('real','Fim real','date'),col('resp','Responsável'),sel('st','Status',['','A fazer','Em andamento','Concluído'])],[['Conceito e planejamento'],['Projeto e aprovações'],['Obra / reforma'],['Instalações'],['Pintura e acabamento'],['Mobiliário e cenários'],['Equipamentos e testes'],['Ensaio teste'],['Divulgação'],['Inauguração']])]),
  card('Marcos importantes',[txt('marcos',4)])]),
 section('sem','Acompanhamento semanal','journal-check',[
  bare([hint('Crie uma ficha por semana.'),
   {t:'repeat',id:'semanas',title:'Semana',add:'Nova semana',n:1,children:[
    {t:'info',id:'cab',fields:['Período','Foco da semana']},lbl('Tarefas da semana'),check('tarefas',['','','','',''],false),
    lbl('Conquistas e avanços'),txt('conq',3),lbl('Problemas e decisões pendentes'),txt('prob',3),
    tbl('gasto',[money('prev','Previsto (R$)'),money('real','Realizado (R$)'),col('obs','Observações')],1),
    lbl('Fotos do progresso'),photos('prog',3,3,160)]}])]),
 section('forn','Fornecedores e compras','truck',[
  card('Fornecedores',[tbl('forn',[col('forn','Fornecedor'),col('serv','Serviço / produto'),col('cont','Contato'),money('orc','Orçamento (R$)',{sum:true}),sel('st','Status',['','Em contato','Orçado','Fechado'])],8,{total:true})]),
  card('Controle de compras',[tbl('comp',[col('item','Item'),col('forn','Fornecedor'),col('data','Data','date'),money('val','Valor (R$)',{sum:true}),sel('pago','Pago?',['','Sim','Não','Parcial'],{w:80}),col('ent','Entrega','date')],8,{total:true})])]),
 section('check','Checklist de inauguração','check2-square',[
  card('Espaço',[check('c1',['Obra finalizada e limpeza pós-obra','Iluminação e tomadas testadas','Ar-condicionado funcionando','Cenários montados','Sinalização e fachada'])]),
  card('Operação',[check('c2',['Equipamentos testados','Agenda e sistema de reservas ativos','Tabela de preços e pacotes definida','Contratos e termos de uso prontos','Alvará e documentação em dia','Meios de pagamento configurados'])]),
  card('Divulgação',[check('c3',['Fotos oficiais do espaço','Perfil nas redes sociais e Google Meu Negócio','Site / link de agendamento','Convites e lista de convidados','Ensaios de cortesia para divulgação','Evento de inauguração planejado'])]),
  card('Observações finais',[txt('obsf',4)])])
 ]},

{id:'fitness',name:'Loja de roupas fitness',icon:'bag-heart',desc:'Produtos com margem calculada, estoque, financeiro, marketing e lançamentos de coleção.',
 theme:{accent:'#2B2B33',sand:'#F2C9D0',bg:'#F4EEF0',paper:'#FFFFFF',ink:'#2B2B33',bs:'bootstrap'},
 sections:()=>[
 section('visao','Visão e metas','bullseye',[
  card('Propósito da loja',[txt('prop',4)]),
  card('Público-alvo',[tbl('pub',[col('perfil','Perfil'),col('faixa','Faixa etária'),col('onde','Onde encontra'),col('obs','Observações')],4)]),
  card('Metas',[tbl('metas',[col('meta','Meta'),col('ind','Indicador'),money('alvo','Valor alvo'),col('prazo','Prazo','date'),sel('st','Status',['','Não iniciada','Em andamento','Concluída'])],5)])]),
 section('marca','Marca e identidade','palette',[
  card('Paleta de cores',[{t:'palette',id:'pal',colors:['#2B2B33','#F25C78','#F2C9D0','#FFFFFF','#9AA5A0']}]),
  card('Tipografia e logotipo',[tbl('tipo',[col('uso','Uso'),col('fonte','Fonte escolhida'),col('obs','Observações')],[['Títulos'],['Textos'],['Logotipo'],['Etiquetas / embalagem']])]),
  card('Referências visuais',[photos('ref',6,3,200)])]),
 section('produtos','Coleções e produtos','bag-heart',[
  bare([hint('Cadastre cada peça com custo e preço. A margem é calculada sozinha.')]),
  card('Catálogo',[tbl('prod',[col('nome','Produto'),sel('cat','Categoria',['','Legging','Top','Conjunto','Shorts','Macacão','Camiseta','Jaqueta','Acessório','Outro']),money('custo','Custo (R$)'),money('preco','Preço (R$)'),calc('mr','Margem (R$)','sub','preco','custo'),calc('mp','Margem (%)','margin','preco','custo',{fmt:'pct'}),col('tam','Tamanhos'),col('cores','Cores'),sel('st','Status',['','Em criação','Em produção','À venda','Esgotado'])],6)]),
  card('Fotos da coleção',[photos('fotos',6,3,200)]),
  card('Ideias e anotações',[txt('ideias',4)])]),
 section('estoque','Estoque','box-seam',[
  bare([{t:'summary',id:'resumoe',cards:[
    {label:'Peças em estoque',icon:'box-seam',kind:'sum',table:'est',col:'qtd'},
    {label:'Valor em custo',icon:'cash-coin',kind:'sum',table:'est',col:'vt'}]}]),
  card('Controle de estoque',[tbl('est',[col('prod','Produto'),col('tam','Tamanho'),col('cor','Cor'),col('qtd','Qtd','number',{sum:true,w:70}),col('min','Mínimo','number',{w:80}),money('custo','Custo un. (R$)'),calc('vt','Valor total (R$)','mul','qtd','custo',{sum:true}),col('obs','Obs.')],8,{total:true})])]),
 section('forn','Fornecedores e compras','truck',[
  card('Fornecedores',[tbl('forn',[col('forn','Fornecedor'),col('prod','Produto / serviço'),col('cont','Contato'),col('prazo','Prazo de entrega'),money('min','Pedido mínimo (R$)'),sel('st','Status',['','Em contato','Orçado','Fechado'])],6)]),
  card('Pedidos de compra',[tbl('ped',[col('data','Data','date'),col('forn','Fornecedor'),col('itens','Itens'),money('val','Valor (R$)',{sum:true}),sel('pago','Pago?',['','Sim','Não','Parcial'],{w:80}),col('ent','Entrega','date')],6,{total:true})])]),
 section('fin','Financeiro','cash-coin',[
  bare([{t:'summary',id:'resumof',cards:[
    {label:'Receitas',icon:'graph-up-arrow',kind:'sum',table:'rec',col:'val'},
    {label:'Despesas',icon:'receipt',kind:'sum',table:'desp',col:'val'},
    {label:'Resultado',icon:'wallet2',kind:'diff',table:'rec',col:'val',table2:'desp',col2:'val'}]}]),
  card('Receitas',[tbl('rec',[col('data','Data','date'),col('desc','Descrição'),sel('canal','Canal',['','Loja física','Instagram','WhatsApp','Site','Outro']),money('val','Valor (R$)',{sum:true})],8,{total:true})]),
  card('Despesas',[tbl('desp',[col('data','Data','date'),col('desc','Descrição'),sel('cat','Categoria',['','Produto','Marketing','Frete','Aluguel','Taxas','Outros']),money('val','Valor (R$)',{sum:true})],8,{total:true})]),
  card('Anotações',[txt('obs',3)])]),
 section('mkt','Marketing e redes','megaphone',[
  card('Calendário de posts',[tbl('posts',[col('data','Data','date'),sel('rede','Rede',['','Instagram','TikTok','WhatsApp','Outro']),sel('fmt','Formato',['','Reels','Post','Stories','Carrossel']),col('tema','Tema'),sel('st','Status',['','Ideia','Produzindo','Agendado','Publicado'])],8)]),
  card('Campanhas',[tbl('camp',[col('nome','Campanha'),col('ini','Início','date'),col('fim','Fim','date'),money('orc','Orçamento (R$)',{sum:true}),col('res','Resultado')],4,{total:true})]),
  card('Referências e inspirações',[photos('ref',6,3,200)])]),
 section('lanc','Lançamentos e cronograma','calendar3',[
  card('Cronograma da coleção',[tbl('crono',[col('etapa','Etapa'),col('ini','Início','date'),col('fim','Fim','date'),col('resp','Responsável'),sel('st','Status',['','A fazer','Em andamento','Concluído'])],[['Definir conceito da coleção'],['Desenvolver peças / modelagem'],['Produção'],['Fotos e vídeos'],['Divulgação'],['Lançamento']])]),
  card('Marcos importantes',[txt('marcos',4)])]),
 section('vendas','Vendas da semana','journal-check',[
  bare([{t:'repeat',id:'semanas',title:'Semana',add:'Nova semana',n:1,children:[
    {t:'info',id:'cab',fields:['Período','Meta da semana (R$)']},
    tbl('vend',[col('dia','Dia'),sel('canal','Canal',['','Loja física','Instagram','WhatsApp','Site','Outro']),col('qtd','Vendas (nº)','number',{sum:true,w:90}),money('val','Valor (R$)',{sum:true})],[['Segunda'],['Terça'],['Quarta'],['Quinta'],['Sexta'],['Sábado'],['Domingo']],{total:true}),
    lbl('O que funcionou'),txt('ok',3),lbl('O que melhorar'),txt('melhorar',3)]}])]),
 section('check','Checklist de lançamento','check2-square',[
  card('Produto',[check('c1',['Peças prontas e conferidas','Etiquetas e embalagens','Fotos e vídeos da coleção','Preços definidos'])]),
  card('Divulgação',[check('c2',['Posts agendados','Lista de transmissão / clientes avisados','Influenciadoras / parcerias','Link de compra funcionando'])]),
  card('Operação',[check('c3',['Estoque conferido','Meios de pagamento testados','Forma de envio e frete definidos','Atendimento / WhatsApp preparado'])])])
 ]},

{id:'branco',name:'Em branco',icon:'file-earmark',desc:'Comece do zero e monte as seções do seu jeito.',theme:null,
 sections:()=>[section('inicio','Início','stars',[card('Primeiro cartão',[txt('notas',5)])])]}
];

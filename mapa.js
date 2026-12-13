(() => {
  'use strict';

  const states = [
    {uf:'AC',name:'Acre',region:'Norte'},{uf:'AP',name:'Amapá',region:'Norte'},{uf:'AM',name:'Amazonas',region:'Norte'},{uf:'PA',name:'Pará',region:'Norte'},{uf:'RO',name:'Rondônia',region:'Norte'},{uf:'RR',name:'Roraima',region:'Norte'},{uf:'TO',name:'Tocantins',region:'Norte'},
    {uf:'AL',name:'Alagoas',region:'Nordeste'},{uf:'BA',name:'Bahia',region:'Nordeste'},{uf:'CE',name:'Ceará',region:'Nordeste'},{uf:'MA',name:'Maranhão',region:'Nordeste'},{uf:'PB',name:'Paraíba',region:'Nordeste'},{uf:'PE',name:'Pernambuco',region:'Nordeste'},{uf:'PI',name:'Piauí',region:'Nordeste'},{uf:'RN',name:'Rio Grande do Norte',region:'Nordeste'},{uf:'SE',name:'Sergipe',region:'Nordeste'},
    {uf:'DF',name:'Distrito Federal',region:'Centro-Oeste'},{uf:'GO',name:'Goiás',region:'Centro-Oeste'},{uf:'MT',name:'Mato Grosso',region:'Centro-Oeste'},{uf:'MS',name:'Mato Grosso do Sul',region:'Centro-Oeste'},
    {uf:'ES',name:'Espírito Santo',region:'Sudeste'},{uf:'MG',name:'Minas Gerais',region:'Sudeste'},{uf:'RJ',name:'Rio de Janeiro',region:'Sudeste'},{uf:'SP',name:'São Paulo',region:'Sudeste'},
    {uf:'PR',name:'Paraná',region:'Sul'},{uf:'RS',name:'Rio Grande do Sul',region:'Sul'},{uf:'SC',name:'Santa Catarina',region:'Sul'}
  ];
  const poleUf = {vitoria:'ES','vitoria-es':'ES',goias:'GO',caruaru:'PE','caruaru-pe':'PE',petrolina:'PE','petrolina-pe':'PE','mato-grosso':'MT','mato-grosso-do-sul':'MS'};
  const months = {janeiro:1,fevereiro:2,março:3,abril:4,maio:5,junho:6,julho:7,agosto:8,setembro:9,outubro:10,novembro:11,dezembro:12};
  const goiasNetworks = [
    {title:'Secretaria de Estado da Educação',short:'Seduc-GO',scope:'Rede estadual',leader:'Aparecida de Fátima Gavioli Soares Pereira · secretária de Estado',updated:'Quadro de cargos da Seduc-GO, atualizado em 2 dez. 2026',areas:'Gabinete e assessorias; política educacional; diretoria pedagógica; administração e finanças.',source:'https://goias.gov.br/educacao/cargos-e-seus-ocupantes-2/'},
    {title:'Secretaria Municipal de Educação de Goiânia',short:'SME Goiânia',scope:'Rede municipal da capital',leader:'Giselle Pereira Campos Faria · secretária municipal',updated:'Página de dirigentes da SME, atualizada em 23 nov. 2026',areas:'Gabinete; gestão da rede e pessoas; área pedagógica; coordenadorias regionais.',source:'https://sme.goiania.go.gov.br/site/index.php/secretaria'}
  ];

  const $ = id => document.getElementById(id);
  const el = (tag,cls,text) => {const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node};
  const dateKey = value => {
    if(/^\d{4}-\d{2}-\d{2}$/.test(value||''))return value;
    const match=String(value||'').toLowerCase().match(/^(\d{1,2}) de ([a-zç]+) de (\d{4})$/);
    if(!match||!months[match[2]])return '';
    return match[3]+'-'+String(months[match[2]]).padStart(2,'0')+'-'+match[1].padStart(2,'0');
  };
  const fmt = value => {
    const key=dateKey(value);
    return key?new Intl.DateTimeFormat('pt-BR',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(key+'T12:00:00Z')):(value||'Data não informada');
  };
  const safeLink = (label,url,external=false) => {
    if(external&&(!url||!url.startsWith('https://')))return null;
    const link=el('a','',label);link.href=url;
    if(external){link.target='_blank';link.rel='noopener noreferrer'}
    return link;
  };
  const addText = (parent,tag,cls,text) => {if(text===undefined||text===null||text==='')return;parent.append(el(tag,cls,text))};
  const addField = (parent,label,value) => {
    if(value===undefined||value===null||value===''||(Array.isArray(value)&&!value.length))return;
    addText(parent,'p','field-label',label);
    if(Array.isArray(value)){const list=el('ul');for(const item of value)list.append(el('li','',item));parent.append(list)}
    else addText(parent,'p','',value);
  };

  let selected='BR';
  let activeDate=null;
  let calendarMonth=null;
  let bulletinData=null;
  let poleData=null;
  let stateData=null;

  function bulletinEditions(scope){
    if(!bulletinData)return [];
    return [bulletinData,...(bulletinData.archive||[])]
      .filter(item=>item?.editionDate&&item[scope])
      .map(item=>({editionDate:item.editionDate,news:item[scope].news?[item[scope].news]:[],article:item[scope].article||null,podcast:item[scope].podcast||null,origin:'Boletim Brasil e Mundo'}))
      .sort((a,b)=>b.editionDate.localeCompare(a.editionDate));
  }
  function stateEditions(uf){
    const byDate=new Map();
    if(poleData)for(const edition of [poleData,...(poleData.archive||[])]){
      const news=(edition.regions||[]).filter(item=>poleUf[item.id]===uf&&item.status==='news'&&item.url&&item.title);
      if(!news.length||!edition.editionDate)continue;
      const entry=byDate.get(edition.editionDate)||{editionDate:edition.editionDate,news:[],article:null,podcast:null,origin:'Arquivo territorial'};
      const urls=new Set(entry.news.map(item=>item.url));
      for(const item of news)if(!urls.has(item.url)){entry.news.push(item);urls.add(item.url)}
      byDate.set(edition.editionDate,entry);
    }
    for(const edition of stateData?.editions||[]){
      if(edition.uf!==uf||!/^\d{4}-\d{2}-\d{2}$/.test(edition.editionDate||''))continue;
      const entry=byDate.get(edition.editionDate)||{editionDate:edition.editionDate,news:[],article:null,podcast:null,origin:'Edição estadual'};
      const incoming=Array.isArray(edition.news)?edition.news:(edition.news?[edition.news]:[]);
      const urls=new Set(entry.news.map(item=>item.url));
      for(const item of incoming)if(item?.url&&!urls.has(item.url)){entry.news.push(item);urls.add(item.url)}
      entry.article=edition.article||entry.article;
      entry.podcast=edition.podcast||entry.podcast;
      entry.origin=edition.origin||'Edição estadual';
      byDate.set(edition.editionDate,entry);
    }
    return [...byDate.values()].sort((a,b)=>b.editionDate.localeCompare(a.editionDate));
  }
  const editions=()=>selected==='BR'?bulletinEditions('brazil'):selected==='WORLD'?bulletinEditions('world'):stateEditions(selected);
  const activeEdition=()=>editions().find(item=>item.editionDate===activeDate)||editions()[0]||null;
  const scopeName=()=>selected==='BR'?'Brasil':selected==='WORLD'?'Mundo':states.find(state=>state.uf===selected)?.name||'UF';
  function scrollToId(id){$(id).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'})}

  function setScope(scope,scroll){
    if(scope!=='BR'&&scope!=='WORLD'&&!states.some(state=>state.uf===scope))return;
    selected=scope;
    activeDate=editions()[0]?.editionDate||null;
    calendarMonth=(activeDate||new Date().toISOString().slice(0,10)).slice(0,7);
    renderAll();
    if(scroll)scrollToId(scroll);
  }
  function setDate(date){
    if(!editions().some(item=>item.editionDate===date))return;
    activeDate=date;calendarMonth=date.slice(0,7);renderAll();
  }
  function renderControls(){
    const select=$('uf-select');
    select.append(new Option('Brasil · visão nacional','BR'),new Option('Mundo · visão internacional','WORLD'));
    for(const state of states)select.append(new Option(state.name+' ('+state.uf+')',state.uf));
    select.addEventListener('change',event=>setScope(event.target.value,'detail'));
    $('scope-br').addEventListener('click',()=>setScope('BR'));
    $('scope-world').addEventListener('click',()=>setScope('WORLD'));
    $('back-br').addEventListener('click',event=>{event.preventDefault();setScope('BR','mapa')});
    const list=$('uf-list');
    const smallScreen=matchMedia('(max-width: 620px)');
    for(const region of ['Norte','Nordeste','Centro-Oeste','Sudeste','Sul']){
      const group=el('details','uf-region');group.open=!smallScreen.matches;group.append(el('summary','',region));
      for(const state of states.filter(item=>item.region===region)){
        const button=el('button','',state.name);button.type='button';button.dataset.uf=state.uf;
        button.append(el('em','',state.uf));button.addEventListener('click',()=>setScope(state.uf,'edicao'));group.append(button);
      }
      list.append(group);
    }
    smallScreen.addEventListener('change',event=>{document.querySelectorAll('#uf-list details').forEach(group=>{group.open=!event.matches})});
    document.querySelectorAll('#brazil-map [data-uf]').forEach(path=>{
      const state=states.find(item=>item.uf===path.dataset.uf);
      path.classList.add('uf');path.setAttribute('role','button');path.setAttribute('tabindex','0');path.setAttribute('aria-label','Selecionar '+state.name);
      path.addEventListener('click',()=>setScope(state.uf,matchMedia('(max-width: 940px)').matches?'detail':null));
      path.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();setScope(state.uf,matchMedia('(max-width: 940px)').matches?'detail':null)}});
    });
    $('edition-select').addEventListener('change',event=>setDate(event.target.value));
    $('calendar-prev').addEventListener('click',()=>shiftMonth(-1));
    $('calendar-next').addEventListener('click',()=>shiftMonth(1));
  }
  function renderSelection(){
    $('uf-select').value=selected;
    $('scope-br').setAttribute('aria-pressed',String(selected==='BR'));
    $('scope-world').setAttribute('aria-pressed',String(selected==='WORLD'));
    $('back-br').hidden=selected==='BR';
    document.querySelectorAll('#brazil-map .uf').forEach(path=>{
      const active=path.dataset.uf===selected;path.classList.toggle('is-selected',active);path.setAttribute('aria-pressed',String(active));
      path.classList.toggle('has-news',stateEditions(path.dataset.uf).length>0);
      path.classList.toggle('is-ready',path.dataset.uf==='GO');
    });
    document.querySelectorAll('#uf-list button').forEach(button=>button.setAttribute('aria-current',String(button.dataset.uf===selected)));
  }
  function renderSummary(){
    const box=$('detail');box.replaceChildren();
    const entry=activeEdition(),name=scopeName(),state=states.find(item=>item.uf===selected);
    const top=el('div','detail-top'),left=el('div');
    left.append(el('h2','',name),el('p','region',selected==='BR'?'Visão nacional':selected==='WORLD'?'Visão internacional':state.region+' · '+state.uf));
    const status=el('span','status'+(selected==='GO'?' ready':''),selected==='GO'?'Estrutura mapeada':selected==='BR'||selected==='WORLD'?'Edição do boletim':'Estrutura em construção');
    top.append(left,status);box.append(top);
    addText(box,'p','summary-date',entry?'Edição disponível de '+fmt(entry.editionDate):'Nenhuma edição desta UF no arquivo disponível');
    const lead=selected==='BR'?'A edição nacional reúne notícia, artigo para ler e podcast. O mapa leva às edições estaduais já publicadas.':selected==='WORLD'?'A visão Mundo mantém a cobertura internacional do boletim, sem associação a uma UF.':selected==='GO'?'A Seduc-GO e a SME Goiânia já têm lideranças e áreas documentadas. O arquivo estadual abaixo é distinto das atualizações institucionais.':'Notícias e edições verificadas aparecem abaixo. Nomes e organogramas desta UF ainda estão em construção.';
    addText(box,'p','detail-lead',lead);
    const spotlight=el('div','summary-spotlight');
    spotlight.append(el('strong','',entry?'Notícia nesta edição':'Cobertura da UF'));
    spotlight.append(el('p','',entry?.news?.[0]?.title||'Ainda não há notícia publicada para esta seleção no arquivo disponível.'));
    box.append(spotlight);
    const actions=el('div','detail-actions'),button=safeLink('Ler edição completa','#edicao');
    button.className='action-link';actions.append(button);
    if(selected==='GO')actions.append(safeLink('Ver redes de Goiás','#estrutura'));
    else if(selected==='BR'||selected==='WORLD')actions.append(safeLink('Abrir arquivo original','boletim-educacao.html'));
    box.append(actions);
  }
  function shiftMonth(direction){
    const [year,month]=(calendarMonth||new Date().toISOString().slice(0,7)).split('-').map(Number);
    const date=new Date(Date.UTC(year,month-1+direction,1));
    calendarMonth=date.toISOString().slice(0,7);renderCalendar();
  }
  function renderCalendar(){
    const month=calendarMonth||new Date().toISOString().slice(0,7);
    const [year,number]=month.split('-').map(Number),first=new Date(Date.UTC(year,number-1,1));
    const title=new Intl.DateTimeFormat('pt-BR',{month:'long',year:'numeric',timeZone:'UTC'}).format(first);
    $('calendar-month').textContent=title[0].toUpperCase()+title.slice(1);
    const grid=$('calendar-grid');grid.replaceChildren();
    for(const day of ['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'])grid.append(el('span','',day));
    const offset=(first.getUTCDay()+6)%7;
    for(let i=0;i<offset;i++)grid.append(el('span',''));
    const valid=new Set(editions().map(item=>item.editionDate));
    const days=new Date(Date.UTC(year,number,0)).getUTCDate();
    for(let day=1;day<=days;day++){
      const date=month+'-'+String(day).padStart(2,'0'),button=el('button','',String(day));
      button.type='button';button.disabled=!valid.has(date);button.dataset.active=String(date===activeDate);
      button.setAttribute('aria-label',fmt(date)+(button.disabled?' · sem edição':' · abrir edição'));
      if(!button.disabled)button.addEventListener('click',()=>setDate(date));
      grid.append(button);
    }
  }
  function renderDateControls(){
    const list=editions(),select=$('edition-select');select.replaceChildren();
    if(!list.length){select.append(new Option('Sem edição publicada',''));select.disabled=true}
    else{select.disabled=false;for(const item of list)select.append(new Option(fmt(item.editionDate),item.editionDate));select.value=activeDate||list[0].editionDate}
    renderCalendar();
  }
  function addLinks(parent,links){
    const box=el('div','card-links');
    for(const [label,url] of links){const link=safeLink(label,url,true);if(link)box.append(link)}
    if(box.childElementCount)parent.append(box);
  }
  function renderNews(card,entry){
    card.append(el('span','card-type','Notícia'));
    if(!entry?.news?.length){card.append(el('p','missing','Nenhuma notícia verificada nesta edição.'));return}
    for(const news of entry.news){
      const item=el('div','story');
      item.append(el('h3','',news.title),el('p','meta',(news.outlet||'Fonte original')+' · '+fmt(news.date||entry.editionDate)));
      addText(item,'p','',news.summary);
      addField(item,'Por que importa',news.whyItMatters);
      addField(item,'Fatos confirmados',news.confirmedFacts);
      addField(item,'Análise / inferência',news.analysis);
      addLinks(item,[['Abrir notícia',news.url]]);
      card.append(item);
    }
  }
  function renderArticle(card,entry){
    card.append(el('span','card-type','Para ler · artigo acadêmico'));
    const article=entry?.article;
    if(!article){card.append(el('p','missing',entry?'Artigo não publicado nesta edição histórica. O arquivo territorial anterior continha apenas notícias.':'Ainda não há artigo verificado para esta UF.'));return}
    card.append(el('h3','',article.title));
    addText(card,'p','meta',article.citation);
    addField(card,'Pergunta de pesquisa',article.question);
    addField(card,'Método',article.method);
    addField(card,'Principais achados',article.findings);
    addField(card,'Limitações',article.limitations);
    addField(card,'Ligação com a notícia',article.connection);
    addLinks(card,[['Acesso aberto',article.pdf],['DOI',article.doiUrl],['Registro do artigo',article.sourceUrl]]);
  }
  function renderPodcast(card,entry){
    card.append(el('span','card-type','Spotify · podcast'));
    const podcast=entry?.podcast;
    if(!podcast){card.append(el('p','missing',entry?'Episódio não publicado nesta edição histórica. O arquivo territorial anterior continha apenas notícias.':'Ainda não há episódio verificado para esta UF.'));return}
    card.append(el('h3','',podcast.title));
    addText(card,'p','meta',[podcast.show,fmt(podcast.date),podcast.duration,podcast.language].filter(Boolean).join(' · '));
    addField(card,'Por que ouvir',podcast.whyListen);
    addLinks(card,[['Ouvir episódio no Spotify',podcast.spotifyUrl]]);
  }
  function renderEdition(){
    const entry=activeEdition(),name=scopeName();
    $('edition-title').textContent='Edição '+name;
    $('edition-status').textContent=entry?'Edição de '+fmt(entry.editionDate)+' · '+entry.origin+'. Datas do arquivo não indicam atualização de hoje.':'Ainda não há edição verificada para '+name+'. A estrutura editorial está pronta para receber notícia, artigo e podcast.';
    renderDateControls();
    const box=$('edition-content');box.replaceChildren();
    if(selected!=='BR'&&selected!=='WORLD'&&entry?.origin==='Arquivo territorial')box.append(el('p','edition-note','Migração do arquivo “De olho nos Polos”: apenas as notícias publicadas naquela data foram preservadas. Artigo e podcast não foram acrescentados retroativamente.'));
    for(const [type,render] of [['news',renderNews],['article',renderArticle],['podcast',renderPodcast]]){const card=el('article','editorial-card '+type);render(card,entry);box.append(card)}
    if(selected==='BR'||selected==='WORLD'){
      const note=el('p','edition-note');
      note.append('O arquivo completo, com todas as edições preservadas, continua em ');
      note.append(safeLink('Brasil e Mundo','boletim-educacao.html'));
      note.append('.');
      box.append(note);
    }
  }
  function renderStructure(){
    const section=$('estrutura'),box=$('structure-content');box.replaceChildren();
    section.hidden=selected==='WORLD';
    if(section.hidden)return;
    $('structure-title').textContent=selected==='BR'?'Governo federal · redes e pessoas':selected==='GO'?'Goiás · redes e pessoas':scopeName()+' · redes e pessoas';
    $('structure-note').textContent='Estrutura institucional separada da edição diária. Cargos e vínculos podem mudar; confira a data da fonte.';
    if(selected==='GO'){
      const grid=el('div','structure-grid');
      for(const network of goiasNetworks){
        const card=el('article','network-card');
        card.append(el('h3','',network.title),el('p','',network.scope),el('p','leader',network.leader));
        addField(card,'Áreas documentadas',network.areas);
        addText(card,'p','',network.updated);
        const links=el('div','card-links');
        links.append(safeLink('Consultar diretório e organograma','goias.html'));
        const original=safeLink('Fonte oficial',network.source,true);if(original)links.append(original);
        card.append(links);grid.append(card);
      }
      box.append(grid);
    }else{
      const text=selected==='BR'?'O organograma federal e seus agentes ainda não foram verificados para esta página. A edição nacional acima já pode ser consultada.':'A rede estadual, as redes municipais e seus ocupantes ainda não foram verificados para esta UF. As notícias disponíveis acima não equivalem a um organograma.';
      box.append(el('div','structure-empty',text));
    }
  }
  function renderAll(){renderSelection();renderSummary();renderEdition();renderStructure()}
  async function embeddedJson(file,id){
    const response=await fetch(file,{cache:'no-store'});if(!response.ok)throw new Error(file+' HTTP '+response.status);
    const html=await response.text(),doc=new DOMParser().parseFromString(html,'text/html'),node=doc.getElementById(id);
    if(!node)throw new Error(file+' sem dados');
    return JSON.parse(node.textContent);
  }
  async function stateJson(){
    const response=await fetch('edicoes-ufs.json',{cache:'no-store'});if(!response.ok)throw new Error('Edições estaduais indisponíveis');
    return response.json();
  }
  renderControls();
  setScope('BR');
  Promise.allSettled([
    embeddedJson('boletim-educacao.html','bulletin-data'),
    embeddedJson('de-olho-nos-polos.html','poles-data'),
    stateJson()
  ]).then(([bulletin,poles,statesResult])=>{
    if(bulletin.status==='fulfilled')bulletinData=bulletin.value;
    if(poles.status==='fulfilled')poleData=poles.value;
    if(statesResult.status==='fulfilled')stateData=statesResult.value;
    activeDate=editions()[0]?.editionDate||null;
    calendarMonth=(activeDate||new Date().toISOString().slice(0,10)).slice(0,7);
    renderAll();
  });
})();

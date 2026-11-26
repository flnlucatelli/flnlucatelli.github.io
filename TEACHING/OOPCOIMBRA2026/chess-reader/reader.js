'use strict';

(() => {
  const pt = document.documentElement.lang.startsWith('pt');
  const lang = pt ? 'pt' : 'en';
  const word = (portuguese, english) => pt ? portuguese : english;
  const views = ['slide', 'read', 'code'];
  const $ = id => document.getElementById(id);
  const node = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  };
  const clean = text => String(text || '').replaceAll('`','');
  const lower = text => clean(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const slideLabel = word('Diapositivo', 'Slide');
  const course = word('Programação Orientada a Objetos', 'Object-Oriented Programming');
  const makeLink = (text, href, cls) => {
    const a = node('a', cls, text);
    a.href = href;
    return a;
  };
  const button = (text, fn) => {
    const b = node('button', 'button secondary small', text);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  };
  const para = (text, className) => {
    const p = node('p', className);
    for (const [i, part] of String(text || '').split('`').entries()) {
      p.append(i % 2 ? node('code', '', part) : document.createTextNode(part));
    }
    return p;
  };
  const cover = {
    id:'capa', group:'capa', code:'', source:'examples/classe.kt', example:'classe',
    pt:{title:'Peças de xadrez',lead:'Das interfaces às regras de uma partida',question:'Que parte de uma jogada pode a peça decidir sozinha?',answer:'Uma peça pode verificar o trajeto a partir das suas coordenadas. Para saber se há outra peça no caminho ou se o próprio rei fica em xeque, precisamos do tabuleiro.'},
    en:{title:'Chess pieces',lead:'From interfaces to the rules of a game',question:'Which part of a move can the piece decide on its own?',answer:'A piece can check its path from its own coordinates. To find out whether another piece blocks the path, or whether the move exposes its king, we need the board.'}
  };
  let slides = [], groups = {}, current = 0, active = 'slide';
  const files = new Map();
  const sourceURL = name => '../code/chess/' + String(name).replace(/^examples\//,'').split('/').map(encodeURIComponent).join('/');
  const exampleName = slide => String(slide.example).replace(/\.kt$/, '') + '.kt';
  function sourceText(relative) {
    const path = sourceURL(relative);
    if (!files.has(path)) {
      const request = fetch(path).then(response => {
        if (!response.ok) throw new Error('HTTP '+response.status);
        return response.text();
      }).catch(err => { files.delete(path); throw err; });
      files.set(path, request);
    }
    return files.get(path);
  }
  function playground(text) {
    const state = {version:'',platform:'java',args:'',noneMarkers:true,theme:'idea',code:text,compilerArguments:{}};
    const bytes = new TextEncoder().encode(JSON.stringify(state));
    let s = '';
    for (const byte of bytes) s += String.fromCharCode(byte);
    return 'https://play.kotlinlang.org/#'+btoa(s);
  }
  function attachPlayground(a, example) {
    a.target = '_blank';
    a.rel = 'noopener';
    a.href = 'https://play.kotlinlang.org/';
    sourceText(example).then(text => { a.href = playground(text); }).catch(() => {});
  }
  const slidePath = (slide, view) => '#'+slide.id+(view==='slide' ? '' : '?view='+view);
  function readLocation() {
    const fragment = location.hash.slice(1);
    const pieces = fragment.split('?');
    const old = new URLSearchParams(fragment);
    let i = slides.findIndex(slide => slide.id === (pieces[0]==='inicio'?'capa':pieces[0]));
    if (i < 0 && old.has('slide')) {
      const n = Number(old.get('slide'));
      if (Number.isInteger(n) && n>=1 && n<=slides.length) i = n-1;
    }
    const view = new URLSearchParams(pieces[1] || '').get('view') || old.get('view') || 'slide';
    return {index:Math.max(0,i),view:views.includes(view)?view:'slide',known:i>=0 || !fragment};
  }
  function setHash() {
    const hash = slidePath(slides[current],active);
    if (hash !== location.hash) history.replaceState(null,'',hash);
    $('language-link').href = '../'+(pt?'en':'pt')+'/xadrez-slides.html'+hash;
  }
  function tableOfContents() {
    const search = lower($('slide-search').value).trim().split(/\s+/).filter(Boolean);
    const toc = $('slide-toc');
    toc.replaceChildren();
    let group='', list, count=0;
    slides.forEach((s,i) => {
      const data = s[lang];
      const text = lower([i+1,s.id,groups[s.group],data.title,data.lead,data.question,s.code,s.source].join(' '));
      if (!search.every(term=>text.includes(term))) return;
      count++;
      if (group!==s.group) {
        group=s.group;
        const section=node('section','toc-section');
        list=node('ol');
        section.append(node('h2','',groups[group]),list);
        toc.append(section);
      }
      const row=node('li'), link=makeLink('',slidePath(s,active));
      link.dataset.index=i;
      if (i===current) link.setAttribute('aria-current','true');
      link.append(node('span','toc-number',String(i+1).padStart(2,'0')),node('span','',clean(data.title)));
      row.append(link);
      list.append(row);
    });
    $('search-count').textContent=count+' '+(search.length?word('diapositivos encontrados','slides found'):word('diapositivos','slides'));
    if (!count) toc.append(para(word('Nenhum diapositivo corresponde à pesquisa.','No slides match this search.'),'help-text'));
  }
  function markCurrent() {
    $('slide-toc').querySelectorAll('a').forEach(a=>{
      const i=Number(a.dataset.index);
      a.href=slidePath(slides[i],active);
      if(i===current) a.setAttribute('aria-current','true');
      else a.removeAttribute('aria-current');
    });
  }
  function markKeywords(container, line) {
    const syntax = /(\/\/.*$|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b(?:abstract|class|enum|interface|override|private|fun|val|var|for|in|if|else|when|while|return|is|as|init|true|false|null|continue|break)\b)/g;
    let start=0;
    for (const m of line.matchAll(syntax)) {
      container.append(document.createTextNode(line.slice(start,m.index)));
      const cls=m[0].startsWith('//')?'comment':/^["']/.test(m[0])?'literal':'keyword';
      container.append(node('span','chess-'+cls,m[0]));
      start=m.index+m[0].length;
    }
    container.append(document.createTextNode(line.slice(start)));
  }
  function renderSlide(s) {
    const t=s[lang], stage=$('slide-content');
    stage.replaceChildren();
    const paper=node('article','chess-page');
    if(current===0) {
      paper.classList.add('chess-cover');
      const title=node('h2','chess-title');title.append('Kotlin',node('br'),clean(t.title));
      paper.append(node('p','chess-overline',course),title,para(t.lead,'chess-subtitle'),node('div','chess-cover-author','Fernando Lucatelli Nunes'),node('div','chess-year','2026/2027'));
    } else {
      paper.append(node('p','chess-overline',groups[s.group]),node('h2','chess-title',clean(t.title)));
      const middle=node('div','chess-middle');
      const left=node('div','chess-source');
      left.append(node('div','chess-file',s.source.split('/').pop()));
      const block=node('div','chess-listing');
      const lines=String(s.code||'').split('\n');
      for(const [i,line] of lines.entries()){
        const row=node('div','chess-line');
        const number=node('span','chess-line-number',String(i+1));
        number.setAttribute('aria-hidden','true');
        const code=node('code');markKeywords(code,line);
        row.append(number,code);block.append(row);
      }
      const longest=Math.max(...lines.map(l=>l.length),1);
      if(longest>57)block.style.setProperty('--code-scale',String(Math.max(.68,57/longest)));
      left.append(block);
      middle.append(left,para(t.lead,'chess-lead'));
      const activity=node('div','chess-task');
      activity.append(node('div','chess-overline',word('Experimente','Try it')),para(t.question));
      const footer=node('div','chess-foot');
      footer.append(node('span','',s.source),node('span','',(current+1)+' / '+slides.length));
      paper.append(middle,activity,footer);
    }
    stage.append(paper);
    $('slide-title').textContent=clean(t.title);
    $('slide-id').textContent=groups[s.group]+' · '+String(current+1).padStart(2,'0');
  }
  function codeBlock(text,title) {
    const wrap=node('div','code-block'), pre=node('pre');
    pre.append(node('code','',text));wrap.append(node('span','code-label',title),pre);
    return wrap;
  }
  function renderRead(s) {
    const t=s[lang], pane=$('read-pane');
    pane.replaceChildren(para(groups[s.group]+' / '+String(current+1).padStart(2,'0'),'eyebrow'),node('h2','',clean(t.title)),para(t.lead));
    if(s.code)pane.append(codeBlock(s.code,word('Excerto','Excerpt')));
    pane.append(para(t.question));
    const response=node('details','solution-details');
    response.append(node('summary','',word('Ver resposta','Show answer')),para(t.answer));pane.append(response);
  }
  async function copyText(text, block, status) {
    try{
      await navigator.clipboard.writeText(text);
      status.textContent=word('Código copiado.','Code copied.');
    }catch{
      const r=document.createRange();r.selectNodeContents(block.querySelector('code'));
      const selection=getSelection();selection.removeAllRanges();selection.addRange(r);
      status.textContent=word('Código selecionado. Use Ctrl+C ou ⌘C.','Code selected. Press Ctrl+C or ⌘C.');
    }
  }
  function fillCode(container, name, runnable) {
    const loading=para(word('A carregar o ficheiro…','Loading the file…'),'help-text');
    container.append(loading);
    sourceText(name).then(text=>{
      const block=codeBlock(text,name.split('/').pop()), actions=node('div','code-actions');
      const status=para('','status-message');status.setAttribute('aria-live','polite');
      const download=makeLink(word('Descarregar .kt','Download .kt'),sourceURL(name),'button secondary small');
      download.download=name.split('/').pop();
      actions.append(button(word('Copiar código','Copy code'),()=>copyText(text,block,status)),download);
      if(runnable){
        const play=makeLink('Kotlin Playground ↗',playground(text),'button small');play.target='_blank';play.rel='noopener';actions.append(play);
      }
      loading.replaceWith(actions,block,status);
    }).catch(()=>{
      loading.replaceChildren(makeLink(word('Abrir o ficheiro Kotlin','Open the Kotlin file'),sourceURL(name)));
    });
  }
  function renderCode(s){
    const pane=$('code-pane');
    pane.replaceChildren();
    const ex=exampleName(s), same=sourceURL(ex)===sourceURL(s.source);
    pane.append(node('h2','',same?word('Programa completo','Complete program'):word('Ficheiro do diapositivo','Source for this slide')));
    const fileBox=node('section','chess-code-source');pane.append(fileBox);
    fillCode(fileBox,s.source,same);
    if(!same){
      const example=node('details','solution-details');
      example.append(node('summary','',word('Programa completo para o Playground','Complete program for Playground')));
      example.addEventListener('toggle',function load(){
        if(!example.open)return;
        example.removeEventListener('toggle',load);fillCode(example,ex,true);
      });
      pane.append(example);
    }
  }
  function renderLinks(s) {
    const links=$('source-links');
    const file=makeLink(s.source.split('/').pop(),sourceURL(s.source));
    const play=makeLink(word('Abrir no Kotlin Playground ↗','Open in Kotlin Playground ↗'),'https://play.kotlinlang.org/');
    attachPlayground(play,exampleName(s));
    links.replaceChildren(node('span','source-links-label',word('Código','Source')),file,play);
  }
  function showView(v) {
    active=v;
    views.forEach(key=>{
      const selected=key===v,b=$('tab-'+key);
      b.tabIndex=selected?0:-1;b.setAttribute('aria-selected',String(selected));$('panel-'+key).hidden=!selected;
    });
    if(v==='code')renderCode(slides[current]);
    markCurrent();
    setHash();
  }
  function go(index,view=active,save=true) {
    current=Math.max(0,Math.min(slides.length-1,index));const s=slides[current],n=current+1;
    $('slide-number').value=n;$('previous-slide').disabled=n===1;$('next-slide').disabled=n===slides.length;
    $('progress-fill').style.width=(100*n/slides.length)+'%';$('slide-progress').setAttribute('aria-valuenow',n);
    $('slide-progress').setAttribute('aria-valuetext',slideLabel+' '+n+' / '+slides.length);
    renderSlide(s);renderRead(s);renderLinks(s);
    showView(view);
    $('reader-announcer').textContent=slideLabel+' '+n+' / '+slides.length+'. '+clean(s[lang].title);
    if(save){try{localStorage.setItem('coimbra-chess-slide',s.id);}catch{}}
  }
  function events(){
    $('slide-search').addEventListener('input',tableOfContents);
    $('slide-toc').addEventListener('click',e=>{
      const link=e.target.closest('a[data-index]');if(!link||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();go(Number(link.dataset.index));
      if(matchMedia('(max-width:680px)').matches)$('toc-shell').open=false;
    });
    $('previous-slide').addEventListener('click',()=>go(current-1));
    $('next-slide').addEventListener('click',()=>go(current+1));
    const jump=()=>{const n=Number($('slide-number').value);go(Number.isInteger(n)&&n>0?n-1:current);};
    $('slide-number').addEventListener('change',jump);
    $('slide-number').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();jump();$('slide-number').blur();}});
    for(const [i,v] of views.entries()){
      const tab=$('tab-'+v);
      tab.addEventListener('click',()=>showView(v));
      tab.addEventListener('keydown',e=>{
        const k={ArrowLeft:(i+2)%3,ArrowRight:(i+1)%3,Home:0,End:2}[e.key];if(k===undefined)return;
        e.preventDefault();e.stopPropagation();showView(views[k]);$('tab-'+views[k]).focus();
      });
    }
    document.addEventListener('keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,select,textarea,[contenteditable=true],[role=tablist]'))return;
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();go(current+(e.key==='ArrowLeft'?-1:1));}
    });
    addEventListener('hashchange',()=>{const h=readLocation();if(h.known)go(h.index,h.view);});
    if(!document.fullscreenEnabled)$('fullscreen').hidden=true;
    $('fullscreen').addEventListener('click',()=>{showView('slide');$('fullscreen-frame').requestFullscreen().catch(()=>{$('reader-announcer').textContent=word('Ecrã inteiro indisponível.','Full screen is unavailable.');});});
    $('fullscreen-exit').addEventListener('click',()=>{if(document.fullscreenElement)document.exitFullscreen();});
  }
  async function init(){
    if(matchMedia('(max-width:680px)').matches)$('toc-shell').open=false;
    try{
      const response=await fetch('../chess-reader/slides.json');if(!response.ok)throw new Error('slides');
      const data=await response.json();slides=[cover,...data.slides];
      groups={capa:word('Aula','Lecture')};for(const [id,names] of Object.entries(data.groups))groups[id]=names[pt?0:1];
      let h=readLocation();
      if(!location.hash){try{const last=slides.findIndex(s=>s.id===localStorage.getItem('coimbra-chess-slide'));if(last>=0)h.index=last;}catch{}}
      $('slide-total').textContent=slides.length;$('slide-number').max=slides.length;$('slide-progress').setAttribute('aria-valuemax',slides.length);
      $('loading').hidden=true;$('material').hidden=false;tableOfContents();events();
      const original=location.hash;go(h.index,h.view,false);if(!h.known){history.replaceState(null,'',original);}
    }catch{
      $('loading').textContent=word('Consulte a ficha de trabalho ou os diapositivos em PDF nas ligações desta página.','Use the worksheet or the PDF slides linked on this page.');
      $('loading').setAttribute('role','alert');$('toc-shell').hidden=true;
    }
  }
  init();
})();

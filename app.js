'use strict';
const $=id=>document.getElementById(id);
let news=[],videos=[],view='accueil',page=0;
function loadLocal(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}
let fav=new Set(loadLocal('positiv-fav',[]));
function save(){try{localStorage.setItem('positiv-fav',JSON.stringify([...fav]))}catch{}}
function node(tag,text){const n=document.createElement(tag);if(text)n.textContent=text;return n}
function safe(s){try{const u=new URL(s);return u.protocol==='https:'?u.href:null}catch{return null}}
async function data(path){const r=await fetch(path,{cache:'no-cache'});if(!r.ok)throw Error(path);return r.json()}
function render(){
$('fav-count').textContent=fav.size;
$('news-view').hidden=view==='transparence';$('transparency-view').hidden=view!=='transparence';
if(view==='transparence')return;
let list=(view==='videos'?videos:news).filter(x=>view!=='favoris'||fav.has(x.url));
const q=$('search').value.toLowerCase();
list=list.filter(x=>[x.title,x.source,x.theme,x.category].join(' ').toLowerCase().includes(q)&&['category','language','region'].every(k=>!$(k).value||(x[k]|| (k==='category'?x.theme:''))===$(k).value));
$('feed-title').textContent=view==='videos'?'Vidéos':view==='favoris'?'Favoris':'Les actualités';
$('count').textContent=list.length+' résultat(s)';page=Math.max(0,Math.min(page,Math.ceil(list.length/12)-1));
$('feed').replaceChildren();$('status').hidden=list.length>0;$('status').textContent=view==='videos'?'Aucune vidéo validée disponible.': 'Aucun article disponible pour cette sélection.';
for(const x of list.slice(page*12,page*12+12)){
const url=safe(x.url);if(!url)continue;
const a=node('article');a.className='card';a.append(node('h3',x.title),node('p',[x.source,x.channel,x.category||x.theme].filter(Boolean).join(' · ')));
if(x.published)a.append(node('p',x.published.slice(0,10)));
if(x.summary)a.append(node('p',x.summary));
if(view==='videos'&&/^[\w-]{11}$/.test(x.id)){const b=node('button','Lire la vidéo');b.onclick=()=>{const f=node('iframe');f.src='https://www.youtube-nocookie.com/embed/'+x.id;f.title=x.title;f.allowFullscreen=true;f.setAttribute('allowfullscreen','');f.setAttribute('allow','autoplay; encrypted-media; picture-in-picture; fullscreen');f.style.cssText='width:100%;aspect-ratio:16/9;border:0';const wrap=node('div');wrap.append(f);const full=node('button','Plein écran');full.onclick=async()=>{try{if(f.requestFullscreen)await f.requestFullscreen();else if(f.webkitRequestFullscreen)f.webkitRequestFullscreen();else full.textContent='Utilisez le bouton plein écran du lecteur YouTube'}catch{full.textContent='Utilisez le bouton plein écran du lecteur YouTube'}};wrap.append(full);b.replaceWith(wrap)};a.append(b)}
const link=node('a','Voir la source');link.href=url;link.target='_blank';link.rel='noopener noreferrer';a.append(link);
if(view!=='videos'){const b=node('button',fav.has(url)?'Retirer des favoris':'Ajouter aux favoris');b.onclick=()=>{fav.has(url)?fav.delete(url):fav.add(url);save();render()};a.append(b)}
$('feed').append(a)}
$('page-label').textContent=(page+1)+' / '+Math.max(1,Math.ceil(list.length/12));$('previous').disabled=page===0;$('next').disabled=(page+1)*12>=list.length;
}
function filters(){for(const k of ['category','language','region']){const el=$(k);el.replaceChildren(new Option('Toutes',''));for(const v of [...new Set((view==='videos'?videos:news).map(x=>x[k]||(k==='category'?x.theme:null)).filter(Boolean))].sort())el.add(new Option(v,v))}}
const tab=node('button','Vidéos');tab.dataset.view='videos';document.querySelector('.tabs').insertBefore(tab,document.querySelector('[data-view="favoris"]'));
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>{view=b.dataset.view;page=0;for(const t of document.querySelectorAll('[data-view]')){t.classList.toggle('active',t===b);if(t===b)t.setAttribute('aria-current','page');else t.removeAttribute('aria-current')}filters();render()};
for(const k of ['search','category','language','region'])$(k).addEventListener('input',()=>{page=0;render()});
$('previous').onclick=()=>{page--;render()};$('next').onclick=()=>{page++;render()};
$('theme').onclick=()=>{const dark=document.documentElement.dataset.theme!=='dark';document.documentElement.dataset.theme=dark?'dark':'light';try{localStorage.setItem('positiv-theme',JSON.stringify(document.documentElement.dataset.theme))}catch{}};
document.documentElement.dataset.theme=loadLocal('positiv-theme','light');
Promise.allSettled([data('data/news.json'),data('data/videos.json')]).then(([n,v])=>{if(n.status==='fulfilled'){news=Array.isArray(n.value)?n.value:n.value.articles||[];$('last-update').textContent=n.value.updated||'Non disponible';$('source-list').textContent=[...new Set(news.map(x=>x.source).filter(Boolean))].join(', ')||'Aucune source disponible'}else $('source-list').textContent='Collecte des articles indisponible';if(v.status==='fulfilled'&&Array.isArray(v.value))videos=v.value.filter(x=>x.status==='approved'&&x.duration>0&&x.duration<=600);filters();render()});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});

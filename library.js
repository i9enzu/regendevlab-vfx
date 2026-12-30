'use strict';
const $ = selector => document.querySelector(selector);
const {effects,terms} = window.LAB;
const dialog = $('#detail'), license = $('#terms'), search = $('input');
const format = $('#format'), collection = $('#collection'), cards = $('#cards');
let limit = 18;
const el = (tag, text) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
};
function icon(id) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  const use = document.createElementNS(svg.namespaceURI,'use');
  use.setAttribute('href','#'+id);
  svg.append(use);
  return svg;
}
function videoFor(item) {
  const video = el('video');
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.poster = item.poster;
  video.src = item.clip;
  return video;
}
function card(item) {
  const node = el('button'), art = el('div'), caption = el('div');
  const img = el('img');
  img.src = item.poster;
  img.alt = '';
  img.loading = 'lazy';
  art.append(img);
  if (item.clip && matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches) {
    node.onmouseenter = () => {
      if (art.querySelector('video')) return;
      const video = videoFor(item);
      art.append(video);
      video.play().catch(() => video.remove());
    };
    node.onmouseleave = () => art.querySelector('video')?.remove();
  }
  caption.className = 'caption';
  caption.append(icon('external'), el('strong',item.name), el('span',item.files.map(f=>f.label).join(' · ')));
  node.className = 'card';
  node.append(art, caption, el('b','FREE'));
  node.onclick = () => { node.onmouseleave?.(); location.hash = 'effect/'+item.id; };
  return node;
}
function draw() {
  const words = search.value.trim().toLowerCase().split(/\s+/);
  const found = effects.filter(item => (!collection.value || collection.value === item.collection)
    && (!format.value || item.files.some(f => f.label === format.value))
    && words.every(w => (item.name+' '+item.collection+' '+item.description).toLowerCase().includes(w)));
  $('#count').textContent = found.length === 1 ? '1 effect' : found.length+' effects';
  cards.replaceChildren(...found.slice(0,limit).map(card));
  $('#more').hidden = found.length <= limit;
  $('#noMatches').hidden = !!found.length;
}
function showRoute() {
  const item = effects.find(x => location.hash === '#effect/'+x.id);
  if (!item) { if (dialog.open) dialog.close(); return; }
  $('#itemName').textContent = item.name;
  $('#itemSet').textContent = item.collection;
  $('#desc').textContent = item.description;
  $('#share').textContent = 'Copy link';
  const media = item.clip ? videoFor(item) : el('img');
  if (item.clip) {
    media.controls = true;
    media.autoplay = !matchMedia('(prefers-reduced-motion:reduce)').matches;
  } else { media.src = item.poster; media.alt = item.name; }
  $('#media').replaceChildren(media);
  $('#files').replaceChildren();
  for (const file of item.files) {
    const link = el('a');
    link.className = 'primary';
    link.download = '';
    link.href = file.url;
    const size = file.size > 1048576 ? (file.size/1048576).toFixed(1)+' MB' : Math.ceil(file.size/1024)+' KB';
    link.append(icon('down'), el('span','Download '+file.label), el('span',size));
    $('#files').append(link, el('p',file.note));
  }
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function reset() { limit = 18; draw(); }
if (effects.length) {
  $('#library').hidden = false;
  $('#intro').textContent = 'Find a spell, preview the cast and download the files for your next game. Every effect in the library is free.';
  $('#action').href = '#library';
  $('#action').replaceChildren('Browse effects',icon('down'));
  for (const value of [...new Set(effects.flatMap(x => x.files.map(f=>f.label)))].sort()) format.add(new Option(value,value));
  for (const value of [...new Set(effects.map(x => x.collection))].sort()) collection.add(new Option(value,value));
  search.oninput = format.onchange = collection.onchange = reset;
  $('#noMatches button').onclick = () => { search.value = format.value = collection.value = ''; reset(); };
  $('#more').onclick = () => { limit += 18; draw(); };
  draw();
} else { $('nav .active').href = '#top'; }
license.querySelector('p').textContent = terms || 'Each download will include a license explaining how you can use and modify the files in your game. The first pack hasn’t been released yet.';
for (const b of document.querySelectorAll('.license')) b.onclick = () => license.showModal();
for (const d of [dialog,license]) {
  d.querySelector('.close').onclick = () => d.close();
  d.onclick = e => { 
    const r = d.getBoundingClientRect();
    if (e.target === d && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) d.close();
  };
}
dialog.onclose = () => {
  $('#media').replaceChildren();
  if (location.hash.startsWith('#effect/')) history.replaceState(null,'',location.pathname+location.search);
};
$('#share').onclick = async () => {
  try { await navigator.clipboard.writeText(location.href); $('#share').textContent = 'Link copied'; }
  catch { window.prompt('Copy the effect link',location.href); }
};
window.addEventListener('hashchange',showRoute);
showRoute();

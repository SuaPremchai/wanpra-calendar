import { loadCalendarDataset } from '../data/repository.js';
import { buildCalendarEvents } from '../core/calendar.js';
import { addDays, TIMEZONE } from '../core/date.js';
import { monthCells } from '../core/month-grid.js';

const byId = id => document.getElementById(id);
const dateFormat = new Intl.DateTimeFormat('th-TH', { dateStyle:'full',timeZone:'UTC' });
const monthFormat = new Intl.DateTimeFormat('th-TH', {month:'long',year:'numeric',timeZone:'UTC'});
const format = (formatter, date) => formatter.format(new Date(date+'T00:00:00Z'));
const labels = {wanphra:'วันพระ',wankon:'วันโกน',important:'วันสำคัญ'};
const status = byId('load-state');
const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
  year:'numeric',month:'2-digit',day:'2-digit',timeZone:TIMEZONE,
}).formatToParts(new Date()).map(({type,value}) => [type,value]));
const today = `${parts.year}-${parts.month}-${parts.day}`;

function element(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value) node.textContent = value;
  return node;
}
function show(dataset){
  const bounds = dataset.metadata.coverage;
  const {from,to} = bounds;
  const events = buildCalendarEvents(dataset,{from,to,includeWanKon:true});
  const grouped = new Map();
  for (const event of events) {
    if (!grouped.has(event.date)) grouped.set(event.date,[]);
    grouped.get(event.date).push(event);
  }
  let selected = today < from ? from : today > to ? to : today;
  const inRange = date => date >= from && date <= to;
  const monthOf = date => date.slice(0,7);
  function moveMonth(delta){
    const [y,m] = monthOf(selected).split('-').map(Number);
    const target = new Date(Date.UTC(y,m-1+delta,1)).toISOString().slice(0,7);
    const first = monthCells(target,bounds).find(Boolean);
    if(first){selected=first;render();}
  }
  function render(focus=false){
    const month = monthOf(selected);
    const monthHeading = monthFormat.formatToParts(new Date(month+'-01T00:00:00Z'));
    byId('month-name').replaceChildren(...monthHeading.map(({type,value}) =>
      type === 'year' ? element('span','month-year',value) : document.createTextNode(value)));
    byId('selected').textContent = format(dateFormat,selected);
    byId('prev').disabled = month <= monthOf(from);
    byId('next').disabled = month >= monthOf(to);
    byId('today').disabled = !inRange(today);
    const cells = byId('days');
    cells.replaceChildren();
    for(const [index,date] of monthCells(month,bounds).entries()){
      if(!date){ const spacer=element('span','day-spacer');spacer.setAttribute('aria-hidden','true');cells.append(spacer);continue; }
      const entries = grouped.get(date) ?? [];
      const weekend = index % 7 === 0 || index % 7 === 6;
      const button=element('button',weekend ? 'day weekend' : 'day');
      button.append(element('span','day-number',String(Number(date.slice(-2)))));
      button.type='button';button.dataset.date=date;button.tabIndex=date===selected?0:-1;
      const kinds=[...new Set(entries.map(e=>e.type))];
      button.setAttribute('aria-label',[format(dateFormat,date),...entries.map(e=>e.type==='important'?e.title:labels[e.type])].join(' · '));
      button.setAttribute('aria-pressed',String(date===selected));
      if(date===today)button.setAttribute('aria-current','date');
      const chips=element('span','day-chips');chips.setAttribute('aria-hidden','true');
      for(const kind of kinds){
        const chip=element('span','day-chip '+kind);
        const title=kind==='important' ? entries.find(e=>e.type===kind).title : labels[kind];
        chip.append(element('i','mark '+kind),element('span','chip-full',title));
        if(kind==='important')chip.append(element('span','chip-short','สำคัญ'));
        chips.append(chip);
      }
      button.append(chips);cells.append(button);
    }
    const list=byId('events');
    list.replaceChildren();
    const entries=grouped.get(selected)??[];
    if(!entries.length){
      list.append(element('p','empty','ไม่มีวันพระ วันโกน หรือวันสำคัญในวันนี้'));
      const next=events.find(event=>event.date>selected && event.type==='wanphra');
      if(next){
        const shortcut=element('button','next-wanphra','วันพระถัดไป · '+format(dateFormat,next.date));
        shortcut.type='button';
        shortcut.addEventListener('click',()=>{selected=next.date;render(true);});
        list.append(shortcut);
      }
    }
    for(const event of entries){
      const row=element('div','event'), detail=element('div');
      detail.append(element('strong','',event.title),element('small','',event.description));
      if(event.status==='provisional-source-verified')detail.append(element('small','','ข้อมูลล่วงหน้า รอแหล่งยืนยันเพิ่มเติม'));
      const marker=element('i','mark '+event.type);marker.setAttribute('aria-hidden','true');
      row.append(marker,detail);list.append(row);
    }
    if(focus)cells.querySelector('[aria-pressed=true]')?.focus();
  }
  byId('days').addEventListener('click',event=>{
    const date=event.target.closest('button')?.dataset.date;
    if(date){selected=date;render(true);}
  });
  byId('days').addEventListener('keydown',event=>{
    const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[event.key];
    if(!delta || !event.target.matches('button'))return;
    event.preventDefault();
    const date=addDays(selected,delta);
    if(inRange(date)){selected=date;render(true);}
  });
  byId('show-details').addEventListener('click',()=>byId('selected').focus());
  byId('today').addEventListener('click',()=>{selected=today;render(true);});
  byId('prev').addEventListener('click',()=>{moveMonth(-1);if(byId('prev').disabled)byId('next').focus();});
  byId('next').addEventListener('click',()=>{moveMonth(1);if(byId('next').disabled)byId('prev').focus();});
  byId('coverage').textContent=`ข้อมูลที่รองรับ พ.ศ. ${bounds.beYears.join('–')} · เวลาไทย (Asia/Bangkok)`;
  render();
  status.hidden=true;
  byId('view').hidden=false;
}

function openLegacySection() {
  if (!['#builder','#preview','#help','#faq'].includes(location.hash)) return false;
  location.replace('./settings.html'+location.hash);
  return true;
}

if (!openLegacySection()) {
  window.addEventListener('hashchange',openLegacySection);
  if ('serviceWorker' in navigator) {
    window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
  }
  loadCalendarDataset().then(show).catch(()=>{
    status.textContent='โหลดข้อมูลปฏิทินไม่สำเร็จ ลองรีเฟรชหน้านี้อีกครั้ง';
  });
}

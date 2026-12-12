import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

type IconName =
  | 'up' | 'down' | 'copy' | 'trash' | 'download'
  | 'grid'
  | 'folder'
  | 'template'
  | 'chart'
  | 'database'
  | 'settings'
  | 'help'
  | 'plus'
  | 'search'
  | 'bell'
  | 'chevron'
  | 'more'
  | 'arrow'
  | 'users'
  | 'clock'
  | 'sparkle' | 'grip'

const iconPaths: Record<IconName, React.ReactNode> = {
  up: <path d="m6 14 6-6 6 6" />,
  down: <path d="m6 10 6 6 6-6" />,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></>,
  trash: <><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7M14 10v7"/></>,
  download: <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
  folder: <path d="M3 7.5V18a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9.5a2 2 0 0 0-2-2h-7l-2-3H5a2 2 0 0 0-2 2Z" />,
  template: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M9 9v12" /></>,
  chart: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>,
  database: <><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V21h-4v-.08A1.7 1.7 0 0 0 9 19.37a1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.63 15 1.7 1.7 0 0 0 3.08 14H3v-4h.08A1.7 1.7 0 0 0 4.63 9a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.63 1.7 1.7 0 0 0 10 3.08V3h4v.08A1.7 1.7 0 0 0 15 4.63a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.37 9 1.7 1.7 0 0 0 20.92 10H21v4h-.08A1.7 1.7 0 0 0 19.4 15Z" /></>,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.7 9a2.5 2.5 0 1 1 3.3 2.37c-.62.25-1 .88-1 1.55V14M12 18h.01" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></>,
  chevron: <path d="m8 10 4 4 4-4" />,
  more: <><circle cx="5" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="19" cy="12" r="1" fill="currentColor" stroke="none" /></>,
  arrow: <><path d="M5 12h14M14 7l5 5-5 5" /></>,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  grip: <><circle cx="9" cy="5" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="19" r="1"/></>,
  sparkle: <path d="m12 3 1.4 4.1L17.5 8.5l-4.1 1.4L12 14l-1.4-4.1-4.1-1.4 4.1-1.4L12 3ZM18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" />,
}

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{iconPaths[name]}</svg>
}



type Source = 'file' | 'sql';
type SlideSpec = { id: number; title: string; report_type: string; period: string; period_end: string; indicator: string; chart_type: string };


const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];

function PeriodPicker({value, end, onChange}: {value: string; end: string; onChange: (start: string, end: string) => void}) {
  const [anchor, setAnchor] = useState('');
  const [error, setError] = useState('');
  const format = (v: string) => v.length === 7 ? MONTHS[Number(v.slice(5)) - 1] + ' ' + v.slice(0, 4) : v.split('-').reverse().join('.');
  const startMark = anchor || value;
  const endMark = anchor || end;
  const [open, setOpen] = useState(false);
  const [months, setMonths] = useState(false);
  const [cursor, setCursor] = useState(new Date());
  const root = React.useRef<HTMLDivElement>(null);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const year = cursor.getUTCFullYear();
  const month = cursor.getUTCMonth();
  const prefix = cursor.toISOString().slice(0, 7);
  const first = new Date(cursor);
  first.setUTCDate(1);
  const last = new Date(first);
  last.setUTCMonth(month + 1, 0);
  const offset = (first.getUTCDay() + 6) % 7;
  const choose = (start: string, finish: string) => {
    onChange(start, finish);
    setOpen(false);
    trigger.current?.focus();
  };
  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);
  const move = (step: number) => {
    const next = new Date(first);
    next.setUTCMonth(month + step * (months ? 12 : 1));
    if (next.getUTCFullYear() >= 1 && next.getUTCFullYear() <= 9999) setCursor(next);
  };
  return <div className="period-picker" ref={root} onKeyDown={e => {
    if (open && e.key === 'Escape') { setOpen(false); trigger.current?.focus(); }
  }}>
    <button type="button" ref={trigger} className="period-trigger" aria-expanded={open} onClick={() => {
      const initial = validPeriod(value) ? new Date(value.slice(0, 7) + '-01T00:00:00Z') : new Date();
      setAnchor(''); setError(''); setCursor(initial); setMonths(false); setOpen(!open);
    }}>
      <span>{format(value)}{end !== value && ' – ' + format(end)}</span><span aria-hidden="true">▦</span>
    </button>
    {open && <div className="period-popover" role="group" aria-label="Календарь">
      <p aria-live="polite">{months ? 'Выберите месяц целиком.' : error || (anchor ? 'С ' + format(anchor) + '. Выберите последний день.' : 'Выберите первый день периода.')}</p>
      <div className="period-year">
        <button type="button" aria-label={months ? 'Предыдущий год' : 'Предыдущий месяц'} onClick={() => move(-1)}>‹</button>
        <button type="button" className="period-heading" onClick={() => setMonths(!months)}>
          {months ? year : MONTHS[month] + ' ' + year}</button>
        <button type="button" aria-label={months ? 'Следующий год' : 'Следующий месяц'} onClick={() => move(1)}>›</button>
      </div>
      {months ? <div className="period-months">{MONTHS.map((name, index) => {
        const next = new Date(first); next.setUTCMonth(index);
        return <button type="button" key={name} className={index === month ? 'selected' : ''} onClick={() => {
          const period = next.toISOString().slice(0, 7);
          choose(period, period);
        }}>{name}</button>;
      })}</div> : <div className="period-months period-days">
        {['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(day => <span key={day}>{day}</span>)}
        {Array.from({length: offset}, (_, i) => <span aria-hidden="true" key={'space'+i}/>)}
        {Array.from({length: last.getUTCDate()}, (_, i) => {
          const date = prefix + '-' + String(i + 1).padStart(2, '0');
          return <button type="button" key={date} aria-label={date} aria-pressed={date >= startMark && date <= endMark}
            className={date === startMark || date === endMark ? 'selected' : date > startMark && date < endMark ? 'in-range' : ''}
            onClick={() => {
              if (!anchor) setAnchor(date);
              else if (date < anchor) setError('Последний день должен быть не раньше первого.');
              else choose(anchor, date);
            }}>{i + 1}</button>;
        })}
      </div>}
    </div>}
  </div>;
}

function validPeriod(value: string): boolean {
  if (!/^\d{4}-(0[1-9]|1[0-2])(-\d{2})?$/.test(value) || value.startsWith('0000')) return false;
  if (value.length === 7) return true;
  const parsed = new Date(value + 'T00:00:00Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function periodError(slide: SlideSpec, periods?: string[]): string {
  if (!validPeriod(slide.period)) return 'Выберите корректное начало периода.';
  const range = slide.report_type === 'dynamics' || slide.period.length === 10;
  const end = range ? slide.period_end : slide.period;
  if (!validPeriod(end) || end.length !== slide.period.length) return 'Выберите корректный конец периода.';
  if (end < slide.period) return 'Конец периода раньше начала.';
  if (periods && !periods.some(p => p.slice(0, slide.period.length) >= slide.period && p.slice(0, slide.period.length) <= end && p.length >= slide.period.length))
    return 'За выбранный период нет данных.';
  return '';
}

function App({user, logout}: {user: Account; logout: () => Promise<void>}) {
  const [page, setPage] = useState<'home' | 'builder' | 'help' | 'users' | 'presentations'>('home');
  const canBuild = user.role === 'admin' || user.role === 'analyst';
  const navigate = (next: typeof page) => { setPage(next); window.scrollTo({top: 0, behavior: 'instant'}); };
  const pages = [{id: 'home', label: 'Главная', icon: 'grid'}, {id: 'builder', label: 'Конструктор', icon: 'template'}, {id: 'presentations', label: 'Презентации', icon: 'folder'}, {id: 'users', label: 'Пользователи', icon: 'users'}, {id: 'help', label: 'Инструкция', icon: 'help'}] as const;
  const visiblePages = pages.filter(p => (p.id !== 'builder' || canBuild) && (p.id !== 'users' || user.role === 'admin'));
  const [source, setSource] = useState<Source>('file');
  const [file, setFile] = useState<File | null>(null);
  const [slideSpecs, setSlideSpecs] = useState<SlideSpec[]>([
    {id: 1, title: '', report_type: 'plan_fact', period: '2026-10', period_end: '2026-10', indicator: '', chart_type: 'column'}
  ]);
  const updateSlide = (id: number, field: keyof SlideSpec, value: string) => setSlideSpecs(items => items.map(item => item.id === id ? {...item, [field]: value} : item));
  const addSlide = () => setSlideSpecs(items => [...items, {id: Math.max(0, ...items.map(item => item.id)) + 1, title: '', report_type: 'plan_fact', period: items[items.length - 1].period, period_end: items[items.length - 1].period_end, indicator: '', chart_type: 'column'}]);
  const duplicateSlide = (id: number) => setSlideSpecs(items => {
    if (items.length >= 30) return items;
    const index = items.findIndex(item => item.id === id);
    if (index < 0) return items;
    const copy = {...items[index], id: Math.max(0, ...items.map(item => item.id)) + 1};
    const result = [...items]; result.splice(index + 1, 0, copy); return result;
  });
  const moveSlide = (index: number, delta: number) => setSlideSpecs(items => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return items;
    const result = [...items]; [result[index], result[target]] = [result[target], result[index]]; return result;
  });
  const [dragId, setDragId] = useState<number | null>(null);
  const [dropId, setDropId] = useState<number | null>(null);
  const reorderSlide = (from: number, to: number) => setSlideSpecs(items => {
    const a = items.findIndex(x => x.id === from), b = items.findIndex(x => x.id === to);
    if (a < 0 || b < 0 || a === b) return items;
    const result = [...items]; const [moved] = result.splice(a, 1); result.splice(b, 0, moved); return result;
  });
  const [expanded, setExpanded] = useState<number | null>(1);

  const [title, setTitle] = useState('Управленческая презентация');
  const [unit, setUnit] = useState('rub');
  const [decimals, setDecimals] = useState(2);
  const [style, setStyle] = useState('corporate');
  const [includeCover, setIncludeCover] = useState(true);
  const [subtitle, setSubtitle] = useState('Финансовые результаты организации');
  const [author, setAuthor] = useState('');
  const [dbUrl] = useState('configured');
  const [query, setQuery] = useState('SELECT period, category, plan, fact, kind FROM public.finance_data ORDER BY period, category');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [configMessage, setConfigMessage] = useState('');
  type SavedTemplate = {id: number; user_id: number; name: string; updated_at: string; config: {version: number; title: string; style: string; include_cover: boolean; subtitle: string; author: string; unit: string; decimals: number; slides: Omit<SlideSpec, 'id'>[]}};
  const [templates, setTemplates] = useState<SavedTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<number | null>(null);
  const [loadedTemplate, setLoadedTemplate] = useState<number | null>(null);
  const [templateName, setTemplateName] = useState('');
  const [templateBusy, setTemplateBusy] = useState(false);
  function saveConfig() {
    const config = {version: 1, title, style, include_cover: includeCover, subtitle, author, unit, decimals,
      slides: slideSpecs.map(({id, ...slide}) => slide)};
    const url = URL.createObjectURL(new Blob([JSON.stringify(config, null, 2)], {type: 'application/json'}));
    const link = document.createElement('a'); link.href = url; link.download = 'presentation-config.json';
    document.body.appendChild(link); link.click(); link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setConfigMessage('Конфигурация подготовлена к скачиванию');
  }
  async function loadConfig(file: File) {
    setConfigMessage('');
    try {
      if (file.size > 1024 * 1024) throw new Error('Размер конфигурации превышает 1 МБ');
      const config = JSON.parse(await file.text());
      const isText = (v: unknown): v is string => typeof v === 'string';
      const isPeriod = (v: unknown): v is string => isText(v) && validPeriod(v);
      if (!config || config.version !== 1 || !isText(config.title) || !config.title.trim() ||
          !['corporate', 'minimal', 'dark'].includes(config.style) || typeof config.include_cover !== 'boolean' ||
          !isText(config.subtitle) || !isText(config.author) || !Array.isArray(config.slides) ||
          config.slides.length < 1 || config.slides.length > 30) throw new Error('Некорректная конфигурация презентации');
      const importedUnit = config.unit === undefined ? 'rub' : config.unit;
      const importedDecimals = config.decimals === undefined ? 2 : config.decimals;
      if (!['rub', 'thousand', 'million'].includes(importedUnit) || !Number.isInteger(importedDecimals) || importedDecimals < 0 || importedDecimals > 4) throw new Error('Некорректные единицы измерения или точность округления');
      const slides: SlideSpec[] = config.slides.map((s: any, i: number) => {
        if (!s || !isText(s.title) || !isText(s.indicator) || !isPeriod(s.period) || !isPeriod(s.period_end) ||
            !['plan_fact', 'dynamics', 'expenses'].includes(s.report_type) || !['column', 'bar', 'line'].includes(s.chart_type) ||
            (s.report_type === 'dynamics' && s.period_end < s.period)) throw new Error(`Некорректные настройки слайда ${i + 1}`);
        return {id: i + 1, title: s.title, indicator: s.indicator, period: s.period, period_end: s.period_end,
          report_type: s.report_type, chart_type: s.chart_type};
      });
      setUnit(importedUnit); setDecimals(importedDecimals);
      setTitle(config.title); setStyle(config.style); setIncludeCover(config.include_cover);
      setSubtitle(config.subtitle); setAuthor(config.author); setSlideSpecs(slides); setExpanded(slides[0].id);
      setSelectedTemplate(null); setLoadedTemplate(null); setTemplateName('');
      setConfigMessage('Конфигурация загружена');
    } catch (error) { setConfigMessage(error instanceof Error ? error.message : 'Не удалось загрузить конфигурацию'); }
  }
  async function templateRequest(path = '', method = 'GET', body?: unknown) {
    const r = await fetch('/api/templates'+path, {method, headers: {'Content-Type':'application/json'}, ...(body === undefined ? {} : {body: JSON.stringify(body)})});
    const data = await r.json();
    if (!r.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Проверьте название и настройки шаблона');
    return data;
  }
  async function refreshTemplates() {
    setTemplateBusy(true);
    try { const items: SavedTemplate[] = await templateRequest(); setTemplates(items); setSelectedTemplate(old => items.some(t=>t.id===old) ? old : null); setLoadedTemplate(old => items.some(t=>t.id===old) ? old : null); }
    catch(e) { setConfigMessage(e instanceof Error ? e.message : 'Не удалось загрузить шаблоны'); }
    finally { setTemplateBusy(false); }
  }
  useEffect(() => { if (page === 'builder' && canBuild) void refreshTemplates(); }, [page, canBuild]);
  function loadTemplate() {
    const item = templates.find(t => t.id === selectedTemplate);
    if (!item || !window.confirm('Заменить текущие настройки презентации выбранным шаблоном?')) return;
    const c = item.config;
    setTitle(c.title); setStyle(c.style); setIncludeCover(c.include_cover); setSubtitle(c.subtitle); setAuthor(c.author);
    setUnit(c.unit); setDecimals(c.decimals); setSlideSpecs(c.slides.map((slide,i) => ({...slide,id:i+1}))); setExpanded(1);
    setLoadedTemplate(item.id); setTemplateName(item.name); setConfigMessage('Шаблон загружен');
  }
  async function saveTemplate(update: boolean) {
    if (update && (loadedTemplate === null || !window.confirm('Перезаписать выбранный шаблон текущими настройками?'))) return;
    setTemplateBusy(true); setConfigMessage('');
    try {
      const config = {version:1,title,style,include_cover:includeCover,subtitle,author,unit,decimals,slides:slideSpecs.map(({id,...slide})=>slide)};
      const item: SavedTemplate = await templateRequest(update ? '/'+loadedTemplate : '', update ? 'PUT' : 'POST', {name:templateName,config});
      setTemplates(old => [item,...old.filter(t=>t.id!==item.id)]); setSelectedTemplate(item.id); setLoadedTemplate(item.id); setTemplateName(item.name); setConfigMessage('Шаблон сохранен');
    } catch(e) {setConfigMessage(e instanceof Error ? e.message : 'Не удалось сохранить шаблон');}
    finally {setTemplateBusy(false);}
  }
  async function deleteTemplate() {
    if (selectedTemplate === null || !window.confirm('Удалить выбранный шаблон?')) return;
    setTemplateBusy(true);
    try { await templateRequest('/'+selectedTemplate,'DELETE'); setTemplates(old=>old.filter(t=>t.id!==selectedTemplate)); if (loadedTemplate===selectedTemplate) {setLoadedTemplate(null); setTemplateName('');} setSelectedTemplate(null); setConfigMessage('Шаблон удален'); }
    catch(e) {setConfigMessage(e instanceof Error ? e.message : 'Не удалось удалить шаблон');}
    finally {setTemplateBusy(false);}
  }
  type Preview = {count: number; rows: Record<string, string | number>[]; periods: string[]; categories: string[]; expenses: string[]};
  const [preview, setPreview] = useState<Preview | null>(null);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const resetPreview = () => { setPreview(null); setPreviewError(''); };
  async function inspect() {
    setPreviewBusy(true); resetPreview();
    try {
      let response: Response;
      if (source === 'file') {
        if (!file) throw new Error('Выберите CSV, XLSX или SQL-файл');
        if (file.size > 100 * 1000 * 1000) throw new Error('Размер файла превышает 100 МБ');
        const form = new FormData(); form.append('file', file);
        response = await fetch('/api/preview/file', {method: 'POST', body: form});
      } else {
        response = await fetch('/api/preview/sql', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({database_url: dbUrl, query})});
      }
      const data = await response.json();
      if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : `Ошибка HTTP ${response.status}`);
      setPreview(data);
    } catch (error) { setPreviewError(error instanceof Error ? error.message : 'Не удалось проверить данные'); }
    finally { setPreviewBusy(false); }
  }
  const indicatorControl = (item: SlideSpec) => {
    if (!preview) return <input value={item.indicator} onChange={e => updateSlide(item.id, 'indicator', e.target.value)} placeholder="Например, Выручка" />;
    const options = item.report_type === 'expenses' ? preview.expenses : preview.categories;
    return <select value={item.indicator} onChange={e => updateSlide(item.id, 'indicator', e.target.value)}>
      <option value="">{item.report_type === 'dynamics' ? 'Выберите показатель' : item.report_type === 'expenses' ? 'Все статьи расходов' : 'Все показатели'}</option>
      {item.indicator && !options.includes(item.indicator) && <option value={item.indicator}>{item.indicator} (нет в данных)</option>}
      {options.map(c => <option key={c} value={c}>{c}</option>)}
    </select>;
  };
  async function generate(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage('');
    try {
      if (slideSpecs.length < 1 || slideSpecs.length > 30) throw new Error('Добавьте от 1 до 30 диаграмм');
      for (const [index, slide] of slideSpecs.entries()) {
        const error = periodError(slide, preview?.periods);
        if (error) {
          setExpanded(slide.id);
          throw new Error(`Слайд ${index + 1}: ${error}`);
        }
      }
      let response: Response;
      if (source === 'file') {
        if (!file) throw new Error('Выберите CSV, XLSX или SQL-файл');
        if (file.size > 100 * 1000 * 1000) throw new Error('Размер файла превышает 100 МБ');
        const form = new FormData();
        form.append('slides_config', JSON.stringify(slideSpecs.map(({id, ...config}) => config)));
        form.append('file', file); form.append('period', slideSpecs[0].period);
        form.append('unit', unit); form.append('decimals', String(decimals));
        form.append('title', title); form.append('style', style);
        form.append('include_cover', String(includeCover)); form.append('subtitle', subtitle); form.append('author', author);
        response = await fetch('/api/generate/file', { method: 'POST', body: form });
      } else {
        response = await fetch('/api/generate/sql', { method: 'POST', headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({ database_url: dbUrl, query, slides_config: slideSpecs.map(({id, ...config}) => config), period: slideSpecs[0].period, unit, decimals, title, style, include_cover: includeCover, subtitle, author }) });
      }
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(typeof err.detail === 'string' ? err.detail : `Ошибка HTTP ${response.status}`);
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a'); link.href = url; link.download = 'report.pptx'; link.click();
      URL.revokeObjectURL(url);
      setMessage('Презентация сформирована и сохранена в разделе «Презентации»');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Неизвестная ошибка'); }
    finally { setBusy(false); }
  }
  return <div className="app-shell"><aside className="sidebar">
    <button type="button" className="brand" onClick={() => navigate('home')}><span className="brand-mark" aria-hidden="true"><i/><i/><i/></span><span className="brand-copy"><span>Конструктор<br/>презентаций</span><small>Финансовая отчетность</small></span></button>
    {canBuild && <button type="button" className="create-button" onClick={() => navigate('builder')}><Icon name="plus" size={18}/> Создать презентацию</button>}
    <p className="nav-caption">РАБОЧЕЕ ПРОСТРАНСТВО</p>
    <nav aria-label="Разделы приложения">{visiblePages.map(p => <button type="button" key={p.id} className={page === p.id ? 'nav-active' : ''} aria-current={page === p.id ? 'page' : undefined} onClick={() => navigate(p.id)}><Icon name={p.icon}/>{p.label}</button>)}</nav>

    <div className="account-footer"><Icon name="users"/><span className="account-identity">{user.login}<small>{roleLabels[user.role]}</small></span><button type="button" onClick={() => void logout()}>Выйти</button></div>
    </aside><main className="workspace" id="top"><div className="topbar"><span>Рабочее пространство <b>/</b> {pages.find(p => p.id === page)?.label}</span></div><div className="container">
    {page === 'home' && !canBuild && <div className="page-enter"><header><h1>Рабочее пространство руководителя</h1><p>Просматривайте опубликованные управленческие презентации.</p><button type="button" className="hero-button" onClick={()=>navigate('presentations')}>Открыть презентации <Icon name="arrow"/></button></header></div>}
    {page === 'presentations' && <PresentationsPage actor={user}/>}
    {page === 'users' && user.role === 'admin' && <UsersPage actor={user}/>}
    {page === 'home' && canBuild && <div className="page-enter"><header className="welcome-hero"><div className="hero-copy"><span className="hero-kicker">УПРАВЛЕНЧЕСКАЯ ОТЧЕТНОСТЬ</span><h1>Финансовые данные<br/>в готовую презентацию</h1><p>Автоматизированное формирование управленческих презентаций по финансовым данным организации.</p><button type="button" className="hero-button" onClick={() => navigate('builder')}>Создать презентацию <Icon name="arrow"/></button></div><div className="hero-art" aria-hidden="true"><div className="hero-sheet"><div className="hero-line"/><div className="hero-visual"><div className="hero-table">{[1,2,3,4,5,6].map(n => <i key={n}/>)}</div><div className="hero-bars">{[42,70,55,88,68].map((h,i) => <i key={i} style={{height: `${h}%`}}/>)}</div></div><div className="hero-line short"/></div></div></header>
    <h2 className="home-heading">Возможности приложения</h2><div className="feature-grid">{([{icon:'database',title:'Источники данных',text:'Загрузка CSV, XLSX, SQL и подключение к настроенной базе данных.'},{icon:'chart',title:'Финансовый анализ',text:'План-факт, динамика показателей и структура расходов.'},{icon:'template',title:'Гибкий конструктор',text:'Настройка состава, последовательности и оформления слайдов.'},{icon:'download',title:'Экспорт в PPTX',text:'Готовые таблицы и диаграммы с возможностью редактирования.'}] as const).map(f => <article className="feature-card" key={f.title}><span className="feature-icon"><Icon name={f.icon}/></span><h3>{f.title}</h3><p>{f.text}</p></article>)}</div>
    <h2 className="home-heading">Как это работает</h2><div className="workflow">{['Загрузите финансовые данные','Настройте содержание и оформление','Получите готовую презентацию'].map((t,i) => <div key={t}><span>{i+1}</span>{t}</div>)}</div></div>}
    {canBuild && <div className="builder-page" hidden={page !== 'builder'}><header><h1>Конструктор презентаций</h1><p>Загрузите данные и настройте содержание документа.</p></header>
    <form onSubmit={generate}><section className="template-panel"><div className="template-heading"><h2><span className="feature-icon"><Icon name="folder"/></span> Сохраненные шаблоны</h2></div><p className="hint">Загрузите настройки ранее созданной презентации. Исходные данные не сохраняются.</p>{templates.length ? <div className="template-controls"><select aria-label="Выбрать шаблон" value={selectedTemplate ?? ''} disabled={templateBusy || busy || previewBusy} onChange={e=>setSelectedTemplate(e.target.value ? Number(e.target.value):null)}><option value="">Выберите шаблон</option>{templates.map(t=><option key={t.id} value={t.id}>{t.name} · {new Date(t.updated_at).toLocaleDateString('ru-RU')}{user.role==='admin' ? ` · ID пользователя ${t.user_id}` : ''}</option>)}</select>{selectedTemplate!==null && <><button type="button" disabled={templateBusy || busy || previewBusy} onClick={loadTemplate}>Загрузить</button><button type="button" disabled={templateBusy || busy || previewBusy} onClick={deleteTemplate}>Удалить</button></>}</div> : <div className="template-empty">{templateBusy ? 'Загрузка шаблонов...' : 'Нет доступных шаблонов. Настройте презентацию и сохраните шаблон ниже.'}</div>}<div className="template-json"><label className="import-button"><Icon name="folder" size={18}/> Импорт JSON<input type="file" accept=".json,application/json" disabled={templateBusy || busy || previewBusy} onChange={e=>{const file=e.target.files?.[0]; e.target.value=''; if(file) void loadConfig(file);}}/></label></div>{configMessage && <p role="status">{configMessage}</p>}</section><section id="source"><h2><span className="feature-icon"><Icon name="database"/></span> Источник данных</h2><div className="tabs"><button type="button" className={source === 'file' ? 'active' : ''} disabled={previewBusy} onClick={() => {setSource('file'); resetPreview();}}>CSV / XLSX / SQL-файл</button><button type="button" className={source === 'sql' ? 'active' : ''} disabled={previewBusy} onClick={() => {setSource('sql'); resetPreview();}}>Подключение SQL</button></div>
      <div className="source-content" hidden={source !== 'file'}><label className="upload-zone">Файл с финансовыми показателями<input type="file" accept=".csv,.xlsx,.sql" disabled={previewBusy} onChange={e => {setFile(e.target.files?.[0] ?? null); resetPreview();}} required={source === 'file'} /></label></div>{source === 'sql' && <div className="source-content"><p className="hint">Используется подключение, настроенное на сервере.</p><label>SQL-запрос (только SELECT)<textarea value={query} disabled={previewBusy} onChange={e => {setQuery(e.target.value); resetPreview();}} rows={3} required /></label></div>}
      {source === 'file' && <p className="hint">Максимальный размер файла: 100 МБ</p>}
      <button type="button" className="preview-button" disabled={busy || previewBusy} onClick={inspect}>{previewBusy ? 'Проверка...' : 'Проверить и показать данные'}</button>
      {previewError && <p role="alert" className="status">{previewError}</p>}
      {preview && <div className="data-preview"><p role="status">Данные проверены. Записей: {preview.count}. Показано: {preview.rows.length}.</p><table><thead><tr>{['period','category','plan','fact','kind'].map(k => <th key={k}>{k}</th>)}</tr></thead><tbody>{preview.rows.map((r,i) => <tr key={i}>{['period','category','plan','fact','kind'].map(k => <td key={k}>{r[k]}</td>)}</tr>)}</tbody></table></div>}</section>
      <section id="settings"><h2><span className="feature-icon"><Icon name="settings"/></span> Настройки презентации</h2>
      <label>Название презентации<input value={title} onChange={e => setTitle(e.target.value)} required /></label>
      <fieldset className="style-picker"><legend>Стиль оформления PPTX</legend><div className="style-options">{[
        {id:'corporate', label:'Корпоративный', bg:'#FFFFFF', title:'#19324B', accent:'#2B6CB0', text:'#263445', header:'#DCEAF7', secondary:'#E8A23A'},
        {id:'minimal', label:'Минималистичный', bg:'#FFFFFF', title:'#202020', accent:'#555555', text:'#333333', header:'#F0F0F0', secondary:'#A0A0A0'},
        {id:'dark', label:'Темный', bg:'#16202D', title:'#FFFFFF', accent:'#63C7D4', text:'#E7EDF4', header:'#304356', secondary:'#F2BD68'}
      ].map(t => <label key={t.id} className={`style-option ${style === t.id ? 'chosen' : ''}`}><input type="radio" name="pptx-style" value={t.id} checked={style === t.id} onChange={() => setStyle(t.id)}/><svg viewBox="0 0 240 135" aria-hidden="true"><rect width="240" height="135" fill={t.bg}/><text x="11" y="17" fontSize="10" fontWeight="bold" fill={t.title}>План-фактный анализ</text><rect x="11" y="22" width="26" height="2" fill={t.accent}/>{[0,1,2,3].map(r => <g key={r}>{[0,1,2].map(k => <g key={k}><rect x={9+k*43} y={28+r*20} width="43" height="20" fill={r===0?t.header:t.bg} stroke={t.header} strokeWidth=".7"/><text x={13+k*43} y={40+r*20} fontSize="6" fill={t.text}>{r===0?['Показатель','План','Факт'][k]:k===0?['','Выручка','Расходы','Прибыль'][r]:['','120','80','40'][r]}</text></g>)}</g>)}<path d="M151 38V108H230" stroke={t.text} opacity=".4" fill="none"/>{[0,1,2].map((n) => <g key={n}><rect x={156+n*24} y={108-[58,37,24][n]} width="8" height={[58,37,24][n]} fill={t.accent}/><rect x={165+n*24} y={108-[52,42,29][n]} width="8" height={[52,42,29][n]} fill={t.secondary}/></g>)}<text x="11" y="124" fontSize="6" fill={t.text}>тыс. руб.</text></svg><span>{t.label}</span></label>)}</div></fieldset>
      <div className="grid"><label>Единицы измерения<select value={unit} onChange={e => setUnit(e.target.value)}><option value="rub">руб.</option><option value="thousand">тыс. руб.</option><option value="million">млн руб.</option></select></label><label>Количество знаков после запятой<select value={decimals} onChange={e => setDecimals(Number(e.target.value))}>{[0, 1, 2, 3, 4].map(n => <option key={n} value={n}>{n}</option>)}</select></label></div>
      <label className="check"><input type="checkbox" checked={includeCover} onChange={e => setIncludeCover(e.target.checked)} /> Добавить титульный слайд</label>
      {includeCover && <div className="cover-fields"><label>Подзаголовок<input value={subtitle} onChange={e => setSubtitle(e.target.value)} /></label><label>Автор / организация<input value={author} onChange={e => setAuthor(e.target.value)} /></label></div>}
      </section>
      <section id="slides"><div className="section-heading"><h2><span className="feature-icon"><Icon name="template"/></span> Конструктор слайдов</h2><span className="counter">Текущее количество слайдов: {slideSpecs.length + (includeCover ? 1 : 0)}</span></div>
      <div className="slide-builder">
        {includeCover && <div className="slide-outline cover-outline"><span className="slide-number">1</span><div><strong>Титульный слайд</strong><small>{title}</small></div><span className="muted">Обложка</span></div>}
        {slideSpecs.map((item, index) => <div className={`slide-card ${dragId === item.id ? 'dragging' : ''} ${dropId === item.id && dragId !== item.id ? 'drop-target' : ''}`} key={item.id} onDragOver={e => {if (dragId !== null) {e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setDropId(item.id);}}} onDrop={e => {if (dragId !== null) {e.preventDefault(); reorderSlide(dragId, item.id); setDragId(null); setDropId(null);}}}>
          <div className="slide-card-head"><span className="drag-handle" draggable title="Перетащите для изменения порядка" aria-hidden="true" onDragStart={e => {e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(item.id)); const card = e.currentTarget.closest('.slide-card'); if (card) e.dataTransfer.setDragImage(card, 20, 20); setDragId(item.id);}} onDragEnd={() => {setDragId(null); setDropId(null);}}><Icon name="grip" size={20}/></span><button type="button" className="slide-toggle" aria-expanded={expanded === item.id} onClick={() => setExpanded(expanded === item.id ? null : item.id)}><span className="slide-number">{index + (includeCover ? 2 : 1)}</span><span><strong>{item.title.trim() || (item.indicator ? `${item.indicator}: ${item.period}` : `Диаграмма ${index + 1}`)}</strong><small>{item.report_type === 'plan_fact' ? 'План-факт' : item.report_type === 'dynamics' ? 'Динамика' : 'Структура расходов'} · {item.period}{(item.report_type === 'dynamics' || item.period.length === 10) && item.period !== item.period_end ? ` – ${item.period_end}` : ''}</small></span><span className="muted">{expanded === item.id ? 'Свернуть' : 'Настроить'} <Icon name="chevron" size={16}/></span></button>
          <div className="slide-actions"><button type="button" title="Вверх" aria-label="Переместить выше" disabled={index === 0} onClick={() => moveSlide(index, -1)}><Icon name="up" size={18}/></button><button type="button" title="Вниз" aria-label="Переместить ниже" disabled={index === slideSpecs.length - 1} onClick={() => moveSlide(index, 1)}><Icon name="down" size={18}/></button><button type="button" title="Дублировать" aria-label="Дублировать слайд" disabled={slideSpecs.length >= 30} onClick={() => { duplicateSlide(item.id); setExpanded(null); }}><Icon name="copy" size={18}/></button><button type="button" title="Удалить" aria-label="Удалить слайд" onClick={() => setSlideSpecs(items => items.filter(x => x.id !== item.id))}><Icon name="trash" size={18}/></button></div></div>
          <div className="slide-fields" hidden={expanded !== item.id}>
            <label>Заголовок слайда<input value={item.title} onChange={e => updateSlide(item.id, 'title', e.target.value)} placeholder="Автоматический заголовок" /></label>
            <label>Тип анализа<select value={item.report_type} onChange={e => updateSlide(item.id, 'report_type', e.target.value)}><option value="plan_fact">План-факт</option><option value="dynamics">Динамика</option><option value="expenses">Структура расходов</option></select></label>
            <div>Отчетный период
              <PeriodPicker value={item.period} end={item.report_type === 'dynamics' || item.period.length === 10 ? item.period_end : item.period}
                onChange={(period, period_end) => setSlideSpecs(items => items.map(s => s.id === item.id ? {...s, period, period_end} : s))} />
            </div>
            {periodError(item, preview?.periods) && <p role="alert" className="error">{periodError(item, preview?.periods)}</p>}
            <label>{item.report_type === 'expenses' ? 'Статья расходов (необязательно)' : item.report_type === 'dynamics' ? 'Показатель' : 'Показатель (необязательно)'}{indicatorControl(item)}</label>
            {item.report_type === 'plan_fact' && <label>Тип диаграммы<select value={item.chart_type} onChange={e => updateSlide(item.id, 'chart_type', e.target.value)}><option value="column">Вертикальные столбцы</option><option value="bar">Горизонтальные полосы</option><option value="line">Линейный график</option></select></label>}
            {item.report_type !== 'plan_fact' && <p className="hint">{item.report_type === 'dynamics' ? 'Для динамики используется линейный график.' : 'Для структуры расходов используется круговая диаграмма. Требуется kind=expense.'}</p>}
          </div>
        </div>)}
        <button type="button" className="add-slide" onClick={() => { addSlide(); setExpanded(Math.max(0, ...slideSpecs.map(item => item.id)) + 1); }} disabled={slideSpecs.length >= 30}><Icon name="plus" size={18}/> Добавить слайд</button>
      </div>
      </section>
      <section className="template-panel"><h2><span className="feature-icon"><Icon name="template"/></span> Сохранение шаблона</h2><p className="hint">Сохраните текущие настройки для повторного использования.</p><label>Название шаблона<input maxLength={120} value={templateName} onChange={e=>setTemplateName(e.target.value)} placeholder="Например, ежемесячный отчет"/></label><div className="template-controls"><button className="template-save" type="button" disabled={templateBusy || busy || previewBusy || !templateName.trim() || !title.trim() || !slideSpecs.length} onClick={()=>saveTemplate(false)}>{loadedTemplate===null?'Сохранить шаблон':'Сохранить новый'}</button>{loadedTemplate!==null && <button type="button" disabled={templateBusy || busy || previewBusy || !templateName.trim() || !title.trim() || !slideSpecs.length} onClick={()=>saveTemplate(true)}>Обновить загруженный</button>}<button type="button" disabled={templateBusy || busy || previewBusy || !title.trim() || !slideSpecs.length} onClick={saveConfig}><Icon name="download" size={18}/> Экспорт JSON</button></div>{configMessage && <p role="status">{configMessage}</p>}</section><div className="final-actions">
      <button className="primary" disabled={busy || previewBusy || slideSpecs.length === 0} type="submit">{busy ? <span className="spinner" aria-hidden="true"/> : <Icon name="download" size={19}/>}{busy ? 'Формирование...' : 'Сформировать и скачать PPTX'}</button></div>
      {configMessage && <p role="status" className="status">{configMessage}</p>}
      {message && <p role="status" className="status">{message}</p>}
    </form></div>}{page === 'help' && <div className="page-enter"><header><h1>Инструкция</h1><p>Подготовка данных и формирование презентации.</p></header><section><h2><span className="feature-icon"><Icon name="database"/></span> Исходные данные</h2><p>Поддерживаются CSV, XLSX (первый лист) и SQL-файлы до 100 МБ. Для подключения SQL используется база, настроенная на сервере.</p><p>Обязательные поля: period (ГГГГ-ММ), category, plan, fact. Для анализа расходов укажите kind=expense. Денежные значения должны быть в рублях.</p></section><section id="help"><h2><span className="feature-icon"><Icon name="help"/></span> Как пользоваться</h2><p>Выберите источник и проверьте данные. Настройте оформление, добавьте аналитические слайды и скачайте PPTX. Настройки можно сохранить в пользовательском шаблоне или экспортировать в JSON. Ранее скачанный JSON можно импортировать в конструктор.</p><p>Программа выполняет заданные расчеты, но не заменяет финансовый анализ специалиста.</p></section>{canBuild && <button type="button" className="hero-button" onClick={() => navigate('builder')}>Перейти в конструктор <Icon name="arrow"/></button>}</div>}</div></main></div>;
}

type Role = 'admin' | 'analyst' | 'manager';
type Account = {id: number; login: string; role: Role};
const roleLabels: Record<Role, string> = {admin: 'Администратор', analyst: 'Аналитик', manager: 'Руководитель'};

function UsersPage({actor}: {actor: Account}) {
  const [users, setUsers] = useState<Account[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  const [drafts, setDrafts] = useState<Record<number, Role>>({});
  const [notice, setNotice] = useState('');
  async function refresh() {
    setBusy(true); setError(''); setNotice('');
    try {
      const r = await fetch('/api/users');
      if (!r.ok) throw new Error('Не удалось получить список пользователей');
      setUsers(await r.json()); setDrafts({});
    } catch(e) {setError(e instanceof Error ? e.message : 'Ошибка запроса');}
    finally {setBusy(false);}
  }
  useEffect(() => {void refresh();}, []);
  async function changeRole(id: number, role: Role) {
    setBusy(true); setError(''); setNotice('');
    try {
      const r = await fetch(`/api/users/${id}/role`, {method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify({role})});
      const data = await r.json();
      if (!r.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Не удалось изменить роль');
      setUsers(old => old.map(u => u.id === id ? data : u));
      setDrafts(old => ({...old, [id]: data.role}));
      setNotice('Роль успешно сохранена');
    } catch(e) {setError(e instanceof Error ? e.message : 'Ошибка запроса');}
    finally {setBusy(false);}
  }
  return <div className="page-enter"><header><h1>Пользователи</h1><p>Управление ролями и правами доступа.</p></header><section className="users-panel"><div className="users-heading"><h2>Учетные записи</h2><button className="users-refresh" type="button" disabled={busy} onClick={() => void refresh()}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5M5 9a8 8 0 0 1 13-3l2 3M4 15l2 3a8 8 0 0 0 13-3"/></svg>Обновить список</button></div>{error && <p role="alert" className="status">{error}</p>}{notice && <p role="status" className="users-notice">{notice}</p>}<div className="users-table-wrap"><table className="users-table"><thead><tr><th>Логин</th><th>Роль</th><th>Действие</th></tr></thead><tbody>{users.map(u => <tr key={u.id}><td><strong>{u.login}</strong>{u.id === actor.id && <span className="users-self">Вы</span>}</td><td><select aria-label={`Роль пользователя ${u.login}`} value={drafts[u.id] ?? u.role} disabled={busy || u.id === actor.id} onChange={e => setDrafts(old => ({...old, [u.id]: e.target.value as Role}))}>{(Object.keys(roleLabels) as Role[]).map(role => <option key={role} value={role}>{roleLabels[role]}</option>)}</select></td><td><button className="users-save" type="button" disabled={busy || u.id === actor.id || (drafts[u.id] ?? u.role) === u.role} onClick={() => void changeRole(u.id, drafts[u.id] ?? u.role)}>Сохранить</button></td></tr>)}</tbody></table></div></section></div>;
}

function AuthGate() {
  const params = new URLSearchParams(window.location.hash.slice(1));
  const [token] = useState(params.get('token') || '');
  const [mode, setMode] = useState(params.get('action') === 'verify' ? 'verify' : params.get('action') === 'reset' ? 'reset' : 'login');
  const [user, setUser] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);
  const [login, setLogin] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    fetch('/api/auth/me').then(async r => {if (r.ok) setUser(await r.json());}).catch(() => setError('Сервер недоступен')).finally(() => setLoading(false));
  }, []);
  function switchMode(next: string) {setMode(next);setError('');setNotice('');setPassword('');setConfirm('');}
  async function submit(e: React.FormEvent) {
    e.preventDefault();setError('');setNotice('');
    if (['register','reset'].includes(mode) && password !== confirm) {setError('Пароли не совпадают');return;}
    setBusy(true);
    try {
      const endpoint = mode === 'forgot' ? 'request-link?purpose=reset' : mode === 'resend' ? 'request-link?purpose=verify' : mode === 'verify' ? 'verify-email' : mode === 'reset' ? 'reset-password' : mode;
      const r = await fetch('/api/auth/'+endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({login,email,password,token})});
      const data = await r.json();
      if (!r.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Проверьте введенные данные');
      if (mode === 'login') setUser(data);
      else if (mode === 'register') switchMode('registered');
      else if (mode === 'verify') {switchMode('verified');window.history.replaceState(null,'',window.location.pathname);}
      else {if (mode === 'reset') setUser(null);const message = mode === 'reset' ? 'Пароль изменен. Войдите снова.' : 'Если адрес подходит, письмо будет отправлено.'; switchMode('login');setNotice(message);window.history.replaceState(null,'',window.location.pathname);}
      setPassword('');setConfirm('');
    } catch(e) {setError(e instanceof Error ? e.message : 'Ошибка запроса');} finally {setBusy(false);}
  }
  async function logout() {try {const r = await fetch('/api/auth/logout',{method:'POST'});if (!r.ok) throw new Error();setUser(null);switchMode('login');} catch {window.alert('Не удалось завершить сессию');}}
  if (loading) return <div className="auth-screen">Проверка сессии...</div>;
  if (user && !['verify','reset'].includes(mode)) return <App user={user} logout={logout}/>;
  if (mode === 'registered' || mode === 'verified') return <div className="auth-screen"><div className="auth-card auth-success" role="status">
    <span className="auth-success-icon" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{mode === 'registered' ? <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></> : <><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></>}</svg></span>
    <h1>{mode === 'registered' ? 'Подтвердите электронную почту' : 'Почта подтверждена'}</h1>
    {mode === 'registered' ? <><p>Мы отправили письмо со ссылкой для подтверждения регистрации на адрес <strong>{email.trim()}</strong>.</p><p>Перейдите по ссылке в письме, чтобы активировать учетную запись. Если письмо не пришло, проверьте папку «Спам».</p></> : <p>Учетная запись успешно активирована. Теперь вы можете войти в систему.</p>}
    <button className="auth-submit" type="button" onClick={()=>switchMode('login')}>Перейти ко входу</button>
    {mode === 'registered' && <button className="auth-switch" type="button" onClick={()=>switchMode('resend')}>Отправить письмо повторно</button>}
  </div></div>;
  const titles: Record<string,string> = {login:'Вход в систему',register:'Регистрация',forgot:'Восстановление пароля',resend:'Подтверждение почты',verify:'Подтвердите почту',reset:'Новый пароль'};
  return <div className="auth-screen"><form className="auth-card" onSubmit={submit}>
    <span className="brand-mark" aria-hidden="true"><i/><i/><i/></span><h1>{titles[mode]}</h1><p>Конструктор презентаций</p>
    {['login','register'].includes(mode) && <label>{mode === 'login' ? 'Логин или email' : 'Логин'}<input autoComplete="username" value={login} onChange={e=>setLogin(e.target.value)} minLength={3} maxLength={mode === 'login' ? 254 : 64} required/></label>}
    {['register','forgot','resend'].includes(mode) && <label>Электронная почта<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} maxLength={254} required/></label>}
    {['login','register','reset'].includes(mode) && <label>Пароль<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={e=>setPassword(e.target.value)} minLength={mode === 'login' ? 1 : 8} maxLength={128} required/></label>}
    {['register','reset'].includes(mode) && <label>Подтвердите пароль<input type="password" autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} required/></label>}
    {error && <p role="alert" className="auth-error">{error}</p>}{notice && <p role="status" className="auth-notice">{notice}</p>}
    <button className="auth-submit" disabled={busy} type="submit">{busy ? 'Подождите...' : mode === 'login' ? 'Войти' : mode === 'register' ? 'Зарегистрироваться' : mode === 'verify' ? 'Подтвердить' : mode === 'reset' ? 'Сохранить пароль' : 'Отправить письмо'}</button>
    <button className="auth-switch" type="button" disabled={busy} onClick={()=>switchMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Нет аккаунта? Зарегистрироваться' : 'Вернуться ко входу'}</button>
    {mode === 'login' && <><button className="auth-switch" type="button" disabled={busy} onClick={()=>switchMode('forgot')}>Забыли пароль?</button><button className="auth-switch" type="button" disabled={busy} onClick={()=>switchMode('resend')}>Повторить письмо подтверждения</button></>}
  </form></div>;
}

createRoot(document.getElementById('root')!).render(<React.StrictMode><AuthGate /></React.StrictMode>);

type HistoryItem = {id:number; title:string; author:string; user_id:number; slides:number; published:boolean; created_at:string};
function PresentationsPage({actor}: {actor: Account}) {
  const [items,setItems] = useState<HistoryItem[]>([]);
  const [busy,setBusy] = useState(true);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const canManage = actor.role !== 'manager';
  async function request(path='', method='GET', body?:unknown) {
    const r=await fetch('/api/presentations'+path,{method,headers:{'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
    if(!r.ok){const e=await r.json().catch(()=>({}));throw new Error(typeof e.detail==='string'?e.detail:'Не удалось выполнить действие');}
    return r;
  }
  useEffect(()=>{let active=true; request().then(r=>r.json()).then(data=>{if(active)setItems(data);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setBusy(false);});return()=>{active=false;};},[]);
  async function action(item:HistoryItem, kind:'download'|'publish'|'delete') {
    if(kind==='delete' && !window.confirm(`Удалить презентацию «${item.title}»?`))return;
    setBusy(true);setError('');setNotice('');
    try {
      if(kind==='download'){
        const r=await request(`/${item.id}/download`);const url=URL.createObjectURL(await r.blob());const a=document.createElement('a');a.href=url;a.download='report.pptx';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
      } else if(kind==='publish'){
        const r=await request(`/${item.id}`,'PATCH',{published:!item.published});const updated=await r.json();setItems(old=>old.map(x=>x.id===item.id?{...x,published:updated.published}:x));setNotice(updated.published?'Презентация опубликована':'Публикация отменена');
      } else {await request(`/${item.id}`,'DELETE');setItems(old=>old.filter(x=>x.id!==item.id));setNotice('Презентация удалена');}
    }catch(e){setError(e instanceof Error?e.message:'Не удалось выполнить действие');}finally{setBusy(false);}
  }
  return <div className="page-enter"><header><h1>Презентации</h1><p>{canManage?'История сформированных презентаций и управление публикацией.':'Опубликованные управленческие презентации.'}</p></header><section className="history-panel"><h2><span className="feature-icon"><Icon name="folder"/></span> {canManage?'История презентаций':'Доступные презентации'}</h2>{error&&<p role="alert" className="status">{error}</p>}{notice&&<p role="status" className="users-notice">{notice}</p>}{!items.length?<div className="template-empty">{busy?'Загрузка...':error?'Не удалось загрузить список.': 'Нет доступных презентаций'}</div>:<div className="history-list">{items.map(item=><article className="history-item" key={item.id}><div className="history-info"><strong>{item.title}</strong><span>{item.author} · {new Date(item.created_at).toLocaleString('ru-RU')} · Слайдов: {item.slides}</span><span className={'history-status '+(item.published?'history-published':'')}>{item.published?'Опубликована':'Черновик'}</span></div><div className="history-actions"><button className="history-download" type="button" disabled={busy} onClick={()=>void action(item,'download')}><Icon name="download" size={18}/> Скачать PPTX</button>{canManage&&<><button className="history-publish" type="button" disabled={busy} onClick={()=>void action(item,'publish')}>{item.published?'Отменить публикацию':'Опубликовать'}</button><button className="history-delete" type="button" disabled={busy} onClick={()=>void action(item,'delete')}>Удалить</button></>}</div></article>)}</div>}</section></div>;
}

// Regras do planejador, sem DOM. O plano é um objeto simples, que vai inteiro para o localStorage.
export const KEY = 'gabarita:plano';
export const MAX_STEPS = 8;
export const MAX_SUBJECTS = 60;
export const LIMITS = { exam: 60, role: 60, subject: 50, step: 18 };
export const DEFAULT_STEPS = [
  { id: 'videoaula', name: 'Videoaula' },
  { id: 'pdf', name: 'PDF' },
  { id: 'resumo', name: 'Resumo' },
  { id: 'questoes', name: 'Questões' },
  { id: 'revisao', name: 'Revisão' },
];

export const newPlan = () => ({ exam: '', role: '', date: '', ready: false, subjects: [], steps: DEFAULT_STEPS.map((s) => ({ ...s })), done: [] });

export const clean = (text, max) => [...String(text ?? '').replace(/\s+/g, ' ').trim()].slice(0, max).join('').trim();

export const slug = (text) => String(text).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');

const key = (subjectId, stepId) => `${subjectId}/${stepId}`;
const sameName = (list, name, exceptId) => list.some((item) => item.id !== exceptId && slug(item.name) === slug(name));

// As marcações ficam guardadas mesmo se o item sair da lista: colocar de volta com o mesmo nome recupera tudo.
function add(list, text, max, limit) {
  const name = clean(text, max);
  const base = slug(name);
  if (!base) return { error: 'empty' };
  if (sameName(list, name)) return { error: 'repeated' };
  if (list.length >= limit) return { error: 'full' };
  let id = base;
  for (let n = 2; list.some((item) => item.id === id); n++) id = `${base}-${n}`;
  const item = { id, name };
  list.push(item);
  return { item };
}

export const addSubject = (plan, name) => add(plan.subjects, name, LIMITS.subject, MAX_SUBJECTS);
export const addStep = (plan, name) => add(plan.steps, name, LIMITS.step, MAX_STEPS);
export const removeSubject = (plan, id) => { plan.subjects = plan.subjects.filter((s) => s.id !== id); };
export const removeStep = (plan, id) => { plan.steps = plan.steps.filter((s) => s.id !== id); };

export function renameStep(plan, id, text) {
  const step = plan.steps.find((s) => s.id === id);
  const name = clean(text, LIMITS.step);
  if (!step || !slug(name) || sameName(plan.steps, name, id)) return false;
  step.name = name;
  return true;
}

export const isDone = (plan, subjectId, stepId) => plan.done.includes(key(subjectId, stepId));

export function toggle(plan, subjectId, stepId) {
  const mark = key(subjectId, stepId);
  const on = !plan.done.includes(mark);
  plan.done = on ? [...plan.done, mark] : plan.done.filter((m) => m !== mark);
  return on;
}

// Só conta o que está no cartão agora. A porcentagem arredonda para baixo: 100% é só com tudo marcado.
export function progress(plan) {
  const marks = new Set(plan.done);
  const bySubject = new Map(plan.subjects.map((s) => [s.id, plan.steps.filter((t) => marks.has(key(s.id, t.id))).length]));
  const byStep = new Map(plan.steps.map((t) => [t.id, plan.subjects.filter((s) => marks.has(key(s.id, t.id))).length]));
  const total = plan.subjects.length * plan.steps.length;
  const done = [...bySubject.values()].reduce((a, b) => a + b, 0);
  return { bySubject, byStep, total, done, ratio: total ? done / total : 0, percent: total ? Math.floor((done / total) * 100) : 0 };
}

// O que falta para montar o cartão, na ordem da página.
export function missing(plan) {
  if (!clean(plan.exam, LIMITS.exam)) return 'exam';
  if (!plan.subjects.length) return 'subjects';
  if (!plan.steps.length) return 'steps';
  return null;
}

function parseDay(text) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text ?? '');
  if (!m) return null;
  const [y, mo, d] = m.slice(1).map(Number);
  const day = new Date(Date.UTC(y, mo - 1, d));
  return day.getUTCMonth() === mo - 1 && day.getUTCDate() === d ? day.getTime() : null;
}

export function daysUntil(date, now = new Date()) {
  const day = parseDay(date);
  return day === null ? null : Math.round((day - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
}

export function countdown(date, now) {
  const days = daysUntil(date, now);
  if (days === null) return '';
  if (days < 0) return 'A data da prova já passou';
  if (days === 0) return 'A prova é hoje. Boa prova!';
  return days === 1 ? 'Falta 1 dia para a prova' : `Faltam ${days.toLocaleString('pt-BR')} dias para a prova`;
}

// Lê o que estava salvo sem confiar no formato. Dado estragado vira um plano novo ou perde só a parte ruim.
export function load(json) {
  const plan = newPlan();
  let raw;
  try { raw = JSON.parse(json); } catch { return plan; }
  if (!raw || typeof raw !== 'object') return plan;
  const items = (list, max, limit) => {
    const seen = new Set();
    return list.filter((i) => i && typeof i.id === 'string' && i.id && !i.id.includes('/') && clean(i.name, max) && !seen.has(i.id) && seen.add(i.id))
      .slice(0, limit).map((i) => ({ id: i.id, name: clean(i.name, max) }));
  };
  plan.exam = clean(raw.exam, LIMITS.exam);
  plan.role = clean(raw.role, LIMITS.role);
  plan.date = parseDay(raw.date) === null ? '' : raw.date;
  if (Array.isArray(raw.subjects)) plan.subjects = items(raw.subjects, LIMITS.subject, MAX_SUBJECTS);
  if (Array.isArray(raw.steps)) plan.steps = items(raw.steps, LIMITS.step, MAX_STEPS);
  if (Array.isArray(raw.done)) plan.done = [...new Set(raw.done.filter((m) => typeof m === 'string'))];
  plan.ready = raw.ready === true && missing(plan) === null;
  return plan;
}

import { GROUPS } from './materias.js';
import * as p from './plano.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};
const toast = new bootstrap.Toast($('toast'), { delay: 3200 });
const say = (text) => { $('toast').firstElementChild.textContent = text; toast.show(); };

const read = () => { try { return localStorage.getItem(p.KEY); } catch { return null; } };
let plan = p.load(read());
let editing = !plan.ready;

function save() {
  try { localStorage.setItem(p.KEY, JSON.stringify(plan)); }
  catch { say('Este navegador não deixou salvar. O progresso some ao fechar a página.'); }
}

/* Bolinha: letra impressa e o rabisco de caneta por cima. */
const SCRIBBLE = 'M6 22 18 5 9 29 27 6 12 34 33 10 19 36 35 17 27 34';
function bubble(letter) {
  const span = el('span', { className: 'bubble', ariaHidden: 'true' });
  span.innerHTML = `<svg viewBox="0 0 40 40"><path d="${SCRIBBLE}" pathLength="1"/></svg>`;
  span.append(el('b', { textContent: letter }));
  return span;
}
const LETTERS = 'ABCDEFGH';

/* A palavra GABARITA é a barra de progresso: cada letra vale um oitavo. */
$('word').append(...[...'GABARITA'].map(bubble));
function paintWord(ratio) {
  [...$('word').children].forEach((b, i) => {
    const part = Math.min(1, Math.max(0, ratio * 8 - i));
    b.style.setProperty('--ink', part);
    b.classList.toggle('some', part > 0);
    b.classList.toggle('full', part > .85);
  });
}

/* Montagem */
const catalog = new Set(GROUPS.flatMap((g) => g.subjects).map(p.slug));

function showError(field, text) {
  const box = $(`${field}Error`);
  if (text) box.textContent = text;
  box.hidden = false;
}
const clearError = (field) => { $(`${field}Error`).hidden = true; };

function drawSubjects() {
  const chosen = new Set(plan.subjects.map((s) => s.id));
  $('groups').replaceChildren(...GROUPS.map((group) => el('fieldset', {}, el('legend', { textContent: group.name }),
    el('div', { className: 'options' }, ...group.subjects.map((name) => {
      const id = p.slug(name);
      const box = el('input', { type: 'checkbox', className: 'visually-hidden', checked: chosen.has(id) });
      box.addEventListener('change', () => {
        if (!box.checked) p.removeSubject(plan, id);
        else if (p.addSubject(plan, name).error) { box.checked = false; showError('subjects', `Cabem até ${p.MAX_SUBJECTS} matérias.`); return; }
        clearError('subjects');
        save();
        drawCount();
      });
      return el('label', { className: 'option' }, box, bubble(''), el('span', { textContent: name }));
    })))));
  drawOwn();
}

function drawOwn() {
  $('own').replaceChildren(...plan.subjects.filter((s) => !catalog.has(s.id)).map((s) => {
    const off = el('button', { type: 'button', className: 'btn icon', ariaLabel: `Tirar ${s.name}`, innerHTML: '<i class="bi bi-x-lg" aria-hidden="true"></i>' });
    off.addEventListener('click', () => { p.removeSubject(plan, s.id); save(); drawOwn(); $('newSubject').focus(); });
    return el('li', {}, el('span', { textContent: s.name }), off);
  }));
  drawCount();
}

function drawCount() {
  const n = plan.subjects.length;
  $('count').textContent = n ? (n === 1 ? '1 escolhida.' : `${n} escolhidas.`) : '';
}

function drawSteps() {
  $('steps').replaceChildren(...plan.steps.map((step, i) => {
    const input = el('input', { className: 'form-control pen', value: step.name, maxLength: p.LIMITS.step, ariaLabel: `Nome da etapa ${LETTERS[i]}` });
    input.addEventListener('change', () => {
      if (p.renameStep(plan, step.id, input.value)) save();
      else say('Esse nome está vazio ou já existe.');
      drawSteps();
    });
    const off = el('button', { type: 'button', className: 'btn icon', ariaLabel: `Tirar ${step.name}`, innerHTML: '<i class="bi bi-x-lg" aria-hidden="true"></i>' });
    off.addEventListener('click', () => { p.removeStep(plan, step.id); save(); drawSteps(); $('newStep').focus(); });
    return el('li', {}, bubble(LETTERS[i]), input, off);
  }));
}

const REASONS = {
  subjects: { empty: 'Escreva o nome da matéria.', repeated: 'Essa matéria já está no seu cartão.', full: `Cabem até ${p.MAX_SUBJECTS} matérias.` },
  steps: { empty: 'Escreva o nome da etapa.', repeated: 'Essa etapa já está na lista.', full: `Cabem até ${p.MAX_STEPS} etapas. Tire uma para colocar outra.` },
};
function wireAdder(button, input, field, add, draw) {
  const go = () => {
    const { error } = add(plan, $(input).value);
    if (error) showError(field, REASONS[field][error]);
    else { clearError(field); $(input).value = ''; save(); draw(); }
    $(input).focus();
  };
  $(button).addEventListener('click', go);
  $(input).addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
}
wireAdder('addSubject', 'newSubject', 'subjects', p.addSubject, drawSubjects);
wireAdder('addStep', 'newStep', 'steps', p.addStep, drawSteps);

for (const field of ['exam', 'role', 'date']) {
  $(field).addEventListener('input', () => {
    plan[field] = $(field).value;
    if (field === 'exam') clearError('exam');
    save();
  });
}

$('setup').addEventListener('submit', (e) => {
  e.preventDefault();
  // Texto digitado e não adicionado também conta.
  if ($('newSubject').value.trim()) $('addSubject').click();
  if ($('newStep').value.trim()) $('addStep').click();
  const gap = p.missing(plan);
  if (gap) {
    showError(gap, { subjects: 'Escolha pelo menos uma matéria.', steps: 'Deixe pelo menos uma etapa.' }[gap]);
    $(gap === 'exam' ? 'exam' : `${gap}Title`).focus();
    return;
  }
  const pending = ['newSubject', 'newStep'].find((id) => $(id).value.trim());
  if (pending) return $(pending).focus();
  plan.ready = true;
  plan = p.load(JSON.stringify(plan));
  save();
  editing = false;
  render();
  scrollTo(0, 0);
  $('examName').focus({ preventScroll: true });
});

$('btnWipe').addEventListener('click', () => {
  bootstrap.Modal.getInstance($('resetModal')).hide();
  plan = p.newPlan();
  editing = true;
  save();
  render();
  scrollTo(0, 0);
});

/* Cartão */
function comb(text) {
  return text.split(' ').map((word) => el('span', { className: 'comb' }, ...[...word].map((c) => el('span', { textContent: c }))));
}

function drawCard() {
  $('examName').replaceChildren(el('span', { className: 'visually-hidden', textContent: plan.exam }), el('span', { className: 'combs', ariaHidden: 'true' }, ...comb(plan.exam)));
  $('meta').textContent = [plan.role, p.countdown(plan.date)].filter(Boolean).join(' · ');
  const n = plan.steps.length;
  $('grid').style.setProperty('--cols', n);
  $('grid').style.setProperty('--cols-small', n < 6 ? n : n === 6 ? 3 : 4);
  const head = el('div', { className: 'row-line head' }, el('span'), el('div', { className: 'marks' }, ...plan.steps.map((s) => {
    const node = el('span', { className: 'step-head' }, el('span', { textContent: s.name }), el('small'));
    node.dataset.step = s.id;
    return node;
  })), el('span'));
  $('grid').replaceChildren(head, ...plan.subjects.map((s, i) => {
    const marks = plan.steps.map((step, j) => {
      const b = el('button', { type: 'button', className: 'mark', ariaLabel: `${step.name}, ${s.name}` }, bubble(LETTERS[j]), el('span', { className: 'mark-name', textContent: step.name }));
      const set = (on) => b.setAttribute('aria-pressed', on);
      set(p.isDone(plan, s.id, step.id));
      b.addEventListener('click', () => {
        const before = p.progress(plan);
        set(p.toggle(plan, s.id, step.id));
        save();
        drawProgress();
        const now = p.progress(plan);
        if (now.done < before.done) return;
        if (now.done === now.total) say('Cartão completo! Você gabaritou tudo.');
        else if (now.bySubject.get(s.id) === plan.steps.length) say(`Gabaritou ${s.name}!`);
      });
      return b;
    });
    const number = el('span', { className: 'number', textContent: String(i + 1).padStart(2, '0') });
    number.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 60 44" aria-hidden="true"><path pathLength="1" d="M41 6C24 0 5 8 4 23c-1 14 18 19 33 16 15-3 22-15 17-25C49 5 32 2 18 8"/></svg>');
    const row = el('div', { className: 'row-line', role: 'group', ariaLabel: s.name },
      el('div', { className: 'subject' }, number, el('span', { className: 'name', textContent: s.name })),
      el('div', { className: 'marks' }, ...marks), el('span', { className: 'part' }));
    row.dataset.subject = s.id;
    return row;
  }));
  drawProgress();
}

function drawProgress() {
  const now = p.progress(plan);
  const steps = plan.steps.length;
  paintWord(now.ratio);
  $('percent').textContent = `${now.percent}%`;
  $('tally').textContent = `${now.done} de ${now.total} bolinhas`;
  for (const node of $('grid').querySelectorAll('[data-step]')) node.lastChild.textContent = `${now.byStep.get(node.dataset.step)} de ${plan.subjects.length}`;
  for (const row of $('grid').querySelectorAll('[data-subject]')) {
    const n = now.bySubject.get(row.dataset.subject);
    row.classList.toggle('complete', n === steps);
    row.lastChild.textContent = n === steps ? 'gabaritou!' : `${n} de ${steps}`;
  }
}

$('btnEdit').addEventListener('click', () => {
  editing = true;
  render();
  scrollTo(0, 0);
  $('setupTitle').focus({ preventScroll: true });
});

function render() {
  $('setup').hidden = !editing;
  $('card').hidden = editing;
  $('lead').hidden = !editing || plan.ready;
  document.title = editing ? 'Gabarita: planejador de estudos para concursos' : `${plan.exam} no Gabarita`;
  if (!editing) return drawCard();
  for (const field of ['exam', 'role', 'date']) $(field).value = plan[field];
  for (const field of ['exam', 'subjects', 'steps']) clearError(field);
  $('btnDone').textContent = plan.ready ? 'Voltar ao meu cartão' : 'Montar meu cartão';
  $('btnReset').parentElement.hidden = !plan.ready;
  drawSubjects();
  drawSteps();
  paintWord(plan.ready ? p.progress(plan).ratio : 0);
}

// Outra aba mudou o plano: acompanha, para uma não apagar o que a outra marcou.
addEventListener('storage', (e) => {
  if (e.key !== p.KEY && e.key !== null) return;
  plan = p.load(read());
  editing = editing || !plan.ready;
  render();
});
// Página aberta de um dia para o outro: atualiza a contagem.
addEventListener('visibilitychange', () => { if (!document.hidden && !editing) $('meta').textContent = [plan.role, p.countdown(plan.date)].filter(Boolean).join(' · '); });

render();

import test from 'node:test';
import assert from 'node:assert/strict';
import { GROUPS } from '../js/materias.js';
import * as p from '../js/plano.js';

const sample = () => {
  const plan = p.newPlan();
  plan.exam = 'Tribunal da minha cidade';
  p.addSubject(plan, 'Língua Portuguesa');
  p.addSubject(plan, 'Informática');
  return plan;
};

test('começa com as etapas pedidas e sem nada marcado', () => {
  const plan = p.newPlan();
  assert.deepEqual(plan.steps.map((s) => s.name), ['Videoaula', 'PDF', 'Resumo', 'Questões', 'Revisão']);
  assert.equal(p.progress(plan).percent, 0);
  plan.steps[0].name = 'Outra';
  assert.equal(p.newPlan().steps[0].name, 'Videoaula');
});

test('a lista de matérias não tem repetidas e cabe nos limites', () => {
  const names = GROUPS.flatMap((g) => g.subjects);
  assert.equal(new Set(names.map(p.slug)).size, names.length);
  assert.ok(names.length <= p.MAX_SUBJECTS);
  assert.ok(names.every((n) => p.clean(n, p.LIMITS.subject) === n));
});

test('não aceita matéria vazia nem repetida, mesmo sem acento', () => {
  const plan = sample();
  assert.equal(p.addSubject(plan, '   ').error, 'empty');
  assert.equal(p.addSubject(plan, ' informatica ').error, 'repeated');
  assert.equal(p.addSubject(plan, 'Libras').item.id, 'libras');
});

test('marca, desmarca e soma o progresso', () => {
  const plan = sample();
  assert.equal(p.toggle(plan, 'informatica', 'pdf'), true);
  p.toggle(plan, 'informatica', 'resumo');
  p.toggle(plan, 'lingua-portuguesa', 'pdf');
  let now = p.progress(plan);
  assert.deepEqual([now.done, now.total, now.percent], [3, 10, 30]);
  assert.equal(now.bySubject.get('informatica'), 2);
  assert.equal(now.byStep.get('pdf'), 2);
  assert.equal(p.toggle(plan, 'informatica', 'pdf'), false);
  assert.equal(p.progress(plan).done, 2);
});

test('só chega a 100% com tudo marcado', () => {
  const plan = p.newPlan();
  for (let i = 0; i < 41; i++) p.addSubject(plan, `Matéria ${i}`);
  for (const s of plan.subjects) for (const t of plan.steps) p.toggle(plan, s.id, t.id);
  assert.equal(p.progress(plan).percent, 100);
  p.toggle(plan, plan.subjects[0].id, 'pdf');
  assert.equal(p.progress(plan).percent, 99);
});

test('tirar e devolver uma matéria recupera as marcações', () => {
  const plan = sample();
  p.toggle(plan, 'informatica', 'pdf');
  p.removeSubject(plan, 'informatica');
  assert.equal(p.progress(plan).done, 0);
  p.addSubject(plan, 'Informática');
  assert.equal(p.isDone(plan, 'informatica', 'pdf'), true);
});

test('renomear etapa mantém as marcações e recusa nome ruim', () => {
  const plan = sample();
  p.toggle(plan, 'informatica', 'pdf');
  assert.equal(p.renameStep(plan, 'pdf', 'Ler apostila'), true);
  assert.equal(p.isDone(plan, 'informatica', 'pdf'), true);
  assert.equal(p.renameStep(plan, 'pdf', ''), false);
  assert.equal(p.renameStep(plan, 'pdf', 'revisao'), false);
  assert.equal(p.addStep(plan, 'PDF').item.id, 'pdf-2');
});

test('limita a quantidade de etapas', () => {
  const plan = p.newPlan();
  for (let i = 0; i < 3; i++) assert.ok(p.addStep(plan, `Etapa ${i}`).item);
  assert.equal(p.addStep(plan, 'Mais uma').error, 'full');
});

test('diz o que falta para montar o cartão', () => {
  const plan = p.newPlan();
  assert.equal(p.missing(plan), 'exam');
  plan.exam = 'Prefeitura';
  assert.equal(p.missing(plan), 'subjects');
  p.addSubject(plan, 'Redação');
  assert.equal(p.missing(plan), null);
  plan.steps = [];
  assert.equal(p.missing(plan), 'steps');
});

test('conta os dias até a prova pelo calendário local', () => {
  const night = new Date(2026, 11, 30, 23, 59);
  assert.equal(p.countdown('2026-12-31', night), 'Falta 1 dia para a prova');
  assert.equal(p.countdown('2026-12-30', night), 'A prova é hoje. Boa prova!');
  assert.equal(p.countdown('2027-01-30', night), 'Faltam 31 dias para a prova');
  assert.equal(p.countdown('2026-12-29', night), 'A data da prova já passou');
  assert.equal(p.countdown('2027-02-31', night), '');
  assert.equal(p.countdown('', night), '');
});

test('salvar e abrir de novo devolve o mesmo plano', () => {
  const plan = sample();
  plan.ready = true;
  plan.date = '2027-05-02';
  p.addStep(plan, 'Flashcards');
  p.toggle(plan, 'informatica', 'flashcards');
  assert.deepEqual(p.load(JSON.stringify(plan)), plan);
});

test('dados estragados não quebram a página', () => {
  for (const bad of [null, '', '{', 'null', '7', '[]', '{"subjects":3,"steps":{}}']) assert.deepEqual(p.load(bad), p.newPlan());
  const plan = p.load(JSON.stringify({ exam: 'X', ready: true, subjects: [null, { id: 'a', name: 'A' }, { id: 'a', name: 'B' }], done: ['a/pdf', 'a/pdf', 4] }));
  assert.deepEqual(plan.subjects, [{ id: 'a', name: 'A' }]);
  assert.deepEqual(plan.done, ['a/pdf']);
  assert.equal(p.load('{"ready":true}').ready, false);
});

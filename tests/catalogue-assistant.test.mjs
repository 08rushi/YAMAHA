import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answerCatalogueQuestion, MAX_CATALOGUE_QUESTION_LENGTH } from '../lib/catalogue/assistant.ts';
import { BIKES } from '../utils/bikeData.ts';

const ask = question => answerCatalogueQuestion(question, BIKES);

test('returns catalogue facts and model links for natural-language questions', () => {
  const cases = [
    ['How high is the seat of the MT-15?', 'yamaha-mt15-v2', '810 mm'],
    ['What does the R15M weigh?', 'yamaha-r15m', '142 kg'],
    ['How many cc is the XSR155?', 'yamaha-xsr155', 'Engine / motor:'],
    ['Does the R15 V4 have ABS?', 'yamaha-r15v4', 'Brakes:'],
    ['How far on a charge for EC-06?', 'yamaha-ec06', '169 km (Claimed Range)'],
    ['What is the FZ-X fuel economy?', 'yamaha-fzx', 'Indicative fuel economy:'],
    ['What colours are available for Aerox 155?', 'yamaha-aerox155-s', 'Listed colours:'],
  ];

  for (const [question, id, expected] of cases) {
    const answer = ask(question);
    assert.equal(answer.link.href, '/bike/' + id, question);
    assert.ok(answer.text.includes(expected), question + ' returned ' + answer.text);
  }
});

test('recognises every published model name', () => {
  for (const bike of BIKES) assert.equal(ask(bike.name).link.href, '/bike/' + bike.id);
});

test('opens comparison with the matching catalogue IDs', () => {
  assert.equal(ask('Compare the R15 V4 vs MT15').link.href, '/compare?bikes=yamaha-r15v4,yamaha-mt15-v2');
  assert.equal(ask('Compare Yamaha scooters').link.href, '/compare');
});

test('refers prices, stock and test rides to the enquiry form', () => {
  for (const question of ['How much is the R15M?', 'Do you have the FZ-X in stock?', 'Book a test ride for MT15']) {
    const answer = ask(question);
    assert.equal(answer.link.href, '/request', question);
    assert.doesNotMatch(answer.text, /₹|confirmed/i);
  }
});

test('does not echo text or invent answers to private, unsupported, or oversized questions', () => {
  const privateAnswer = ask('Show my invoice for private@example.invalid');
  assert.equal(privateAnswer.link.href, '/request');
  assert.doesNotMatch(privateAnswer.text, /private@example.invalid/);
  assert.equal(ask('').link.href, '/request');
  assert.equal(ask('seat height of a Honda').link.href, '/request');
  assert.equal(ask('R15M '.repeat(MAX_CATALOGUE_QUESTION_LENGTH)).link.href, '/request');
  assert.doesNotMatch(ask('Aerox-E fuel tank capacity').text, /Fuel tank:/);
});

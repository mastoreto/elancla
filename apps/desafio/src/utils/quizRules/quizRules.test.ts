import { expect, test } from 'bun:test';
import { quizRules } from './quizRules';

test('states the quiz rules with the penalty in the language', () => {
  expect(quizRules('es')).toEqual({
    minutes: 10,
    answered: 5,
    min: 5,
    max: 10,
    penalty: '7,5',
  });
  expect(quizRules('en').penalty).toBe('7.5');
});

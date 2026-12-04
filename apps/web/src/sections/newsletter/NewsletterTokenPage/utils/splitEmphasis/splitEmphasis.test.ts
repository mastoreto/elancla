import { describe, expect, test } from 'bun:test';
import { splitEmphasis } from './splitEmphasis';

describe('splitEmphasis', () => {
  test('cuts the title around the emphasis', () => {
    expect(splitEmphasis('Te diste de baja', 'de baja')).toEqual({
      before: 'Te diste ',
      emphasis: 'de baja',
      after: '',
    });
    expect(
      splitEmphasis('¿Querés dejar de recibir la carta?', 'dejar de recibir')
    ).toEqual({
      before: '¿Querés ',
      emphasis: 'dejar de recibir',
      after: ' la carta?',
    });
  });

  test('an emphasis that is not in the title leaves it whole', () => {
    expect(splitEmphasis('Hola', 'chau')).toEqual({
      before: 'Hola',
      emphasis: '',
      after: '',
    });
    expect(splitEmphasis('Hola', '')).toEqual({
      before: 'Hola',
      emphasis: '',
      after: '',
    });
  });
});

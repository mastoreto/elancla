import { describe, expect, test } from 'bun:test';
import { formatFileSize } from './formatFileSize';

describe('formatFileSize', () => {
  test('picks the unit that keeps the number small', () => {
    expect(formatFileSize(512, 'en-US')).toBe('512 byte');
    expect(formatFileSize(340 * 1024, 'en-US')).toBe('340 kB');
    expect(formatFileSize(1.25 * 1024 * 1024, 'en-US')).toBe('1.3 MB');
  });

  test('uses the decimal mark of the language', () => {
    expect(formatFileSize(1.5 * 1024 * 1024, 'es-UY')).toContain('1,5');
    expect(formatFileSize(1.5 * 1024 * 1024, 'en-US')).toContain('1.5');
  });

  test('treats a missing or invalid size as zero', () => {
    expect(formatFileSize(0, 'en-US')).toBe('0 byte');
    expect(formatFileSize(Number.NaN, 'en-US')).toBe('0 byte');
    expect(formatFileSize(-5, 'en-US')).toBe('0 byte');
  });
});

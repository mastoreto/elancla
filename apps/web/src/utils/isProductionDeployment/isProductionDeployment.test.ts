import { describe, expect, test } from 'bun:test';
import { isProductionDeployment } from './isProductionDeployment';

describe('isProductionDeployment', () => {
  test('only the Vercel production deployment counts', () => {
    expect(isProductionDeployment({ VERCEL_ENV: 'production' })).toBe(true);
    expect(isProductionDeployment({ VERCEL_ENV: 'preview' })).toBe(false);
    expect(isProductionDeployment({ VERCEL_ENV: 'development' })).toBe(false);
    expect(isProductionDeployment({})).toBe(false);
  });
});

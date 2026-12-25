import { describe, expect, it } from 'vitest';

import { joinPersonName } from './person-name.utils';

describe('joinPersonName', () => {
  it('concatena nombre y apellidos', () => {
    expect(joinPersonName('María', 'López Quispe')).toBe('María López Quispe');
  });
});

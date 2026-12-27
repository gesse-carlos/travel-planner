import React from 'react';
import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import FlagIcon from './FlagIcon.jsx';

it('AC-CRONO-13 AC-HOSPEDAGEM-02: exibe a bandeira belga sem depender de emojis', () => {
  const { getByRole } = render(<FlagIcon country="BE" size={17} />);
  const flag = getByRole('img', { name: 'Bandeira de Bélgica' });
  expect(flag.tagName).toBe('svg');
  expect(Array.from(flag.querySelectorAll('g rect'), rect => rect.getAttribute('fill')))
    .toEqual(['#000', '#FDDA24', '#EF3340']);
});

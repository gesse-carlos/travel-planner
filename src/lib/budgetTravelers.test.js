import { describe, expect, it } from 'vitest';
import {
  buildBudgetTravelerOptions,
  getBudgetTravelerLabel,
  getBudgetTravelerSelection,
  resolveBudgetTravelerSelection,
} from './budgetTravelers.js';

describe('AC-ORCAMENTO-07: viajantes reais e registros legados', () => {
  it('lista participantes por ID estável e mantém Compartilhado', () => {
    const options = buildBudgetTravelerOptions({
      sharedTrip: true,
      members: [
        { user_id: 'user-123456', display_name: 'Ana Costa' },
        { user_id: 'user-abcdef', display_name: 'Usuário sem nome' },
      ],
      status: 'ready',
    });

    expect(options).toEqual([
      { value: 'member:user-123456', label: 'Ana Costa' },
      { value: 'member:user-abcdef', label: 'Usuário sem nome (abcdef)' },
      { value: 'shared', label: 'Compartilhado' },
    ]);
  });

  it('preserva a identidade de um membro removido sem associá-lo a outra pessoa', () => {
    const item = { travelerId: 'removed-user', traveler: 'Ana Costa' };
    const options = buildBudgetTravelerOptions({
      sharedTrip: true,
      members: [{ user_id: 'current-user', display_name: 'Bia' }],
      status: 'ready',
      item,
    });

    expect(options[0]).toMatchObject({
      value: 'member:removed-user',
      label: 'Ana Costa (membro removido)',
      disabled: true,
    });
    expect(getBudgetTravelerLabel({ item, members: [{ user_id: 'current-user', display_name: 'Bia' }], sharedTrip: true }))
      .toBe('Ana Costa (membro removido)');
    expect(resolveBudgetTravelerSelection({
      selection: 'member:removed-user',
      item,
      sharedTrip: true,
      members: [{ user_id: 'current-user', display_name: 'Bia' }],
      status: 'ready',
    })).toEqual({ traveler: 'Ana Costa', travelerId: 'removed-user' });
  });

  it.each(['loading', 'error'])('mantém Shared e não oferece membros desatualizados durante estado %s', (status) => {
    const options = buildBudgetTravelerOptions({
      sharedTrip: true,
      members: [],
      status,
      item: { travelerId: 'old-user', traveler: 'Nome salvo' },
    });

    expect(options).toHaveLength(2);
    expect(options[0].value).toBe('member:old-user');
    expect(options[0].disabled).toBe(true);
    expect(options[1]).toEqual({ value: 'shared', label: 'Compartilhado' });
  });

  it('usa o nome atualizado do membro e preserva o texto antigo sem inferir identidade', () => {
    const member = { user_id: 'user-1', display_name: 'Nome atual' };
    expect(resolveBudgetTravelerSelection({
      selection: 'member:user-1',
      sharedTrip: true,
      members: [member],
    })).toEqual({ traveler: 'Nome atual', travelerId: 'user-1' });
    expect(getBudgetTravelerLabel({
      item: { travelerId: 'user-1', traveler: 'Nome antigo' },
      members: [member],
      sharedTrip: true,
      status: 'ready',
    })).toBe('Nome atual');

    const oldItem = { traveler: 'Bia' };
    expect(getBudgetTravelerSelection(oldItem)).toBe('legacy:Bia');
    expect(buildBudgetTravelerOptions({
      sharedTrip: false,
      localTravelers: ['Bia'],
      item: oldItem,
    })).toEqual([
      { value: 'local:Bia', label: 'Bia' },
      { value: 'legacy:Bia', label: 'Bia (registro antigo)' },
      { value: 'shared', label: 'Compartilhado' },
    ]);
    expect(resolveBudgetTravelerSelection({
      selection: 'legacy:Bia',
      item: oldItem,
      sharedTrip: false,
      localTravelers: ['Bia'],
    })).toEqual({ traveler: 'Bia', travelerId: null });
  });

  it('salva seleção local e compartilhada sem persistir o valor temporário do formulário', () => {
    expect(resolveBudgetTravelerSelection({
      selection: 'local:Ana%20Costa',
      sharedTrip: false,
      localTravelers: ['Ana Costa'],
    })).toEqual({ traveler: 'Ana Costa', travelerId: null });
    expect(resolveBudgetTravelerSelection({ selection: 'shared', sharedTrip: true }))
      .toEqual({ traveler: 'Compartilhado', travelerId: null });
    expect(() => resolveBudgetTravelerSelection({
      selection: 'member:unknown',
      sharedTrip: true,
      members: [],
      status: 'ready',
    })).toThrow(/não está mais na viagem/);
  });
});

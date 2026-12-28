import { describe, expect, it } from 'vitest';
import { moveActivity } from './itineraryActions.js';

describe('ações de atividades do roteiro', () => {
  it('reordena somente as atividades do dia visível', () => {
    const activities = [
      { id: 'a', name: 'A', date: '2027-12-01' },
      { id: 'b', name: 'B', date: '2027-12-01' },
      { id: 'other', name: 'Outro', date: '2027-12-02', order: 7 },
    ];

    expect(moveActivity(activities, 'b', -1, activities.slice(0, 2))).toEqual([
      { id: 'a', name: 'A', date: '2027-12-01', order: 1 },
      { id: 'b', name: 'B', date: '2027-12-01', order: 0 },
      { id: 'other', name: 'Outro', date: '2027-12-02', order: 7 },
    ]);
  });
});

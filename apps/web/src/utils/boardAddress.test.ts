import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { FilterCondition } from './filters';
import { boardAddressSearch, readBoardAddress } from './boardAddress';

const mine: FilterCondition = { id: 'x1', field: 'assignee', op: 'is', values: ['user-1'] };
const urgent: FilterCondition = { id: 'x2', field: 'priority', op: 'is', values: ['urgent'] };

describe('board address', () => {
  it('reads back the filters and the layout it wrote', () => {
    const search = boardAddressSearch('', { match: 'any', conditions: [mine, urgent] }, 'table');
    assert.deepEqual(
      readBoardAddress(search),
      {
        filters: {
          match: 'any',
          conditions: [
            { ...mine, id: 'c0' },
            { ...urgent, id: 'c1' },
          ],
        },
        layout: 'table',
      },
      `the query string ${search} must give back the same conditions, the match and the layout`,
    );
  });

  it('keeps the other parameters of the address', () => {
    const search = boardAddressSearch('page=2', { conditions: [mine] }, 'kanban');
    assert.equal(new URLSearchParams(search).get('page'), '2', `got ${search}`);
  });

  it('leaves the filters out of the address once they are cleared', () => {
    const search = boardAddressSearch(
      boardAddressSearch('', { conditions: [mine] }, 'kanban'),
      { conditions: [] },
      'kanban',
    );
    assert.equal(search, 'layout=kanban');
  });

  it('defers to the stored state for an address without board parameters', () => {
    assert.equal(readBoardAddress(''), null);
    assert.equal(readBoardAddress('?page=2'), null);
  });

  it('reads an address with a layout and no filters as a board without filters', () => {
    assert.deepEqual(readBoardAddress('?layout=calendar'), {
      filters: { conditions: [] },
      layout: 'calendar',
    });
  });

  it('reads filters it cannot parse as none, and an unknown layout as no layout', () => {
    assert.deepEqual(readBoardAddress('?filters=%7Bnot-json&layout=gallery'), {
      filters: { conditions: [] },
      layout: null,
    });
  });

  it('drops a condition the board cannot read and keeps the rest', () => {
    const search = new URLSearchParams({
      filters: JSON.stringify({
        conditions: [mine, { id: 'bad', field: 'nonsense', op: 'is', values: [] }],
      }),
    }).toString();
    assert.deepEqual(readBoardAddress(search)?.filters, { conditions: [mine] });
  });
});

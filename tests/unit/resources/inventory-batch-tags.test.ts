import { describe, it, expect } from 'vitest';
import { InventoryResource } from '../../../src/resources/InventoryResource.js';
import { createMockHttpClient } from '../helpers/mock-http.js';
import type { HttpClient } from '../../../src/http/HttpClient.js';

const result = {
  status: {},
  data: { succeeded: { entity: [{ uid: '2:1001' }] }, failed: { entity: [] } },
};

function setup() {
  const http = createMockHttpClient();
  http.put.mockResolvedValue(result);
  http.delete.mockResolvedValue(result);
  const { entities } = new InventoryResource(http as unknown as HttpClient);
  return { http, entities };
}

describe('inventory.entities batch tags', () => {
  it('addTags() PUTs uids and tags', async () => {
    const { http, entities } = setup();
    const response = await entities.addTags({
      uids: ['2:1001', '3:2001'],
      tags: ['Fleet', 'Patrol'],
    });
    expect(http.put).toHaveBeenCalledWith('/inventory/entities/tags/', {
      uids: ['2:1001', '3:2001'],
      tags: ['Fleet', 'Patrol'],
    });
    expect(response).toEqual(result);
  });

  it('removeTags() sends uids and tags in the DELETE body', async () => {
    const { http, entities } = setup();
    await entities.removeTags({ uids: ['2:1001'], tags: ['Fleet'] });
    expect(http.delete).toHaveBeenCalledWith('/inventory/entities/tags/', {
      data: { uids: ['2:1001'], tags: ['Fleet'] },
    });
  });

  it('removeTags() without tags leaves tags out, removing all', async () => {
    const { http, entities } = setup();
    await entities.removeTags({ uids: ['2:1001'] });
    expect(http.delete).toHaveBeenCalledWith('/inventory/entities/tags/', {
      data: { uids: ['2:1001'] },
    });
  });

  it('rejects 0 or more than 100 uids before any request', async () => {
    const { http, entities } = setup();
    const many = Array.from({ length: 101 }, (_, i) => `2:${i + 1}`);
    await expect(entities.addTags({ uids: [], tags: ['Fleet'] })).rejects.toMatchObject({
      type: 'validation',
    });
    await expect(entities.removeTags({ uids: many })).rejects.toMatchObject({ type: 'validation' });
    expect(http.put).not.toHaveBeenCalled();
    expect(http.delete).not.toHaveBeenCalled();
  });
});

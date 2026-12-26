/** @jest-environment node */
import { getConfig } from '@/lib/config';
import { searchFromApi } from '@/lib/downstream';

import { GET } from './route';

jest.mock('next/server', () => ({
  NextResponse: { json: (data: unknown) => ({ json: async () => data }) },
}));
jest.mock('@/lib/config', () => ({
  getConfig: jest.fn(),
  getCacheTime: async () => 7200,
}));
jest.mock('@/lib/downstream', () => ({ searchFromApi: jest.fn() }));

it('管理员和普通用户都能搜到内置、手动和订阅源，禁用源不参与搜索', async () => {
  (getConfig as jest.Mock).mockResolvedValue({
    SourceConfig: [
      { key: 'built-in', from: 'config' },
      { key: 'manual', from: 'custom' },
      { key: 'feed', from: 'subscription' },
      { key: 'disabled', from: 'subscription', disabled: true },
    ],
    SiteConfig: { DisableYellowFilter: false },
  });
  (searchFromApi as jest.Mock).mockImplementation(async ({ key }) => [
    { source: key, title: '同一部电影' },
  ]);
  for (const role of ['admin', 'user']) {
    const response = await GET({
      url: 'https://example.org/api/search?q=test',
      headers: {
        cookie:
          'auth=' +
          encodeURIComponent(JSON.stringify({ username: role, role })),
      },
    } as unknown as Request);
    const data = await response.json();
    expect(data.results.map((item: { source: string }) => item.source)).toEqual(
      ['built-in', 'manual', 'feed']
    );
  }
});

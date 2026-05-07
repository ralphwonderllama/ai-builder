const { Client } = require('@notionhq/client');

const notion = new Client({ auth: process.env.NOTION_TOKEN });
const DB_ID = process.env.NOTION_DATABASE_ID;

const COL_TO_STATUS = {
  'suggested':   'Suggested',
  'to-build':    'To Build',
  'in-progress': 'In Progress',
  'done':        'Done',
};

const STATUS_TO_COL = Object.fromEntries(
  Object.entries(COL_TO_STATUS).map(([k, v]) => [v, k])
);

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method === 'GET') {
    const response = await notion.databases.query({ database_id: DB_ID, page_size: 100 });
    const rows = response.results.map(page => {
      const status = page.properties.Status?.select?.name ?? 'To Build';
      const name = page.properties.Name?.title?.[0]?.plain_text ?? '';
      return {
        id: page.id,
        name,
        status,
        col: STATUS_TO_COL[status] ?? 'to-build',
      };
    });
    return res.status(200).json(rows);
  }

  if (req.method === 'PATCH') {
    const { id, col } = req.body;
    const status = COL_TO_STATUS[col];
    if (!id || !status) return res.status(400).json({ error: 'id and col required' });

    await notion.pages.update({
      page_id: id,
      properties: {
        Status: { select: { name: status } },
      },
    });
    return res.status(200).json({ ok: true, id, status });
  }

  res.status(405).json({ error: 'Method not allowed' });
};

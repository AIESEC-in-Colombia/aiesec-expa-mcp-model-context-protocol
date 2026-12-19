import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

interface DocResource {
  name: string;
  uri: string;
  filename: string;
  description: string;
}

const DOMAIN_DOCS: DocResource[] = [
  {
    name: 'expa-api-reference',
    uri: 'expa://docs/api-reference',
    filename: 'api-reference.md',
    description: 'EXPA & GIS API endpoints, staging URLs, live v3/v4 modules, filters, and office/product IDs.',
  },
  {
    name: 'expa-glossary',
    uri: 'expa://docs/glossary',
    filename: 'glossary.md',
    description: 'AIESEC terms, official EXPA statuses (People, Application, Opportunity), and MCP concepts.',
  },
  {
    name: 'expa-im-knowledge-base',
    uri: 'expa://docs/im-knowledge-base',
    filename: 'im-knowledge-base.md',
    description: 'Curated directory of AIESEC IM Hub, OAuth registration, governance, and developer guides.',
  },
  {
    name: 'expa-resource-center',
    uri: 'expa://docs/resource-center',
    filename: 'resource-center.md',
    description: 'EXPA Resource Center directory and Global Data Files monthly CSV archive (2021-2026).',
  },
];

function resolveDocsDir(): string {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(here, '../docs'),
    path.resolve(here, '../../docs'),
    path.resolve(process.cwd(), 'docs'),
  ];
  return candidates.find((dir) => fs.existsSync(dir)) ?? candidates[0]!;
}

/**
 * Registers the 4 curated EXPA domain docs as lazy-loaded MCP Resources.
 * Repo-only docs (architecture.md, translations/) are intentionally excluded to keep agent context lean.
 */
export function registerExpaResources(server: McpServer): void {
  const docsDir = resolveDocsDir();

  for (const doc of DOMAIN_DOCS) {
    server.resource(
      doc.name,
      doc.uri,
      {
        mimeType: 'text/markdown',
        description: doc.description,
      },
      async (uri) => {
        const filePath = path.join(docsDir, doc.filename);
        const text = await fs.promises.readFile(filePath, 'utf8');
        return {
          contents: [
            {
              uri: uri.href,
              mimeType: 'text/markdown',
              text,
            },
          ],
        };
      },
    );
  }
}

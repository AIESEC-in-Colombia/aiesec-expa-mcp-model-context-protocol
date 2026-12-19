import { describe, expect, it, vi } from 'vitest';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { startStdioTransport } from '../../src/transports/stdio.js';

describe('startStdioTransport', () => {
  it('connects the MCP server to StdioServerTransport and logs to stderr', async () => {
    const connect = vi.fn(async () => {});
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    await startStdioTransport({ connect } as unknown as McpServer);

    expect(connect).toHaveBeenCalledTimes(1);
    expect(errSpy).toHaveBeenCalledWith(expect.stringContaining('stdio transport'));
    errSpy.mockRestore();
  });
});

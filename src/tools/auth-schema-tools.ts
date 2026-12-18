import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { errorResult, jsonResult, type ToolContext } from './tool-helpers.js';

const CURRENT_PERSON_QUERY = `
  query CurrentPerson {
    currentPerson {
      id
      full_name
      email
      dob
      status
      home_lc {
        id
        name
      }
      home_mc {
        id
        name
      }
      current_positions {
        id
        role {
          name
        }
        office {
          id
          name
        }
      }
    }
  }
`;

const INTROSPECT_ROOT_QUERY = `
  query IntrospectRoot {
    __schema {
      queryType {
        fields {
          name
          description
        }
      }
      mutationType {
        fields {
          name
          description
        }
      }
    }
  }
`;

const INTROSPECT_TYPE_QUERY = `
  query IntrospectType($name: String!) {
    __type(name: $name) {
      name
      kind
      description
      fields {
        name
        description
        type {
          name
          kind
          ofType {
            name
            kind
          }
        }
      }
      inputFields {
        name
        description
        type {
          name
          kind
          ofType {
            name
            kind
          }
        }
      }
      enumValues {
        name
        description
      }
    }
  }
`;

export function registerAuthAndSchemaTools(server: McpServer, ctx: ToolContext): void {
  server.tool(
    'expa_get_current_person',
    'Get the currently authenticated EXPA user profile, home LC/MC, and active positions.',
    {},
    { readOnlyHint: true, openWorldHint: true },
    async () => {
      try {
        const data = await ctx.graphqlClient.execute(CURRENT_PERSON_QUERY, {}, {
          tokenOverride: ctx.getTokenOverride?.(),
        });
        return jsonResult(data);
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  server.tool(
    'expa_introspect_schema',
    'Introspect the live EXPA GIS GraphQL schema. Omit type_name to list root Query and Mutation fields, or pass type_name (e.g. "Person", "ApplicationFilter") to inspect a specific type.',
    {
      type_name: z.string().min(1).optional().describe('GraphQL type name to inspect (e.g. Person, ApplicationFilter).'),
    },
    { readOnlyHint: true, openWorldHint: true },
    async ({ type_name }) => {
      try {
        const tokenOverride = ctx.getTokenOverride?.();
        if (type_name) {
          const data = await ctx.graphqlClient.execute(
            INTROSPECT_TYPE_QUERY,
            { name: type_name },
            { tokenOverride },
          );
          return jsonResult(data);
        }
        const data = await ctx.graphqlClient.execute(INTROSPECT_ROOT_QUERY, {}, { tokenOverride });
        return jsonResult(data);
      } catch (err) {
        return errorResult(err);
      }
    },
  );
}

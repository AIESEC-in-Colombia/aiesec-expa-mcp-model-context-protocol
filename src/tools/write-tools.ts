import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { isMutationOperation } from '../clients/expa-graphql-client.js';
import { assertMutationsAllowed, errorResult, jsonResult, type ToolContext } from './tool-helpers.js';

const UPDATE_PERSON_MUTATION = `
  mutation UpdatePerson($id: ID!, $person: PersonInput!) {
    updatePerson(id: $id, person: $person) {
      id
      full_name
      email
      status
    }
  }
`;

const ADD_PERSON_NOTE_MUTATION = `
  mutation AddPersonNote($id: ID!, $note: String!) {
    createNote(person_id: $id, note: { text: $note }) {
      id
      text
      created_at
    }
  }
`;

const UPDATE_APPLICATION_STATUS_MUTATION = `
  mutation UpdateApplicationStatus($id: ID!, $status: String!) {
    updateOpportunityApplication(id: $id, opportunity_application: { status: $status }) {
      id
      status
    }
  }
`;

export function registerWriteTools(server: McpServer, ctx: ToolContext): void {
  server.tool(
    'expa_update_person',
    'Update fields on an EXPA person record. Requires EXPA_ALLOW_MUTATIONS=true.',
    {
      id: z.union([z.string(), z.number()]).describe('EXPA Person ID.'),
      person: z.record(z.string(), z.unknown()).describe('PersonInput fields to update.'),
    },
    { readOnlyHint: false, destructiveHint: true, openWorldHint: true },
    async ({ id, person }) => {
      try {
        assertMutationsAllowed(ctx.config);
        const data = await ctx.graphqlClient.execute(
          UPDATE_PERSON_MUTATION,
          { id: String(id), person },
          { tokenOverride: ctx.getTokenOverride?.() },
        );
        return jsonResult(data);
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  server.tool(
    'expa_add_person_note',
    'Add a CRM note to an EXPA person profile. Requires EXPA_ALLOW_MUTATIONS=true.',
    {
      person_id: z.union([z.string(), z.number()]).describe('EXPA Person ID.'),
      note: z.string().min(1).describe('Note text to attach.'),
    },
    { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    async ({ person_id, note }) => {
      try {
        assertMutationsAllowed(ctx.config);
        const data = await ctx.graphqlClient.execute(
          ADD_PERSON_NOTE_MUTATION,
          { id: String(person_id), note },
          { tokenOverride: ctx.getTokenOverride?.() },
        );
        return jsonResult(data);
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  server.tool(
    'expa_update_application_status',
    'Transition an EXPA opportunity application status. Requires EXPA_ALLOW_MUTATIONS=true and confirm=true.',
    {
      id: z.union([z.string(), z.number()]).describe('EXPA OpportunityApplication ID.'),
      status: z.string().min(1).describe('Target status (e.g. accepted, rejected, withdrawn).'),
      confirm: z.literal(true).describe('Explicit confirmation required to mutate application status.'),
    },
    { readOnlyHint: false, destructiveHint: true, openWorldHint: true },
    async ({ id, status }) => {
      try {
        assertMutationsAllowed(ctx.config);
        const data = await ctx.graphqlClient.execute(
          UPDATE_APPLICATION_STATUS_MUTATION,
          { id: String(id), status },
          { tokenOverride: ctx.getTokenOverride?.() },
        );
        return jsonResult(data);
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  server.tool(
    'expa_graphql_mutation',
    'Execute a GraphQL mutation against gis-api.aiesec.org/graphql. Requires EXPA_ALLOW_MUTATIONS=true.',
    {
      mutation: z.string().min(1).describe('GraphQL mutation document.'),
      variables: z.record(z.string(), z.unknown()).optional().describe('Optional GraphQL variables object.'),
    },
    { readOnlyHint: false, destructiveHint: true, openWorldHint: true },
    async ({ mutation, variables }) => {
      try {
        assertMutationsAllowed(ctx.config);
        if (!isMutationOperation(mutation)) {
          throw new Error('expa_graphql_mutation requires a GraphQL mutation operation.');
        }
        const data = await ctx.graphqlClient.execute(mutation, variables ?? {}, {
          tokenOverride: ctx.getTokenOverride?.(),
        });
        return jsonResult(data);
      } catch (err) {
        return errorResult(err);
      }
    },
  );
}

import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { act } from 'react';
import type { Root } from 'react-dom/client';
import { NextIntlClientProvider } from 'next-intl';
import { JSDOM } from 'jsdom';
import type { Notification } from '@/lib/api/endpoints/notifications';
import common from '../../../../messages/en/common.json';
import display from '../../../../messages/en/display.json';
import documents from '../../../../messages/en/documents.json';
import inbox from '../../../../messages/en/inbox.json';
import InboxListItem from './InboxListItem';

const replacedGlobals = [
  'window',
  'document',
  'navigator',
  'HTMLElement',
  'IS_REACT_ACT_ENVIRONMENT',
] as const;
let dom: JSDOM;
let root: Root;
let originalGlobalDescriptors: Map<string, PropertyDescriptor | undefined>;

const assignedIssue: Notification = {
  id: 1,
  type: 'assigned',
  actorUserId: null,
  actorName: 'Ada',
  actorImage: null,
  readAt: null,
  snoozedUntil: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  issueId: 10,
  issueSeq: 42,
  issueTitle: 'Fix the login page',
  issueStateType: 'completed',
  issueCommentId: null,
  documentId: null,
  documentTitle: null,
  documentIcon: null,
  documentCommentId: null,
  workspaceId: 1,
  projectId: 1,
  projectKey: 'TEST',
  projectName: 'Test',
  documentTeamId: null,
  documentTeamName: null,
  fromState: null,
  toState: null,
  reactionEmoji: null,
};

function render(notification: Notification) {
  act(() =>
    root.render(
      <NextIntlClientProvider
        locale="en"
        messages={{ common, display, documents, inbox }}
        timeZone="UTC"
      >
        <InboxListItem
          notification={notification}
          path={null}
          selected={false}
          onSelect={() => {}}
          onToggleRead={() => {}}
          onSnooze={() => {}}
          onDelete={() => {}}
        />
      </NextIntlClientProvider>,
    ),
  );
}

beforeEach(async () => {
  originalGlobalDescriptors = new Map(
    replacedGlobals.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]),
  );
  dom = new JSDOM('<!doctype html><div id="root"></div>', {
    url: 'https://example.test/one/acme/inbox',
  });
  Object.defineProperties(globalThis, {
    window: { configurable: true, value: dom.window },
    document: { configurable: true, value: dom.window.document },
    navigator: { configurable: true, value: dom.window.navigator },
    HTMLElement: { configurable: true, value: dom.window.HTMLElement },
    IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true },
  });
  const { createRoot } = await import('react-dom/client');
  const element = document.querySelector('#root');
  assert.ok(element);
  root = createRoot(element);
});

afterEach(() => {
  act(() => root.unmount());
  dom.window.close();
  for (const [name, descriptor] of originalGlobalDescriptors) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor);
    else Reflect.deleteProperty(globalThis, name);
  }
});

describe('InboxListItem', () => {
  it('names the state of the issue the notification is about', () => {
    render(assignedIssue);
    const text = document.querySelector('#root')?.textContent ?? '';
    assert.ok(
      text.includes(display.stateTypes.completed),
      `the row of a completed issue must read "${display.stateTypes.completed}", but it read "${text}"`,
    );
  });

  it('shows no state for a notification about a document', () => {
    render({ ...assignedIssue, issueId: null, issueSeq: null, issueStateType: null });
    const text = document.querySelector('#root')?.textContent ?? '';
    for (const name of Object.values(display.stateTypes)) {
      assert.ok(
        !text.includes(name),
        `a row without an issue must not name a state, but it read "${text}"`,
      );
    }
  });
});

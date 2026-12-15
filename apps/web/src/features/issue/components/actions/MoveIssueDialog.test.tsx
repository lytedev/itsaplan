import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { JSDOM } from 'jsdom';
import type { Project, ProjectDetail } from '@/lib/api/endpoints/projects';
import type { Issue } from '@/lib/api/endpoints/issues';
import common from '../../../../../messages/en/common.json';
import issueMessages from '../../../../../messages/en/issue.json';

const TEAM_WITH_THE_ISSUE = 1;
const OTHER_TEAM = 2;

function projectOf(teamId: number, id: number, key: string, archivedAt: string | null = null) {
  return {
    id,
    teamId,
    key,
    ref: `team${teamId}.${key}`,
    name: `Project ${key}`,
    archivedAt,
  } as unknown as Project;
}

const projectHoldingTheIssue = projectOf(TEAM_WITH_THE_ISSUE, 10, 'LD');
const issueBeingMoved = { id: 470, identifier: 'LD-470' } as Issue;

const domGlobalsTheDialogUses = [
  'window',
  'document',
  'navigator',
  'Node',
  'NodeFilter',
  'DocumentFragment',
  'ShadowRoot',
  'Element',
  'HTMLElement',
  'HTMLFormElement',
  'HTMLInputElement',
  'Event',
  'CustomEvent',
  'KeyboardEvent',
  'MouseEvent',
  'PointerEvent',
  'FocusEvent',
  'MutationObserver',
  'getComputedStyle',
  'requestAnimationFrame',
  'cancelAnimationFrame',
] as const;
const replacedGlobals = [
  ...domGlobalsTheDialogUses,
  'matchMedia',
  'fetch',
  'IS_REACT_ACT_ENVIRONMENT',
] as const;
let originalGlobals: Map<string, PropertyDescriptor | undefined>;
let dom: JSDOM;
let root: Root;
let queryClient: QueryClient;

beforeEach(() => {
  dom = new JSDOM('<!doctype html><div id="root"></div>', {
    url: 'http://web.test/daniel/LD/470',
    pretendToBeVisual: true,
  });
  originalGlobals = new Map(
    replacedGlobals.map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]),
  );
  for (const key of domGlobalsTheDialogUses) {
    const value = dom.window[key as keyof typeof dom.window];
    if (value === undefined) continue;
    Object.defineProperty(globalThis, key, {
      configurable: true,
      value: typeof value === 'function' && /^[a-z]/.test(key) ? value.bind(dom.window) : value,
    });
  }
  Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', {
    configurable: true,
    value: true,
  });
  const desktopWidthMediaQueryThatNeverMatches = () => ({
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  });
  for (const target of [dom.window, globalThis]) {
    Object.defineProperty(target, 'matchMedia', {
      configurable: true,
      value: desktopWidthMediaQueryThatNeverMatches,
    });
  }
  window.__ITSAPLAN_ENV__ = { apiUrl: 'http://api.test', privacyUrl: '', termsUrl: '' };
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
});

afterEach(() => {
  act(() => root.unmount());
  queryClient.clear();
  dom.window.close();
  for (const key of replacedGlobals) {
    const descriptor = originalGlobals.get(key);
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else Reflect.deleteProperty(globalThis, key);
  }
});

async function renderMoveDialogWhileTheWorkspaceHolds(projectsVisibleToTheViewer: Project[]) {
  Object.defineProperty(globalThis, 'fetch', {
    configurable: true,
    value: async (input: RequestInfo | URL) => {
      const path = new URL(input instanceof Request ? input.url : String(input)).pathname;
      if (path.endsWith('/projects')) return Response.json(projectsVisibleToTheViewer);
      return Response.json([]);
    },
  });
  const router = { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} };
  const projectDetail = { project: projectHoldingTheIssue, issues: [] } as unknown as ProjectDetail;
  // Radix decides at import whether it may run layout effects, by whether a document
  // exists, and its dialog portal mounts only from one: import after the DOM is up.
  const { default: MoveIssueDialog } = await import('./MoveIssueDialog');
  root = createRoot(document.getElementById('root')!);
  await act(async () => {
    root.render(
      <AppRouterContext.Provider value={router as never}>
        <QueryClientProvider client={queryClient}>
          <NextIntlClientProvider
            locale="en"
            messages={{ common, issue: issueMessages }}
            timeZone="UTC"
          >
            <MoveIssueDialog project={projectDetail} issue={issueBeingMoved} onClose={() => {}} />
          </NextIntlClientProvider>
        </QueryClientProvider>
      </AppRouterContext.Provider>,
    );
  });
  for (let tick = 0; tick < 10; tick++) {
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
  }
}

function projectSelectTrigger() {
  return Array.from(document.body.querySelectorAll('[data-slot="select-trigger"]')).find(
    (trigger) => trigger.textContent?.includes(issueMessages.actions.moveChooseProject),
  );
}

describe('MoveIssueDialog project choice', () => {
  it('says the team has no other project instead of offering a select that opens as nothing', async () => {
    await renderMoveDialogWhileTheWorkspaceHolds([
      projectHoldingTheIssue,
      projectOf(TEAM_WITH_THE_ISSUE, 11, 'OLD', '2026-01-01T00:00:00.000Z'),
      projectOf(OTHER_TEAM, 20, 'HOME'),
    ]);

    const dialogText = document.body.textContent ?? '';
    assert.ok(
      dialogText.includes(issueMessages.actions.moveNoOtherProject),
      'the only other projects are archived or belong to another team, so the dialog must ' +
        `say there is nowhere to move the issue, but it read: ${JSON.stringify(dialogText)}`,
    );
    const triggerWithNothingToChoose = projectSelectTrigger();
    assert.equal(
      triggerWithNothingToChoose,
      undefined,
      'with no project to move into, the "Choose a project" select must not be shown: an ' +
        'item-aligned select with no option opens off screen and looks broken, but the ' +
        `dialog still rendered ${triggerWithNothingToChoose?.outerHTML}`,
    );
  });

  it('offers the select, not the empty notice, when the team has another active project', async () => {
    await renderMoveDialogWhileTheWorkspaceHolds([
      projectHoldingTheIssue,
      projectOf(TEAM_WITH_THE_ISSUE, 12, 'OPS'),
    ]);

    const dialogText = document.body.textContent ?? '';
    assert.ok(
      projectSelectTrigger(),
      'the team has the active project OPS to move into, so the "Choose a project" select ' +
        `must be shown, but the dialog read: ${JSON.stringify(dialogText)}`,
    );
    assert.ok(
      !dialogText.includes(issueMessages.actions.moveNoOtherProject),
      'the team has another project, so the dialog must not claim it has none, but it read: ' +
        JSON.stringify(dialogText),
    );
  });
});

import Link from 'next/link';
import { Settings2, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { WorkspaceRailActions } from '@/cloud';
import type { Project } from '@/lib/api/endpoints/projects';
import type { Team } from '@/lib/api/endpoints/teams';
import type { WorkspaceSummary } from '@/lib/api/endpoints/workspaces';
import { homePath, manageTeamsPath, teamPath, workspacePath } from '@/utils/paths';
import { Button } from '@/components/ui/button';
import type { ProjectSwitcherScope } from './ProjectSwitcher';
import ProjectSwitcherNavScopes from './ProjectSwitcherNavScopes';
import ProjectSwitcherNavWorkspace from './ProjectSwitcherNavWorkspace';

export default function ProjectSwitcherNav({
  workspaces,
  currentWorkspace,
  projects,
  workspace,
  teams,
  currentTeam,
  scope,
  onScopeChange,
  onPickWorkspace,
  onClose,
}: {
  workspaces: WorkspaceSummary[];
  currentWorkspace?: WorkspaceSummary;
  projects: Project[];
  workspace?: WorkspaceSummary;
  teams: Team[];
  currentTeam?: Team;
  scope: ProjectSwitcherScope;
  onScopeChange: (scope: ProjectSwitcherScope) => void;
  onPickWorkspace: (workspaceId: number) => void;
  onClose: () => void;
}) {
  const t = useTranslations('nav');
  const scopes = (
    <ProjectSwitcherNavScopes
      homeHref={workspace && homePath(workspace.slug)}
      onOpenHome={onClose}
      teams={teams}
      scope={scope}
      onScopeChange={onScopeChange}
    />
  );
  // The sidebar counts the unread of the workspace the page is in, so its row shows none.
  const unreadIds = (entry: WorkspaceSummary) =>
    entry.id === currentWorkspace?.id
      ? undefined
      : projects.filter((project) => project.workspaceSlug === entry.slug).map((p) => p.id);

  return (
    <nav
      aria-label={t('projectPicker.workspaces')}
      // On a phone the workspaces, their teams and the actions below them scroll as one: a
      // footer pinned inside a short nav left no room for the teams.
      className="flex max-h-[45dvh] shrink-0 flex-col overflow-y-auto overscroll-contain border-b bg-sidebar/60 md:max-h-none md:w-60 md:overflow-visible md:border-e md:border-b-0"
    >
      <div className="flex flex-col gap-0.5 p-2 md:min-h-0 md:flex-1 md:overflow-y-auto">
        {workspace ? (
          <>
            <p className="px-2 pt-1 pb-1.5 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
              {t('projectPicker.workspaces')}
            </p>
            {workspaces.map((entry) =>
              entry.id === workspace.id ? (
                // The group bounds the sticky row, so it leaves with the last of its teams.
                // -top-2 cancels the list's padding, so nothing shows above the row. On a
                // phone the whole nav scrolls, and it has no padding of its own.
                <div key={entry.id} className="flex flex-col gap-0.5">
                  <div className="sticky top-0 z-10 bg-popover md:-top-2">
                    {/* The nav's own background, made opaque. */}
                    <div className="bg-sidebar/60">
                      <ProjectSwitcherNavWorkspace
                        workspace={entry}
                        active
                        unreadProjectIds={unreadIds(entry)}
                        onPick={() => onPickWorkspace(entry.id)}
                      />
                    </div>
                  </div>
                  {!entry.locked && scopes}
                </div>
              ) : (
                <ProjectSwitcherNavWorkspace
                  key={entry.id}
                  workspace={entry}
                  active={false}
                  unreadProjectIds={unreadIds(entry)}
                  onPick={() => onPickWorkspace(entry.id)}
                />
              ),
            )}
          </>
        ) : (
          scopes
        )}
      </div>
      <div className="flex shrink-0 flex-col gap-0.5 px-2 pb-2">
        {workspace && <WorkspaceRailActions variant="row" />}
        <div className="flex flex-col gap-0.5 border-t pt-2">
          <Button asChild variant="ghost" size="sm" className="justify-start font-normal">
            <Link
              href={
                currentTeam && workspace
                  ? teamPath(workspace.slug, currentTeam.ref)
                  : manageTeamsPath()
              }
              onClick={onClose}
            >
              <Users />
              {t('manageTeams')}
            </Link>
          </Button>
          {workspace?.role && (
            <Button asChild variant="ghost" size="sm" className="justify-start font-normal">
              <Link href={workspacePath(workspace.slug, 'info')} onClick={onClose}>
                <Settings2 />
                {t('projectPicker.workspaceSettings')}
              </Link>
            </Button>
          )}
        </div>
      </div>
    </nav>
  );
}

import type { ComponentProps } from 'react';
import { ChevronDown } from 'lucide-react';

// The project title in a phone's header, as the button that opens the project switcher.
// It is at least 44 px square, the smallest touch target the platform guidelines allow,
// and its chevron shows that the title opens something.
export default function ProjectSwitcherHeaderTitleTrigger({
  projectName,
  ...props
}: ComponentProps<'button'> & { projectName: string }) {
  return (
    <button
      type="button"
      {...props}
      className="flex min-h-11 max-w-full min-w-11 items-center gap-1 rounded-md px-1 text-start outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:bg-accent"
    >
      <span dir="auto" className="min-w-0 truncate">
        {projectName}
      </span>
      <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground" />
    </button>
  );
}

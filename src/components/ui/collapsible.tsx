import * as React from "react";

type CollapsibleContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
};

const CollapsibleContext = React.createContext<CollapsibleContextValue | null>(null);

function Collapsible({
  open,
  defaultOpen = false,
  onOpenChange,
  children
}: {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
}) {
  const [internalOpen, setInternalOpen] = React.useState(defaultOpen);
  const currentOpen = open ?? internalOpen;
  const setOpen = React.useCallback(
    (next: boolean) => {
      setInternalOpen(next);
      onOpenChange?.(next);
    },
    [onOpenChange]
  );

  return (
    <CollapsibleContext.Provider value={{ open: currentOpen, setOpen }}>
      {children}
    </CollapsibleContext.Provider>
  );
}

function CollapsibleTrigger({
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const context = React.useContext(CollapsibleContext);
  return (
    <button
      type="button"
      aria-expanded={context?.open}
      onClick={() => context?.setOpen(!context.open)}
      {...props}
    >
      {children}
    </button>
  );
}

function CollapsibleContent({ children }: { children: React.ReactNode }) {
  const context = React.useContext(CollapsibleContext);
  if (!context?.open) return null;
  return <>{children}</>;
}

export { Collapsible, CollapsibleContent, CollapsibleTrigger };

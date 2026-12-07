import HiddenTerminal from "../components/jarvis/HiddenTerminal";

// Next.js wraps every page in this file automatically, so the hidden Jarvis terminal is mounted
// without editing layout.tsx or any other portfolio file.
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <HiddenTerminal />
    </>
  );
}

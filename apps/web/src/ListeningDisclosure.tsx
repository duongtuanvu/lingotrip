import { useState, type ReactNode } from "react";

/** Unmount the read controls when collapsed so they release playback. */
export function ListeningDisclosure({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <details
      className="sentence-listening"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>{title}</summary>
      {open && (
        <>
          <p className="small">Giọng đọc trên thiết bị</p>
          {children}
        </>
      )}
    </details>
  );
}

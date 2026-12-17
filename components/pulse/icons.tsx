/** Icons from the design. All are decorative (aria-hidden): text always carries the meaning. */
import type { Status } from "@/lib/service-performance/view-model";

interface IconProps {
  className?: string;
  strokeWidth?: number;
}

export function StatusIcon({ status, className, strokeWidth = 1.8 }: IconProps & { status: Status }) {
  const common = {
    "aria-hidden": true,
    viewBox: "0 0 16 16",
    fill: "none",
    stroke: "currentColor",
    strokeLinecap: "round" as const,
    className,
  };
  switch (status) {
    case "red":
      return (
        <svg {...common} strokeWidth={strokeWidth} strokeLinejoin="round">
          <path d="M8 3v9M4 8.5l4 4 4-4" />
        </svg>
      );
    case "green":
      return (
        <svg {...common} strokeWidth={strokeWidth} strokeLinejoin="round">
          <path d="M8 13V4M4 7.5l4-4 4 4" />
        </svg>
      );
    case "steady":
      return (
        <svg {...common} strokeWidth={strokeWidth}>
          <path d="M3.5 6.5h9M3.5 9.5h9" />
        </svg>
      );
    default:
      return (
        <svg {...common} strokeWidth={1.6} strokeLinecap={undefined}>
          <circle cx="8" cy="8" r="5.5" strokeDasharray="2 2" />
        </svg>
      );
  }
}

export function InfoIcon({ className }: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className={className}>
      <circle cx="8" cy="8" r="6.5" />
      <path d="M8 7.2v4M8 4.8v.2" />
    </svg>
  );
}

export function ClockIcon({ className }: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className={className}>
      <circle cx="8" cy="8" r="6" />
      <path d="M8 4.5V8l2.2 1.4" />
    </svg>
  );
}

export function AlertIcon({ className }: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M8 2.5l6 10.5H2z" />
      <path d="M8 6.5v3M8 11.3v.2" />
    </svg>
  );
}

export function RetryIcon({ className }: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M13 8a5 5 0 1 1-1.5-3.5M13 2.5v3h-3" />
    </svg>
  );
}

export function MoonIcon({ className }: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className={className}>
      <path d="M13 9.5A5.5 5.5 0 0 1 6.5 3a5.5 5.5 0 1 0 6.5 6.5z" />
    </svg>
  );
}

export function CheckIcon({ className }: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  );
}

export function SearchIcon({ className }: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" className={className}>
      <circle cx="7" cy="7" r="4.5" />
      <path d="M10.5 10.5l3 3" />
    </svg>
  );
}

export function UsersIcon({ className }: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" className={className}>
      <circle cx="6" cy="5.5" r="2.5" />
      <path d="M1.5 13.5c.6-2.4 2.3-3.5 4.5-3.5s3.9 1.1 4.5 3.5" />
      <path d="M10.5 3.2a2.5 2.5 0 0 1 0 4.6M12 10.3c1.3.4 2.1 1.5 2.5 3.2" />
    </svg>
  );
}

export function PieIcon({ className }: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round" className={className}>
      <path d="M8 2a6 6 0 1 0 6 6H8V2Z" />
      <path d="M10 1.5A5 5 0 0 1 14.5 6H10V1.5Z" />
    </svg>
  );
}

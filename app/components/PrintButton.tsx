"use client";

export function PrintButton({ label = "Print Official Form" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="btn btn-primary btn-sm print:hidden"
    >
      🖨️ {label}
    </button>
  );
}

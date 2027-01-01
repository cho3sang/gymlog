import Link from "next/link";

export default function NotFound() {
  return (
    <main className="space-y-4 py-24 text-center">
      <h1 className="font-display text-5xl">Not found</h1>
      <p className="text-sm text-muted">This page or workout does not exist.</p>
      <Link href="/dashboard" className="btn-primary">
        Back to home
      </Link>
    </main>
  );
}

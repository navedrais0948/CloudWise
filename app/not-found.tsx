import Link from "next/link";
import { ArrowLeft, CloudOff } from "lucide-react";

export default function NotFound() {
  return (
    <div className="cw-card mx-auto mt-16 max-w-lg p-10 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
        <CloudOff className="h-6 w-6" />
      </div>
      <h1 className="mt-4 text-2xl font-bold text-white">Page Not Found</h1>
      <p className="mt-2 text-sm text-slate-400">
        The route you requested does not exist in CloudWise.
      </p>
      <Link href="/" className="cw-btn-primary mt-6">
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>
    </div>
  );
}

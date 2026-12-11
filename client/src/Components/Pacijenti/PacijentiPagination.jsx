
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function PacijentiPagination({
    page,
    totalPages,
    onPageChange,
}) {
    const pages = Math.max(1, totalPages);

    return (
        <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-slate-500 dark:text-slate-400">
                Stranica <strong className="text-slate-900 dark:text-white">{page}</strong> od {pages}
            </p>

            <div className="flex gap-2">
                <button
                    disabled={page <= 1}
                    onClick={() => onPageChange(page - 1)}
                    className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                    <ChevronLeft size={18} />
                </button>

                <button
                    disabled={page >= pages}
                    onClick={() => onPageChange(page + 1)}
                    className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                    <ChevronRight size={18} />
                </button>
            </div>
        </div>
    );
}

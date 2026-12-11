
import { Link, useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    ArrowRight,
    Home,
    SearchX,
    Stethoscope,
} from "lucide-react";

function NotFound() {
    const navigate = useNavigate();

    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-12 dark:bg-slate-950">
            <div className="w-full max-w-xl text-center">

                {/* Logo */}
                <div className="mb-10 flex items-center justify-center gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-lg shadow-teal-600/20">
                        <Stethoscope size={22} />
                    </div>

                    <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                        Denta<span className="text-teal-600">Core</span>
                    </span>
                </div>

                {/* Illustration */}
                <div className="relative mx-auto mb-8 flex h-48 w-48 items-center justify-center">
                    <div className="absolute inset-0 rounded-full bg-teal-100/70 dark:bg-teal-950/40" />

                    <div className="relative flex h-32 w-32 items-center justify-center rounded-3xl border border-teal-100 bg-white shadow-xl shadow-teal-900/5 dark:border-slate-700 dark:bg-slate-900">
                        <SearchX
                            size={66}
                            strokeWidth={1.4}
                            className="text-teal-600 dark:text-teal-400"
                        />
                    </div>

                    <div className="absolute right-3 top-5 rounded-xl bg-orange-100 p-3 text-orange-500 dark:bg-orange-950/50">
                        <span className="text-lg font-bold">?</span>
                    </div>
                </div>

                {/* Error code */}
                <p className="text-6xl font-bold uppercase tracking-[0.10em] text-teal-600">
                    Greška 404
                </p>

                <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
                    Stranica nije pronađena
                </h1>

                <p className="mx-auto mt-5 max-w-md text-base leading-7 text-slate-500 dark:text-slate-400">
                    Izgleda da stranica koju tražite ne postoji,
                    premještena je ili je unesena pogrešna adresa.
                    Bez brige, možemo vas vratiti na sigurno.
                </p>

                {/* Actions */}
                <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
                    <Link
                        to="/"
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-teal-600/20 transition hover:-translate-y-0.5 hover:bg-teal-700"
                    >
                        <Home size={17} />
                        Nazad na Dashboard
                        <ArrowRight size={16} />
                    </Link>

                    <button
                        onClick={() => navigate(-1)}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                        <ArrowLeft size={17} />
                        Prethodna stranica
                    </button>
                </div>

                <p className="mt-12 text-xs text-slate-400 dark:text-slate-600">
                    © {new Date().getFullYear()} DentaCore. Sva prava zadržana.
                </p>
            </div>
        </div>
    );
}

export default NotFound;


import { useNavigate } from "react-router-dom";
import {
    ShieldAlert,
    ArrowLeft,
    Home,
    LockKeyhole,
} from "lucide-react";

import useAuth from "../Context/useAuth";

const Forbidden = () => {
    const navigate = useNavigate();
    const { user } = useAuth();

    const imaDashboard = user?.dopustenja?.includes("dashboard.view");

    const vratiNaDashboard = () => {
        navigate(imaDashboard ? "/dashboard" : "/");
    };

    return (
        <div className="flex min-h-[calc(100vh-80px)] items-center justify-center px-5 py-12">
            <div className="w-full max-w-xl text-center">

                <div className="relative mx-auto mb-8 flex h-28 w-28 items-center justify-center rounded-3xl bg-red-50 dark:bg-red-950/30">
                    <ShieldAlert
                        size={58}
                        strokeWidth={1.5}
                        className="text-red-500"
                    />

                    <div className="absolute -right-2 -top-2 flex h-10 w-10 items-center justify-center rounded-xl border-4 border-white bg-slate-100 text-slate-500 dark:border-slate-900 dark:bg-slate-800 dark:text-slate-300">
                        <LockKeyhole size={17} />
                    </div>
                </div>

                <p className="mb-3 text-sm font-bold uppercase tracking-[0.2em] text-red-500">
                    Greška 403
                </p>

                <h1 className="text-4xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
                    Pristup odbijen
                </h1>

                <p className="mx-auto mt-5 max-w-md text-base leading-7 text-slate-500 dark:text-slate-400">
                    Nemate potrebna dopuštenja za pristup ovoj stranici.
                    Ako smatrate da je ovo greška, obratite se
                    administratoru sistema.
                </p>

                <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                        <ArrowLeft size={17} />
                        Nazad
                    </button>

                    <button
                        type="button"
                        onClick={vratiNaDashboard}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                    >
                        <Home size={17} />
                        Početna stranica
                    </button>
                </div>

                <div className="mt-12 border-t border-slate-200 pt-6 dark:border-slate-700">
                    <p className="text-xs text-slate-400">
                        DentaCore Clinic · Kontrola pristupa
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Forbidden;

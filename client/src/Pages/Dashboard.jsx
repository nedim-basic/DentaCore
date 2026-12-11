
import { useEffect, useState } from "react";
import {
    Users,
    CalendarDays,
    Wallet,
    Package,
    Clock,
    ArrowUpRight,
    ArrowRight,
    Plus,
    AlertTriangle,
    Activity,
} from "lucide-react";

const API_URL = "/api/dashboard";

function StatCard({ title, value, description, icon: Icon, color }) {
    const colors = {
        teal: "bg-teal-50 text-teal-600 dark:bg-teal-950/50 dark:text-teal-400",
        blue: "bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400",
        violet: "bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400",
        orange: "bg-orange-50 text-orange-600 dark:bg-orange-950/50 dark:text-orange-400",
    };

    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950">
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                        {title}
                    </p>
                    <h3 className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
                        {value}
                    </h3>
                </div>

                <div className={`rounded-xl p-3 ${colors[color]}`}>
                    <Icon size={22} />
                </div>
            </div>

            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                {description}
            </p>
        </div>
    );
}

function Dashboard() {
    const [dashboard, setDashboard] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchDashboard = async () => {
            try {
                setIsLoading(true);
                setError("");

                const token = localStorage.getItem("token");

                const response = await fetch(API_URL, {
                    headers: {
                        ...(token
                            ? { Authorization: `Bearer ${token}` }
                            : {}),
                    },
                });

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.message || "Nije moguće učitati dashboard."
                    );
                }

                setDashboard(result.data);
            } catch (error) {
                setError(error.message);
            } finally {
                setIsLoading(false);
            }
        };

        fetchDashboard();
    }, []);

   const now = new Date();

const dani = [
    "Nedjelja",
    "Ponedjeljak",
    "Utorak",
    "Srijeda",
    "Četvrtak",
    "Petak",
    "Subota",
];

const mjeseci = [
    "januar",
    "februar",
    "mart",
    "april",
    "maj",
    "juni",
    "juli",
    "august",
    "septembar",
    "oktobar",
    "novembar",
    "decembar",
];

const today = `${dani[now.getDay()]}, ${now.getDate()}. ${
    mjeseci[now.getMonth()]
} ${now.getFullYear()}.`;
    const formatCurrency = (value) =>
        new Intl.NumberFormat("bs-BA", {
            style: "currency",
            currency: "BAM",
            maximumFractionDigits: 2,
        }).format(value ?? 0);

    return (
        <div className="min-h-screen bg-slate-50 px-4 py-8 dark:bg-slate-950 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl space-y-8">

                {/* Header */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <p className="text-lg font-medium text-teal-200">
                            {today}
                        </p>

                        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                            Dashboard
                        </h1>

                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            Pregled aktivnosti i poslovanja ordinacije.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-3">
                        <button
                            onClick={() => window.location.href = "/pacijenti"}
                            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                            <Users size={17} />
                            Pacijenti
                        </button>

                        <button
                            onClick={() => window.location.href = "/termini"}
                            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700"
                        >
                            <Plus size={17} />
                            Novi termin
                        </button>
                    </div>
                </div>

                {isLoading ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-950">
                        Učitavanje podataka...
                    </div>
                ) : error ? (
                    <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                        <div className="flex items-center gap-2 font-semibold">
                            <AlertTriangle size={18} />
                            Greška pri učitavanju
                        </div>
                        <p className="mt-2">{error}</p>
                    </div>
                ) : (
                    <>
                        {/* Statistics */}
                        <section>
                            <div className="mb-4 flex items-center justify-between">
                                <h2 className="font-semibold text-slate-900 dark:text-white">
                                    Pregled poslovanja
                                </h2>
                                <span className="text-xs text-slate-500">
                                    Trenutno stanje
                                </span>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                <StatCard
                                    title="Ukupno pacijenata"
                                    value={dashboard?.ukupnoPacijenata ?? 0}
                                    description="Registrovani aktivni pacijenti"
                                    icon={Users}
                                    color="teal"
                                />

                                <StatCard
                                    title="Današnji termini"
                                    value={dashboard?.danasnjiTermini ?? 0}
                                    description="Zakazani termini za danas"
                                    icon={CalendarDays}
                                    color="blue"
                                />

                                <StatCard
                                    title="Mjesečni prihod"
                                    value={formatCurrency(dashboard?.mjesecniPrihod)}
                                    description="Prihod u tekućem mjesecu"
                                    icon={Wallet}
                                    color="violet"
                                />

                                <StatCard
                                    title="Niske zalihe"
                                    value={dashboard?.niskeZalihe ?? 0}
                                    description="Artikli ispod minimalne količine"
                                    icon={Package}
                                    color="orange"
                                />
                            </div>
                        </section>

                        {/* Main content */}
                        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

                            {/* Appointments */}
                            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950 xl:col-span-2">
                                <div className="flex items-center justify-between border-b border-slate-100 p-5 dark:border-slate-800">
                                    <div>
                                        <h2 className="font-semibold text-slate-900 dark:text-white">
                                            Današnji termini
                                        </h2>
                                        <p className="mt-1 text-xs text-slate-500">
                                            Pregled zakazanih posjeta
                                        </p>
                                    </div>

                                    <a
                                        href="/termini"
                                        className="flex items-center gap-1 text-sm font-medium text-teal-600 hover:text-teal-700"
                                    >
                                        Svi termini
                                        <ArrowRight size={15} />
                                    </a>
                                </div>

                                {dashboard?.termini?.length > 0 ? (
                                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {dashboard.termini.map((termin) => (
                                            <div
                                                key={termin.id}
                                                className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="rounded-xl bg-teal-50 p-3 text-teal-600 dark:bg-teal-950/50 dark:text-teal-400">
                                                        <Clock size={19} />
                                                    </div>

                                                    <div>
                                                        <p className="font-medium text-slate-900 dark:text-white">
                                                            {termin.pacijent}
                                                        </p>
                                                        <p className="mt-1 text-xs text-slate-500">
                                                            {termin.zaposlenik}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-4">
                                                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                                        {termin.vrijeme}
                                                    </span>

                                                    <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-700 dark:bg-teal-950/50 dark:text-teal-400">
                                                        {termin.status}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="p-10 text-center">
                                        <CalendarDays className="mx-auto text-slate-300 dark:text-slate-700" size={35} />
                                        <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-300">
                                            Nema današnjih termina
                                        </p>
                                        <p className="mt-1 text-xs text-slate-500">
                                            Novi termini će se prikazivati ovdje.
                                        </p>
                                    </div>
                                )}
                            </section>

                            {/* Side panels */}
                            <div className="space-y-6">

                                {/* Inventory */}
                                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <Package className="text-orange-500" size={20} />
                                            <h2 className="font-semibold text-slate-900 dark:text-white">
                                                Stanje zaliha
                                            </h2>
                                        </div>
                                        <ArrowUpRight size={17} className="text-slate-400" />
                                    </div>

                                    <p className="mt-4 text-3xl font-bold text-slate-900 dark:text-white">
                                        {dashboard?.niskeZalihe ?? 0}
                                    </p>

                                    <p className="mt-1 text-sm text-slate-500">
                                        Artikala zahtijeva dopunu.
                                    </p>

                                    <a
                                        href="/zalihe"
                                        className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-teal-600 hover:text-teal-700"
                                    >
                                        Pregled zaliha
                                        <ArrowRight size={15} />
                                    </a>
                                </section>

                                {/* Activity */}
                                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950">
                                    <div className="flex items-center gap-2">
                                        <Activity className="text-teal-600" size={20} />
                                        <h2 className="font-semibold text-slate-900 dark:text-white">
                                            Aktivnost ordinacije
                                        </h2>
                                    </div>

                                    <div className="mt-5 space-y-4">
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm text-slate-500">
                                                Današnji termini
                                            </span>
                                            <span className="font-semibold text-slate-900 dark:text-white">
                                                {dashboard?.danasnjiTermini ?? 0}
                                            </span>
                                        </div>

                                        <div className="h-px bg-slate-100 dark:bg-slate-800" />

                                        <div className="flex items-center justify-between">
                                            <span className="text-sm text-slate-500">
                                                Ukupno pacijenata
                                            </span>
                                            <span className="font-semibold text-slate-900 dark:text-white">
                                                {dashboard?.ukupnoPacijenata ?? 0}
                                            </span>
                                        </div>

                                        <div className="h-px bg-slate-100 dark:bg-slate-800" />

                                        <div className="flex items-center justify-between">
                                            <span className="text-sm text-slate-500">
                                                Mjesečni prihod
                                            </span>
                                            <span className="font-semibold text-slate-900 dark:text-white">
                                                {formatCurrency(dashboard?.mjesecniPrihod)}
                                            </span>
                                        </div>
                                    </div>
                                </section>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

export default Dashboard;

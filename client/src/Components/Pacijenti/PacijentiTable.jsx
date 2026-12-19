
import { Pencil, Trash2, Phone, Mail, MapPin, ClipboardPlus } from "lucide-react";

export default function PacijentiTable({
    pacijenti,
    onEdit,
    onDeactivate,
    canUpdate = false,
    canDeactivate = false,
    canViewMedicalChart = false,
    onViewMedicalChart,
}) {
    const imaAkcije = canUpdate || canDeactivate || canViewMedicalChart;

    return (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                        <tr>
                            <th className="px-5 py-4">Pacijent</th>
                            <th className="px-5 py-4">Telefon</th>
                            <th className="px-5 py-4">E-mail</th>
                            <th className="px-5 py-4">Grad</th>
                            <th className="px-5 py-4">Status</th>
                            {imaAkcije && (
                                <th className="px-5 py-4 text-right">Akcije</th>
                            )}
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {pacijenti.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={imaAkcije ? 6 : 5}
                                    className="px-5 py-16 text-center text-slate-500"
                                >
                                    Nema pronađenih pacijenata.
                                </td>
                            </tr>
                        ) : (
                            pacijenti.map((p) => (
                                <tr
                                    key={p.PacijentID}
                                    className="transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                >
                                    <td className="px-5 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-50 font-semibold text-teal-700 dark:bg-teal-950 dark:text-teal-400">
                                                {p.Ime?.[0]}{p.Prezime?.[0]}
                                            </div>

                                            <div>
                                                <p className="font-semibold text-slate-900 dark:text-white">
                                                    {p.Ime} {p.Prezime}
                                                </p>
                                                <p className="text-xs text-slate-400">
                                                    ID: {p.PacijentID}
                                                </p>
                                            </div>
                                        </div>
                                    </td>

                                    <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                                        <span className="flex items-center gap-2">
                                            <Phone size={14} className="text-slate-400" />
                                            {p.Telefon}
                                        </span>
                                    </td>

                                    <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                                        <span className="flex items-center gap-2">
                                            <Mail size={14} className="text-slate-400" />
                                            {p.Email || "—"}
                                        </span>
                                    </td>

                                    <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                                        <span className="flex items-center gap-2">
                                            <MapPin size={14} className="text-slate-400" />
                                            {p.Grad}
                                        </span>
                                    </td>

                                    <td className="px-5 py-4">
                                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                                            Aktivan
                                        </span>
                                    </td>

                                    {imaAkcije && (
                                        <td className="px-5 py-4">
                                            <div className="flex justify-end gap-1">
                                                {canViewMedicalChart && (
                                                    <button
                                                        onClick={() => onViewMedicalChart(p)}
                                                        title="Medicinski karton"
                                                        aria-label={`Otvori medicinski karton pacijenta ${p.Ime} ${p.Prezime}`}
                                                        className="rounded-lg p-2 text-slate-500 transition hover:bg-teal-50 hover:text-teal-700 dark:hover:bg-teal-950 dark:hover:text-teal-400"
                                                    >
                                                        <ClipboardPlus size={17} />
                                                    </button>
                                                )}
                                                {canUpdate && (
                                                    <button
                                                        onClick={() => onEdit(p)}
                                                        title="Uredi"
                                                        className="rounded-lg p-2 text-slate-500 transition hover:bg-teal-50 hover:text-teal-700 dark:hover:bg-teal-950 dark:hover:text-teal-400"
                                                    >
                                                        <Pencil size={17} />
                                                    </button>
                                                )}

                                                {canDeactivate && (
                                                    <button
                                                        onClick={() => onDeactivate(p)}
                                                        title="Deaktiviraj"
                                                        className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950 dark:hover:text-red-400"
                                                    >
                                                        <Trash2 size={17} />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    )}
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

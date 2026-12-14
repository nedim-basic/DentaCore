
import {
    Pencil,
    Ban,
    Stethoscope,
    Clock,
    CircleCheck,
    CircleX,
    LoaderCircle,
} from "lucide-react";

const UslugeTable = ({
    usluge,
    onEdit,
    onDeactivate,
    canUpdate,
    canDeactivate,
    deactivatingId,
}) => {
    if (!usluge.length) {
        return (
            <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-slate-200 bg-white text-center dark:border-slate-700 dark:bg-slate-900">
                <Stethoscope
                    size={36}
                    className="mb-3 text-slate-400"
                />

                <h3 className="font-semibold text-slate-800 dark:text-white">
                    Nema pronađenih usluga
                </h3>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Pokušaj promijeniti kriterije pretrage.
                </p>
            </div>
        );
    }

    return (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
            <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                        <tr>
                            <th className="px-5 py-4">Usluga</th>
                            <th className="px-5 py-4">Trajanje</th>
                            <th className="px-5 py-4">Cijena</th>
                            <th className="px-5 py-4">Povezani zapisi</th>
                            <th className="px-5 py-4">Status</th>

                            {(canUpdate || canDeactivate) && (
                                <th className="px-5 py-4 text-right">
                                    Akcije
                                </th>
                            )}
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {usluge.map((usluga) => {
                            const isDeactivating =
                                deactivatingId === usluga.UslugaID;

                            return (
                                <tr
                                    key={usluga.UslugaID}
                                    className="transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                >
                                    {/* Usluga */}
                                    <td className="px-5 py-4">
                                        <div className="font-semibold text-slate-900 dark:text-white">
                                            {usluga.Naziv}
                                        </div>

                                        <div className="mt-1 max-w-xs truncate text-xs text-slate-500 dark:text-slate-400">
                                            {usluga.Opis || "Bez opisa"}
                                        </div>
                                    </td>

                                    {/* Trajanje */}
                                    <td className="px-5 py-4 whitespace-nowrap">
                                        <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                                            <Clock
                                                size={15}
                                                className="text-slate-400"
                                            />

                                            {usluga.TrajanjeMinuta} min
                                        </div>
                                    </td>

                                    {/* Cijena */}
                                    <td className="px-5 py-4 font-semibold whitespace-nowrap text-slate-900 dark:text-white">
                                        {Number(usluga.Cijena).toFixed(2)} KM
                                    </td>

                                    {/* Povezani zapisi */}
                                    <td className="px-5 py-4">
                                        <div className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                                            <div>
                                                Termini: {usluga._count?.Termini ?? 0}
                                            </div>

                                            <div>
                                                Tretmani: {usluga._count?.Tretmani ?? 0}
                                            </div>

                                            <div>
                                                Stavke računa: {usluga._count?.StavkeRacuna ?? 0}
                                            </div>
                                        </div>
                                    </td>

                                    {/* Status */}
                                    <td className="px-5 py-4">
                                        {usluga.Aktivna ? (
                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-700 dark:bg-teal-950 dark:text-teal-400">
                                                <CircleCheck size={14} />
                                                Aktivna
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                                <CircleX size={14} />
                                                Neaktivna
                                            </span>
                                        )}
                                    </td>

                                    {/* Akcije */}
                                    {(canUpdate || canDeactivate) && (
                                        <td className="px-5 py-4">
                                            <div className="flex justify-end gap-2">
                                                {canUpdate && usluga.Aktivna && (
                                                    <button
                                                        onClick={() => onEdit(usluga)}
                                                        disabled={isDeactivating || deactivatingId !== null}
                                                        title="Uredi uslugu"
                                                        className="rounded-lg p-2 text-blue-600 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40 dark:text-blue-400 dark:hover:bg-blue-950"
                                                    >
                                                        <Pencil size={17} />
                                                    </button>
                                                )}

                                                {canDeactivate && usluga.Aktivna && (
                                                    <button
                                                        onClick={() => onDeactivate(usluga)}
                                                        disabled={deactivatingId !== null}
                                                        title="Deaktiviraj uslugu"
                                                        className="rounded-lg p-2 text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 dark:text-red-400 dark:hover:bg-red-950"
                                                    >
                                                        {isDeactivating ? (
                                                            <LoaderCircle
                                                                size={17}
                                                                className="animate-spin"
                                                            />
                                                        ) : (
                                                            <Ban size={17} />
                                                        )}
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    )}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default UslugeTable;

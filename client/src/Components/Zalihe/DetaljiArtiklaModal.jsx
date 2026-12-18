
import { RefreshCw } from "lucide-react";

const DetaljiArtiklaModal = ({
  detaljiLoading,
  detaljiError,
  odabraniArtikal,
  zatvoriDetalje,
  editMode,
  pokreniIzmjenu,
  sacuvajIzmjene,
  editForma,
  promijeniEditPolje,
  opcijeIzmjene,
  editError,
  setEditMode,
  setEditError,
  editLoading,
}) => {
  if (!detaljiLoading && !detaljiError && !odabraniArtikal) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="max-h-[95vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-6 text-slate-900 shadow-2xl dark:bg-slate-800 dark:text-white">
        {/* ZAGLAVLJE */}
        <div className="mb-6 flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-700">
          <div>
            <h2 className="text-xl font-bold">Detalji artikla</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Pregled osnovnih podataka i historije zaliha
            </p>
          </div>

          <button
            onClick={zatvoriDetalje}
            className="rounded-lg px-3 py-2 text-slate-500 transition hover:bg-slate-100 hover:text-red-500 dark:hover:bg-slate-700"
          >
            ✕
          </button>
        </div>

        {/* SADRŽAJ */}
        {detaljiLoading ? (
          <div className="py-16 text-center">
            <RefreshCw className="mx-auto mb-3 animate-spin" size={32} />
            <p className="text-slate-600 dark:text-slate-300">
              Učitavanje detalja artikla...
            </p>
          </div>
        ) : detaljiError ? (
          <div className="rounded-lg bg-red-50 p-4 text-red-700 dark:bg-red-900/30 dark:text-red-300">
            {detaljiError}
          </div>
        ) : odabraniArtikal ? (
          <div className="space-y-6">
            {/* DUGME ZA IZMJENU */}
            {!editMode && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={pokreniIzmjenu}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  Izmijeni artikal
                </button>
              </div>
            )}

            {/* FORMA ZA IZMJENU */}
            {editMode ? (
              <form onSubmit={sacuvajIzmjene} className="space-y-5">
                <section>
                  <h3 className="mb-3 text-lg font-semibold">
                    Izmjena podataka artikla
                  </h3>

                  <div className="grid grid-cols-1 gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2 dark:bg-slate-700/50">
                    {/* NAZIV */}
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-sm font-medium">
                        Naziv artikla *
                      </label>
                      <input
                        type="text"
                        name="Naziv"
                        value={editForma.Naziv}
                        onChange={promijeniEditPolje}
                        required
                        maxLength={140}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                      />
                    </div>

                    {/* KATEGORIJA */}
                    <div>
                      <label className="mb-1 block text-sm font-medium">
                        Kategorija *
                      </label>
                      <select
                        name="KategorijaID"
                        value={editForma.KategorijaID}
                        onChange={promijeniEditPolje}
                        required
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                      >
                        <option value="">Odaberi kategoriju</option>
                        {opcijeIzmjene.kategorije.map((kategorija) => (
                          <option
                            key={kategorija.KategorijaID}
                            value={kategorija.KategorijaID}
                          >
                            {kategorija.Naziv}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* JEDINICA MJERE */}
                    <div>
                      <label className="mb-1 block text-sm font-medium">
                        Jedinica mjere *
                      </label>
                      <select
                        name="JedinicaMjereID"
                        value={editForma.JedinicaMjereID}
                        onChange={promijeniEditPolje}
                        required
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                      >
                        <option value="">Odaberi jedinicu</option>
                        {opcijeIzmjene.jediniceMjere.map((jedinica) => (
                          <option
                            key={jedinica.JedinicaMjereID}
                            value={jedinica.JedinicaMjereID}
                          >
                            {jedinica.Naziv} ({jedinica.Oznaka})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* MINIMALNA KOLIČINA */}
                    <div>
                      <label className="mb-1 block text-sm font-medium">
                        Minimalna količina *
                      </label>
                      <input
                        type="number"
                        name="MinimalnaKolicina"
                        value={editForma.MinimalnaKolicina}
                        onChange={promijeniEditPolje}
                        min="0"
                        step="0.01"
                        required
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                      />
                    </div>

                    {/* NABAVNA CIJENA */}
                    <div>
                      <label className="mb-1 block text-sm font-medium">
                        Nabavna cijena (KM) *
                      </label>
                      <input
                        type="number"
                        name="NabavnaCijena"
                        value={editForma.NabavnaCijena}
                        onChange={promijeniEditPolje}
                        min="0"
                        step="0.01"
                        required
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                      />
                    </div>

                    {/* DOBAVLJAČ */}
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-sm font-medium">
                        Dobavljač
                      </label>
                      <select
                        name="DobavljacID"
                        value={editForma.DobavljacID}
                        onChange={promijeniEditPolje}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                      >
                        <option value="">Bez dobavljača</option>
                        {opcijeIzmjene.dobavljaci.map((dobavljac) => (
                          <option
                            key={dobavljac.DobavljacID}
                            value={dobavljac.DobavljacID}
                          >
                            {dobavljac.Naziv}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* RAZLOG */}
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-sm font-medium">
                        Razlog izmjene *
                      </label>
                      <textarea
                        name="Razlog"
                        value={editForma.Razlog}
                        onChange={promijeniEditPolje}
                        required
                        rows={3}
                        maxLength={500}
                        placeholder="Unesite razlog izmjene podataka..."
                        className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                  </div>
                </section>

                {editError && (
                  <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
                    {editError}
                  </div>
                )}

                <div className="flex flex-wrap justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEditMode(false);
                      setEditError("");
                    }}
                    disabled={editLoading}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    Odustani
                  </button>

                  <button
                    type="submit"
                    disabled={editLoading}
                    className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {editLoading ? "Spremanje..." : "Sačuvaj izmjene"}
                  </button>
                </div>
              </form>
            ) : (
              <>
                {/* OSNOVNI PODACI */}
                <section>
                  <h3 className="mb-3 text-lg font-semibold">
                    Osnovni podaci
                  </h3>

                  <div className="grid grid-cols-1 gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2 dark:bg-slate-700/50">
                    <div>
                      <p className="text-sm text-slate-500 dark:text-slate-300">
                        Naziv artikla
                      </p>
                      <p className="font-semibold">
                        {odabraniArtikal.Naziv}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-slate-500 dark:text-slate-300">
                        Kategorija
                      </p>
                      <p className="font-semibold">
                        {odabraniArtikal.KategorijeZaliha?.Naziv || "-"}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-slate-500 dark:text-slate-300">
                        Jedinica mjere
                      </p>
                      <p className="font-semibold">
                        {odabraniArtikal.JediniceMjere?.Oznaka || "-"}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-slate-500 dark:text-slate-300">
                        Trenutna količina
                      </p>
                      <p className="font-semibold">
                        {odabraniArtikal.Kolicina}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-slate-500 dark:text-slate-300">
                        Minimalna količina
                      </p>
                      <p className="font-semibold">
                        {odabraniArtikal.MinimalnaKolicina}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-slate-500 dark:text-slate-300">
                        Nabavna cijena
                      </p>
                      <p className="font-semibold">
                        {odabraniArtikal.NabavnaCijena} KM
                      </p>
                    </div>
                  </div>
                </section>
              </>
            )}

            {/* HISTORIJA */}
            <section>
              <h3 className="mb-3 text-lg font-semibold">
                Historija izmjena
              </h3>

              {odabraniArtikal.Historija?.length > 0 ? (
                <div className="max-h-72 space-y-3 overflow-y-auto">
                  {odabraniArtikal.Historija.map((zapis) => (
                    <div
                      key={zapis.HistorijaID}
                      className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold">{zapis.Akcija}</p>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {zapis.DatumIzmjene
                            ? new Date(zapis.DatumIzmjene).toLocaleString(
                                "bs-BA",
                              )
                            : "-"}
                        </span>
                      </div>

                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                        Polje: {zapis.Polje || "-"}
                      </p>

                      {zapis.StaraVrijednost != null && (
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                          Stara vrijednost: {zapis.StaraVrijednost}
                        </p>
                      )}

                      {zapis.NovaVrijednost != null && (
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                          Nova vrijednost: {zapis.NovaVrijednost}
                        </p>
                      )}

                      {zapis.Razlog && (
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                          Razlog: {zapis.Razlog}
                        </p>
                      )}

                      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                        Korisnik:{" "}
                        {zapis.Korisnici?.KorisnickoIme || "Nepoznato"}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500 dark:bg-slate-700/50 dark:text-slate-300">
                  Nema evidentirane historije izmjena.
                </p>
              )}
            </section>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default DetaljiArtiklaModal;


const escapeCsv = (value) => {
  const text = value == null ? "" : String(value);
  return `"${text.replaceAll('"', '""')}"`;
};

const downloadCsv = (rows, filename) => {
  const csv = "\uFEFF" + rows.map((row) => row.map(escapeCsv).join(";")).join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

export const izveziLagerExcel = (artikli) => {
  const podaci = artikli.map((artikal) => ({
    Artikal: artikal.Naziv,
    Kategorija: artikal.KategorijeZaliha?.Naziv || artikal.Kategorija || "—",
    Kolicina: artikal.Kolicina,
    "Jedinica mjere": artikal.JediniceMjere?.Oznaka || artikal.JedinicaMjere || "—",
    "Minimalna kolicina": artikal.MinimalnaKolicina,
    "Nabavna cijena (KM)": artikal.NabavnaCijena,
    "Vrijednost zaliha (KM)": artikal.Kolicina * artikal.NabavnaCijena,
  }));

  const ukupnaVrijednost = artikli.reduce(
    (ukupno, artikal) =>
      ukupno + artikal.Kolicina * artikal.NabavnaCijena,
    0,
  );

  const headers = Object.keys(podaci[0] || {
    Artikal: "", Kategorija: "", Kolicina: "", "Jedinica mjere": "",
    "Minimalna kolicina": "", "Nabavna cijena (KM)": "", "Vrijednost zaliha (KM)": "",
  });
  downloadCsv([
    headers,
    ...podaci.map((row) => headers.map((header) => row[header])),
    [],
    ["Ukupan broj artikala", artikli.length],
    ["Ukupna vrijednost lagera (KM)", ukupnaVrijednost],
  ], `DentaCore_Lager_Lista_${new Date().toISOString().slice(0, 10)}.csv`);
};

export const izveziNiskeZaliheExcel = (artikli) => {
  const niskeZalihe = artikli.filter((artikal) => {
    const kolicina = Number(artikal.Kolicina || 0);
    const minimum = Number(artikal.MinimalnaKolicina || 0);

    return kolicina > 0 && kolicina <= minimum;
  });

  const podaci = niskeZalihe.map((artikal) => ({
    Artikal: artikal.Naziv,
    Kategorija:
      artikal.KategorijeZaliha?.Naziv || artikal.Kategorija || "—",
    Kolicina: Number(artikal.Kolicina || 0),
    "Jedinica mjere":
      artikal.JediniceMjere?.Oznaka || artikal.JedinicaMjere || "—",
    "Minimalna kolicina": Number(artikal.MinimalnaKolicina || 0),
    "Nedostaje do minimuma":
      Number(artikal.MinimalnaKolicina || 0) -
      Number(artikal.Kolicina || 0),
    "Nabavna cijena (KM)": Number(artikal.NabavnaCijena || 0),
    "Vrijednost zaliha (KM)":
      Number(artikal.Kolicina || 0) *
      Number(artikal.NabavnaCijena || 0),
  }));

  const ukupnaVrijednost = niskeZalihe.reduce(
    (ukupno, artikal) =>
      ukupno +
      Number(artikal.Kolicina || 0) *
        Number(artikal.NabavnaCijena || 0),
    0,
  );

  const headers = Object.keys(podaci[0] || {
    Artikal: "", Kategorija: "", Kolicina: "", "Jedinica mjere": "",
    "Minimalna kolicina": "", "Nedostaje do minimuma": "",
    "Nabavna cijena (KM)": "", "Vrijednost zaliha (KM)": "",
  });
  downloadCsv([
    headers,
    ...podaci.map((row) => headers.map((header) => row[header])),
    [],
    ["Ukupan broj artikala s niskom zalihom", niskeZalihe.length],
    ["Ukupna vrijednost zaliha (KM)", ukupnaVrijednost],
  ], `DentaCore_Niske_Zalihe_${new Date().toISOString().slice(0, 10)}.csv`);
};

export const izveziArtikleBezZalihaExcel = (artikli) => {
  const artikliBezZaliha = artikli.filter(
    (artikal) => Number(artikal.Kolicina || 0) <= 0,
  );

  const podaci = artikliBezZaliha.map((artikal) => ({
    Artikal: artikal.Naziv,
    Kategorija:
      artikal.KategorijeZaliha?.Naziv || artikal.Kategorija || "—",
    "Jedinica mjere":
      artikal.JediniceMjere?.Oznaka || artikal.JedinicaMjere || "—",
    "Minimalna kolicina": Number(artikal.MinimalnaKolicina || 0),
    "Nabavna cijena (KM)": Number(artikal.NabavnaCijena || 0),
  }));

  const headers = Object.keys(podaci[0] || {
    Artikal: "", Kategorija: "", "Jedinica mjere": "",
    "Minimalna kolicina": "", "Nabavna cijena (KM)": "",
  });
  downloadCsv([
    headers,
    ...podaci.map((row) => headers.map((header) => row[header])),
    [],
    ["Ukupan broj artikala bez zaliha", artikliBezZaliha.length],
  ], `DentaCore_Artikli_Bez_Zaliha_${new Date().toISOString().slice(0, 10)}.csv`);
};
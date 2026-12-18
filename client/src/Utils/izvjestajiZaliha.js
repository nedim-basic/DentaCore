
import * as XLSX from "xlsx";

export const izveziLagerExcel = (artikli) => {
  const podaci = artikli.map((artikal) => ({
    Artikal: artikal.Naziv,
    Kategorija:
      artikal.KategorijeZaliha?.Naziv || artikal.Kategorija || "—",
    Kolicina: artikal.Kolicina,
    "Jedinica mjere":
      artikal.JediniceMjere?.Oznaka || artikal.JedinicaMjere || "—",
    "Minimalna kolicina": artikal.MinimalnaKolicina,
    "Nabavna cijena (KM)": artikal.NabavnaCijena,
    "Vrijednost zaliha (KM)":
      artikal.Kolicina * artikal.NabavnaCijena,
  }));

  const ukupnaVrijednost = artikli.reduce(
    (ukupno, artikal) =>
      ukupno + artikal.Kolicina * artikal.NabavnaCijena,
    0,
  );

  const radniList = XLSX.utils.json_to_sheet(podaci);

  XLSX.utils.sheet_add_aoa(
    radniList,
    [
      [],
      ["Ukupan broj artikala", artikli.length],
      ["Ukupna vrijednost lagera (KM)", ukupnaVrijednost],
    ],
    { origin: -1 },
  );

  radniList["!cols"] = [
    { wch: 30 },
    { wch: 22 },
    { wch: 14 },
    { wch: 18 },
    { wch: 20 },
    { wch: 22 },
    { wch: 25 },
  ];

  const radnaKnjiga = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(radnaKnjiga, radniList, "Lager lista");

  XLSX.writeFile(
    radnaKnjiga,
    `DentaCore_Lager_Lista_${new Date().toISOString().slice(0, 10)}.xlsx`,
  );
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

  const radniList = XLSX.utils.json_to_sheet(podaci);

  XLSX.utils.sheet_add_aoa(
    radniList,
    [
      [],
      ["Ukupan broj artikala s niskom zalihom", niskeZalihe.length],
      ["Ukupna vrijednost zaliha (KM)", ukupnaVrijednost],
    ],
    { origin: -1 },
  );

  radniList["!cols"] = [
    { wch: 30 },
    { wch: 22 },
    { wch: 14 },
    { wch: 18 },
    { wch: 20 },
    { wch: 23 },
    { wch: 22 },
    { wch: 25 },
  ];

  const radnaKnjiga = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    radnaKnjiga,
    radniList,
    "Niske zalihe",
  );

  XLSX.writeFile(
    radnaKnjiga,
    `DentaCore_Niske_Zalihe_${new Date().toISOString().slice(0, 10)}.xlsx`,
  );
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

  const radniList = XLSX.utils.json_to_sheet(podaci);

  XLSX.utils.sheet_add_aoa(
    radniList,
    [
      [],
      ["Ukupan broj artikala bez zaliha", artikliBezZaliha.length],
    ],
    { origin: -1 },
  );

  radniList["!cols"] = [
    { wch: 30 },
    { wch: 22 },
    { wch: 18 },
    { wch: 20 },
    { wch: 22 },
  ];

  const radnaKnjiga = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    radnaKnjiga,
    radniList,
    "Artikli bez zaliha",
  );

  XLSX.writeFile(
    radnaKnjiga,
    `DentaCore_Artikli_Bez_Zaliha_${new Date().toISOString().slice(0, 10)}.xlsx`,
  );
};
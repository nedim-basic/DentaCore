
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import regularFont from "./Fonts/Montserrat-Regular.ttf?inline";
import boldFont from "./Fonts/Montserrat-Bold.ttf?inline";

// --------------------------------------------------
// POMOĆNE FUNKCIJE
// --------------------------------------------------

const izvuciBase64 = (font) => {
  return font.split(",")[1].replace(/\s/g, "");
};

const formatirajBroj = (vrijednost) =>
  new Intl.NumberFormat("bs-BA", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(vrijednost || 0));

const formatirajDatum = () =>
  new Intl.DateTimeFormat("bs-BA", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());

const dohvatiKategoriju = (artikal) =>
  artikal.KategorijeZaliha?.Naziv || artikal.Kategorija || "—";

const dohvatiJedinicuMjere = (artikal) =>
  artikal.JediniceMjere?.Oznaka || artikal.JedinicaMjere || "—";

// --------------------------------------------------
// GLAVNA PDF FUNKCIJA
// --------------------------------------------------

const kreirajPDF = (naslov, nazivFajla, kolone, redovi, statistika) => {
  const doc = new jsPDF({
    orientation: "Portrait",
    unit: "mm",
    format: "a4",
  });

  // Registracija Montserrat fontova
  doc.addFileToVFS("Montserrat-Regular.ttf", izvuciBase64(regularFont));
  doc.addFont("Montserrat-Regular.ttf", "Montserrat", "normal");

  doc.addFileToVFS("Montserrat-Bold.ttf", izvuciBase64(boldFont));
  doc.addFont("Montserrat-Bold.ttf", "Montserrat", "bold");

  const sirinaStranice = doc.internal.pageSize.getWidth();
  const visinaStranice = doc.internal.pageSize.getHeight();

  // ------------------------------------------
  // ZAGLAVLJE
  // ------------------------------------------

  doc.setFont("Montserrat", "bold");
  doc.setFontSize(18);
  doc.setTextColor(37, 99, 235);
  doc.text("DentaCore Clinic", 14, 17);

  doc.setFont("Montserrat", "normal");
  doc.setFontSize(9);
  doc.setTextColor(100, 100, 100);
  doc.text("Zenica, Bosna i Hercegovina", 14, 23);

  doc.text(`Generisano: ${formatirajDatum()}`, sirinaStranice - 14, 18, {
    align: "right",
  });

  doc.setDrawColor(220, 225, 232);
  doc.setLineWidth(0.4);
  doc.line(14, 29, sirinaStranice - 14, 29);

  // ------------------------------------------
  // NASLOV IZVJEŠTAJA
  // ------------------------------------------

  doc.setFont("Montserrat", "bold");
  doc.setFontSize(15);
  doc.setTextColor(35, 45, 60);
  doc.text(naslov, 14, 39);

  doc.setDrawColor(220, 225, 232);
  doc.line(14, 43, sirinaStranice - 14, 43);

  // ------------------------------------------
  // TABELA
  // ------------------------------------------

  autoTable(doc, {
    startY: 49,
    head: [kolone],
    body: redovi,
    theme: "grid",

    styles: {
      font: "Montserrat",
      fontSize: 8,
      cellPadding: 3,
      overflow: "linebreak",
      textColor: [40, 40, 40],
    },

    headStyles: {
      font: "Montserrat",
      fontStyle: "bold",
      fillColor: [37, 99, 235],
      textColor: [255, 255, 255],
    },

    alternateRowStyles: {
      fillColor: [245, 247, 250],
    },

    margin: {
      left: 14,
      right: 14,
      bottom: 20,
    },

    didDrawPage: () => {
      const visina = doc.internal.pageSize.getHeight();

      doc.setFont("Montserrat", "normal");
      doc.setFontSize(8);
      doc.setTextColor(120, 120, 120);

      doc.text(
        `DentaCore Clinic | ${naslov}`,
        14,
        visina - 10,
      );
    },
  });

  // ------------------------------------------
  // STATISTIKA IZVJEŠTAJA
  // ------------------------------------------

  const sirinaBloka = sirinaStranice - 28;
  const visinaBloka = statistika.length * 9 + 12;

  let y = doc.lastAutoTable.finalY + 10;

  // Ako nema dovoljno prostora, statistiku prebaci na novu stranicu.
  if (y + visinaBloka > visinaStranice - 20) {
    doc.addPage();
    y = 20;
  }

  // Pozadina statističkog bloka
  doc.setFillColor(245, 247, 250);
  doc.setDrawColor(220, 225, 232);
  doc.setLineWidth(0.3);

  doc.roundedRect(
    14,
    y,
    sirinaBloka,
    visinaBloka,
    2,
    2,
    "FD",
  );

  // Naslov bloka
  doc.setFont("Montserrat", "bold");
  doc.setFontSize(10);
  doc.setTextColor(37, 99, 235);
  doc.text("STATISTIKA IZVJEŠTAJA", 19, y + 7);

  // Stavke statistike
  doc.setFont("Montserrat", "normal");
  doc.setFontSize(9);
  doc.setTextColor(45, 55, 70);

  statistika.forEach((stavka, index) => {
    doc.text(stavka, 19, y + 15 + index * 9);
  });

  // ------------------------------------------
  // NUMERACIJA STRANICA
  // ------------------------------------------

  const ukupanBrojStranica = doc.internal.getNumberOfPages();

  for (let i = 1; i <= ukupanBrojStranica; i++) {
    doc.setPage(i);

    const visina = doc.internal.pageSize.getHeight();

    doc.setFont("Montserrat", "normal");
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);

    doc.text(
      `Stranica ${i} od ${ukupanBrojStranica}`,
      sirinaStranice - 14,
      visina - 10,
      { align: "right" },
    );
  }

  // ------------------------------------------
  // PREUZIMANJE PDF-A
  // ------------------------------------------

  doc.save(nazivFajla);
};

// --------------------------------------------------
// LAGER LISTA
// --------------------------------------------------

export const izveziLagerPDF = (artikli) => {
  const podaci = artikli.map((artikal) => ({
    naziv: artikal.Naziv || "—",
    kategorija: dohvatiKategoriju(artikal),
    kolicina: Number(artikal.Kolicina || 0),
    jedinica: dohvatiJedinicuMjere(artikal),
    minimum: Number(artikal.MinimalnaKolicina || 0),
    cijena: Number(artikal.NabavnaCijena || 0),
  }));

  const ukupnaVrijednost = podaci.reduce(
    (ukupno, artikal) => ukupno + artikal.kolicina * artikal.cijena,
    0,
  );

  const redovi = podaci.map((artikal) => [
    artikal.naziv,
    artikal.kategorija,
    formatirajBroj(artikal.kolicina),
    artikal.jedinica,
    formatirajBroj(artikal.minimum),
    formatirajBroj(artikal.cijena),
    formatirajBroj(artikal.kolicina * artikal.cijena),
  ]);

  kreirajPDF(
    "Lager lista",
    `DentaCore_Lager_Lista_${new Date().toISOString().slice(0, 10)}.pdf`,
    [
      "Artikal",
      "Kategorija",
      "Količina",
      "Jedinica mjere",
      "Minimalna količina",
      "Nabavna cijena (KM)",
      "Vrijednost zaliha (KM)",
    ],
    redovi,
    [
      `Ukupan broj artikala: ${podaci.length}`,
      `Ukupna vrijednost lagera: ${formatirajBroj(ukupnaVrijednost)} KM`,
    ],
  );
};

// --------------------------------------------------
// NISKE ZALIHE
// --------------------------------------------------

export const izveziNiskeZalihePDF = (artikli) => {
  const niskeZalihe = artikli.filter((artikal) => {
    const kolicina = Number(artikal.Kolicina || 0);
    const minimum = Number(artikal.MinimalnaKolicina || 0);

    return kolicina > 0 && kolicina <= minimum;
  });

  const redovi = niskeZalihe.map((artikal) => {
    const kolicina = Number(artikal.Kolicina || 0);
    const minimum = Number(artikal.MinimalnaKolicina || 0);
    const cijena = Number(artikal.NabavnaCijena || 0);

    return [
      artikal.Naziv || "—",
      dohvatiKategoriju(artikal),
      formatirajBroj(kolicina),
      dohvatiJedinicuMjere(artikal),
      formatirajBroj(minimum),
      formatirajBroj(minimum - kolicina),
      formatirajBroj(cijena),
      formatirajBroj(kolicina * cijena),
    ];
  });

  const ukupnaVrijednost = niskeZalihe.reduce(
    (ukupno, artikal) =>
      ukupno +
      Number(artikal.Kolicina || 0) * Number(artikal.NabavnaCijena || 0),
    0,
  );

  kreirajPDF(
    "Artikli sa niskim zalihama",
    `DentaCore_Niske_Zalihe_${new Date().toISOString().slice(0, 10)}.pdf`,
    [
      "Artikal",
      "Kategorija",
      "Količina",
      "Jedinica mjere",
      "Minimalna količina",
      "Nedostaje do minimuma",
      "Nabavna cijena (KM)",
      "Vrijednost zaliha (KM)",
    ],
    redovi,
    [
      `Ukupan broj artikala sa niskom zalihom: ${niskeZalihe.length}`,
      `Ukupna vrijednost zaliha: ${formatirajBroj(ukupnaVrijednost)} KM`,
    ],
  );
};

// --------------------------------------------------
// ARTIKLI BEZ ZALIHA
// --------------------------------------------------

export const izveziArtikleBezZalihaPDF = (artikli) => {
  const artikliBezZaliha = artikli.filter(
    (artikal) => Number(artikal.Kolicina || 0) <= 0,
  );

  const redovi = artikliBezZaliha.map((artikal) => [
    artikal.Naziv || "—",
    dohvatiKategoriju(artikal),
    dohvatiJedinicuMjere(artikal),
    formatirajBroj(artikal.MinimalnaKolicina),
    formatirajBroj(artikal.NabavnaCijena),
  ]);

  const ukupnaNabavnaVrijednost = artikliBezZaliha.reduce(
    (ukupno, artikal) =>
      ukupno + Number(artikal.NabavnaCijena || 0),
    0,
  );

  kreirajPDF(
    "Artikli bez zaliha",
    `DentaCore_Artikli_Bez_Zaliha_${new Date().toISOString().slice(0, 10)}.pdf`,
    [
      "Artikal",
      "Kategorija",
      "Jedinica mjere",
      "Minimalna količina",
      "Nabavna cijena (KM)",
    ],
    redovi,
    [
      `Ukupan broj artikala bez zaliha: ${artikliBezZaliha.length}`,
      `Ukupna nabavna vrijednost artikala: ${formatirajBroj(ukupnaNabavnaVrijednost)} KM`,
    ],
  );
};

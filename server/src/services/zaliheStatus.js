const izracunajStatusZalihe = (kolicina, minimum) => {
  if (kolicina === 0) {
    return "Nema zaliha";
  }

  if (kolicina <= minimum) {
    return "Niska zaliha";
  }

  return "Dostupno";
};

export default izracunajStatusZalihe;

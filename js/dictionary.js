const Dictionary = (() => {
  const FALLBACK = 'AI AN AS AU CE DE DO DU EN ET EU IL JE LA LE MA ME MI NE NI ON OR OS OU RE SA SE SI TA TE TU UN US VA VU AIR AMI ANE ART BAL BAS BEC BLE BOL BUS CAR CLE COQ COU CRI DOS EAU FEE FER FEU FIL GAZ ILE JEU LAC LIT LOI MAI MAL MER MUR NEZ NID NOM OIE OUI PAIN PAS PIE PIN POT RAT RIZ ROI RUE SAC SEL SOL SUD TAS THE TOIT VIE VIN AMIE ANGE BAIN BEAU BOIS BRAS CAFE CHAT CIEL CLOU COQ DAME DENT LAIT LAMPE LION LUNE MAIN MARE MERE MIEL NOIX PERE PONT PORT ROBE ROSE SOIR TOUR VENT VILLE ARBRE CHIEN FLEUR LIVRE MAISON PLAGE POMME TABLE TARTE TERRE JARDIN SOLEIL'.split(' ');
  let set = new Set(), sorted = [], common = null;
  function use(words) { sorted = [...new Set(words)].sort(); set = new Set(sorted); }
  return {
    async load() {
      try {
        const r = await fetch('./mots_fr.txt');
        if (!r.ok) throw new Error(r.status);
        use((await r.text()).split(/\r?\n/).filter(Boolean));
        try {
          const c = await fetch('./mots_ordi.txt');
          if (c.ok) common = new Set((await c.text()).split(/\r?\n/).filter(Boolean));
        } catch {}
        return true;
      } catch { use(FALLBACK); return false; }
    },
    has: w => set.has(w),
    // Vocabulaire de l'ordinateur : mots courants uniquement
    isCommon: w => set.has(w) && (!common || common.has(w)),
    // Recherche dichotomique : existe-t-il un mot commençant par p ?
    hasPrefix(p) {
      let a = 0, b = sorted.length;
      while (a < b) { const m = (a + b) >> 1; if (sorted[m] < p) a = m + 1; else b = m; }
      return a < sorted.length && sorted[a].startsWith(p);
    }
  };
})();

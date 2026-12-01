// Reduced-order CVD models for The Reaction Room.
// Symbols follow the Thin Film Processing lectures: J_d, J_r, J_ss, C_g, C_s,
// h_δ, k_r, k_ss, p_g, N and v. Internal units are SI.

export const CVD_KB = 1.380649e-23;
export const CVD_KB_EV = 8.617333262e-5;
const cvdAtm = 101325;
const cvdTorr = 133.322;
const cvdAvogadro = 6.02214076e23;
const cvdAmu = 1.66053907e-27;
export const cvdKelvin = (celsius) => celsius + 273.15;
const cvdClamp = (x, a, b) => Math.min(b, Math.max(a, x));

export const CVD_SOURCES = {
  lecture: { label: 'Klupp Taylor · Thin Film Processing lectures, CVD 1 and 2 (WS 2025/26)' },
  eesemi: { label: 'eesemi.com · Polysilicon deposition', href: 'https://eesemi.com/polysilicon-deposition.htm' },
  ualberta: { label: 'University of Alberta nanoFAB · LPCVD stoichiometric nitride', href: 'https://confluence.nanofab.ualberta.ca/display/EQ/LPCVD+stoichiometric+nitride' },
  cornell: { label: 'Cornell CNF · B4 nitride furnace recipes', href: 'https://www.cnfusers.cornell.edu/sites/default/files/Equipment-Resources/B4_NitrideFurnaceInstructions.pdf' },
  epfl: { label: 'Musard · LPCVD silicon nitride at EPFL CMi (2016)', href: 'https://infoscience.epfl.ch/record/221120/files/2015_fall_Semester_Musard_Hugo.pdf' },
  smietana: { label: 'Śmietana et al. · RF PECVD silicon nitride (2014)', href: 'https://doi.org/10.3390/ma7021249' },
  kim2018: { label: 'Kim et al. · TiC by low-frequency PECVD (2018)', href: 'https://doi.org/10.1007/s11814-017-0243-6' },
  schropp: { label: 'Schropp · Silicon by hot-wire CVD (2004)', href: 'https://doi.org/10.1016/j.tsf.2003.10.126' },
  rogers: { label: 'Rogers · Hg-sensitised photo-CVD of oxides, US 4,753,818', href: 'https://patents.google.com/patent/US4753818' },
  nistTmga: { label: 'NIST · Trimethylgallium vapour pressure', href: 'https://www.nist.gov/pml/sensor-science/fluid-metrology/database-thermophysical-properties-gases-used-semiconductor/index' },
  pristovsek: { label: 'Pristovsek, Zorn and Weyers · GaAs MOVPE with TMGa (2004)', href: 'https://doi.org/10.1016/j.jcrysgro.2003.10.044' },
  michau: { label: 'Michau et al. · DLI-CVD of chromium carbide (2018)', href: 'https://doi.org/10.3390/coatings8060220' },
  powell: { label: 'Powell et al. · SnO₂:P by AACVD (2018)', href: 'https://doi.org/10.1039/c8sc02152j' },
  lang: { label: 'Lang · Ultrasonic atomisation of liquids (1962)', href: 'https://doi.org/10.1121/1.1909020' },
  puurunen: { label: 'Puurunen · Surface chemistry of ALD, TMA/H₂O (2005)', href: 'https://doi.org/10.1063/1.1940727' },
  kim2022: { label: 'Kim et al. · Low-temperature Al₂O₃ ALD (2022)', href: 'https://doi.org/10.1038/s41598-022-09054-7' },
  groner: { label: 'Groner et al. · Low-temperature Al₂O₃ ALD (2004)', href: 'https://doi.org/10.1021/cm0304546' },
};

// ---------------------------------------------------------------------------
// Techniques and methods

export const CVD_TECHNIQUES = {
  thermal: { label: 'Thermal CVD', methods: ['apcvd', 'lpcvd'] },
  stimulated: { label: 'Stimulated CVD', methods: ['pecvd', 'hwcvd', 'photo'] },
  delivery: { label: 'Precursor delivery', methods: ['bubbler', 'dli', 'aacvd'] },
  ald: { label: 'ALD', methods: ['ald'] },
};

export const CVD_METHODS = {
  apcvd: {
    family: 'thermal', label: 'APCVD', title: 'Atmospheric pressure CVD',
    summary: 'Gases flow over a heated susceptor at atmospheric pressure. Transport across the boundary layer competes with the surface reaction.',
    hardware: 'Cold-wall horizontal reactor. An RF coil heats the graphite susceptor.',
    recipes: ['siEpi'], profile: 'susceptor',
  },
  lpcvd: {
    family: 'thermal', label: 'LPCVD', title: 'Low pressure CVD',
    summary: 'Reduced total pressure speeds up transport across the boundary layer. Growth becomes reaction controlled, so temperature uniformity matters most.',
    hardware: 'Hot-wall tube furnace with three heater zones, or a cold-wall single-wafer chamber.',
    recipes: ['polySi', 'nitride'], profile: 'tube',
  },
  pecvd: {
    family: 'stimulated', label: 'PECVD', title: 'Plasma-enhanced CVD',
    summary: 'Electrons in a plasma break up the precursor molecules, so the film grows at a much lower substrate temperature than in thermal CVD.',
    hardware: 'Parallel-plate reactor. The upper electrode is a gas showerhead.',
    recipes: ['pecvdSiN', 'pecvdTiC'], profile: null,
  },
  hwcvd: {
    family: 'stimulated', label: 'Hot-wire CVD', title: 'Hot-wire CVD',
    summary: 'A very hot filament dissociates silane. The substrate stays cool, and most of the gas ends up in the film.',
    hardware: 'Filaments between the gas showerhead and a separately heated substrate.',
    recipes: ['hwSi'], profile: null,
  },
  photo: {
    family: 'stimulated', label: 'Photo-assisted CVD', title: 'Photo-assisted CVD',
    summary: 'Ultraviolet light supplies the activation energy. In mercury-sensitised CVD, excited Hg atoms pass their energy to the reactant gases.',
    hardware: 'Low-pressure mercury lamp above a quartz window. Hg vapour is added to the gas feed.',
    recipes: ['photoSiO2'], profile: null,
  },
  bubbler: {
    family: 'delivery', label: 'Bubbler (MOCVD)', title: 'Bubbler delivery for MOCVD',
    summary: 'A carrier gas bubbles through a liquid metal-organic precursor and leaves saturated with its vapour. Bubbler temperature and carrier flow set the precursor supply.',
    hardware: 'Thermostatted TMGa bubbler, heated delivery line and a horizontal cold-wall reactor.',
    recipes: ['gaas'], profile: null,
  },
  dli: {
    family: 'delivery', label: 'DLICVD', title: 'Direct liquid injection CVD',
    summary: 'A pulsed injector sprays a precursor solution into a vaporiser. Injection frequency and opening time meter the precursor.',
    hardware: 'Pulsed liquid injector, flash vaporiser and hot-wall tube reactor.',
    recipes: ['crc'], profile: 'tube',
  },
  aacvd: {
    family: 'delivery', label: 'AACVD', title: 'Aerosol-assisted CVD',
    summary: 'An ultrasonic nebuliser turns a precursor solution into a mist. A carrier gas takes the droplets to the hot substrate.',
    hardware: 'Piezoelectric nebuliser, cold-wall reactor with a carbon block heater, top plate 8 mm above the substrate.',
    recipes: ['sno2'], profile: null,
  },
  ald: {
    family: 'ald', label: 'Thermal ALD', title: 'Atomic layer deposition',
    summary: 'Two precursors are pulsed in turn and separated by purges. Each self-limiting surface reaction adds a fixed amount per cycle.',
    hardware: 'Cross-flow ALD chamber with fast valves, N₂ purge and a heated chuck.',
    recipes: ['al2o3'], profile: null,
  },
};

// ---------------------------------------------------------------------------
// Recipes. "anchor" values are published process points. Values marked
// illustrative fill gaps where the source gives a trend only.

export const CVD_RECIPES = {
  siEpi: {
    method: 'apcvd', label: 'Si from SiH₄ in H₂', film: 'Silicon', formula: 'Si',
    reaction: 'SiH₄ (g) → Si (s) + 2 H₂ (g)',
    precursor: 'SiH₄', precursorMass: 32.12, carrier: 'H₂',
    N: 4.99e28, nLabel: 'Si atoms',
    k0: 1e5, Ea: 1.9, // m/s and eV, lecture exercise
    hRef: 0.10, hRefK: 1178.15, hRefFlow: 10, // h_δ = 10 cm/s at 905 °C, 1 atm, 10 slm
    substrates: { si: 'Si (100) wafer', oxide: 'SiO₂ on Si' },
    defaults: { T: 1000, p: 1013, x: 0.2, flow: 10, tilt: 0, substrate: 'si' },
    sources: ['lecture'],
    optics: null,
  },
  polySi: {
    method: 'lpcvd', label: 'Polysilicon from SiH₄', film: 'Silicon', formula: 'Si',
    reaction: 'SiH₄ (g) → Si (s) + 2 H₂ (g)',
    precursor: 'SiH₄', precursorMass: 32.12, carrier: 'none (100 % SiH₄)',
    N: 4.99e28, nLabel: 'Si atoms', Ea: 1.7,
    anchor: { T: 620, pg: 40, v: 15 }, // °C, Pa, nm/min (eesemi: 580–650 °C, 25–130 Pa, 10–20 nm/min)
    substrates: { oxide: 'SiO₂ on Si' },
    defaults: { T: 620, p: 0.40, flowA: 150, flowB: 0, wafers: 100, ramp: 0, reactor: 'hot', substrate: 'oxide' },
    sources: ['eesemi', 'lecture'], optics: 'Polysilicon',
  },
  nitride: {
    method: 'lpcvd', label: 'Si₃N₄ from SiH₂Cl₂ + NH₃', film: 'Silicon nitride', formula: 'SiNₓ',
    reaction: '3 SiH₂Cl₂ (g) + 4 NH₃ (g) → Si₃N₄ (s) + 6 HCl (g) + 6 H₂ (g)',
    precursor: 'SiH₂Cl₂ (DCS)', precursorMass: 101.0, second: 'NH₃', carrier: 'none',
    N: 4.0e28, nLabel: 'Si atoms (3.1 g cm⁻³ Si₃N₄)',
    substrates: { si: 'Si (100) wafer' },
    defaults: { T: 776, p: 0.267, flowA: 30, flowB: 180, wafers: 100, ramp: 0, reactor: 'hot', substrate: 'si' },
    sources: ['epfl', 'ualberta', 'cornell'], optics: 'Silicon nitride',
  },
  pecvdSiN: {
    method: 'pecvd', label: 'SiNₓ:H from SiH₄ + NH₃', film: 'Silicon nitride', formula: 'SiNₓ:H',
    reaction: 'SiH₄ + NH₃ → SiNₓ:H (s) + H₂ (plasma)',
    precursor: 'SiH₄', precursorMass: 32.12, second: 'NH₃', excitation: '13.56 MHz RF',
    N: 4.0e28, nLabel: 'Si atoms',
    anchor: { T: 340, p: 1.2, power: 50, flowA: 150, flowB: 50, v: 12.3 }, // 10.2–14.5 nm/min
    substrates: { si: 'Si (100) wafer' },
    defaults: { T: 340, p: 1.2, power: 50, flowA: 150, flowB: 50, substrate: 'si' },
    thermal: { Ea: 1.45, label: 'LPCVD nitride' },
    sources: ['smietana', 'lecture'], optics: 'Silicon nitride',
  },
  pecvdTiC: {
    method: 'pecvd', label: 'TiC from TiCl₄ + CH₄ + H₂', film: 'Titanium carbide', formula: 'TiC',
    reaction: 'TiCl₄ (g) + CH₄ (g) → TiC (s) + 4 HCl (g)',
    precursor: 'TiCl₄', precursorMass: 189.7, second: 'CH₄', excitation: '60 Hz low frequency',
    N: 4.93e28, nLabel: 'Ti atoms (4.93 g cm⁻³)', Ea: 1.1, transitionC: 450,
    illustrativeRate: 6, // nm/min at 450 °C, illustrative scale
    substrates: { si: 'Si (100) wafer', glass: 'Float glass' },
    defaults: { T: 450, p: 1.3, power: 100, flowA: 5, flowB: 20, substrate: 'si' },
    gibbs: { a: 286, b: 0.23 }, // ΔG = 286 − 0.23 T kJ/mol, lecture
    sources: ['kim2018', 'lecture'], optics: null,
  },
  hwSi: {
    method: 'hwcvd', label: 'Si from SiH₄ (+ H₂)', film: 'Silicon', formula: 'Si:H',
    reaction: 'SiH₄ → Si + 4 H (on the filament), radicals → Si:H film',
    precursor: 'SiH₄', precursorMass: 32.12,
    N: 4.99e28, nLabel: 'Si atoms',
    substrates: { glass: 'Glass', si: 'Si (100) wafer' },
    presets: {
      amorphous: { label: 'a-Si:H (Ta)', wire: 'Ta', Tw: 1700, d: 50, T: 250, R: 0, p: 0.02, v: 10 },
      micro: { label: 'µc-Si:H (Ta)', wire: 'Ta', Tw: 1750, d: 40, T: 250, R: 14, p: 0.05, v: 2.4 },
      poly: { label: 'poly-Si:H (W)', wire: 'W', Tw: 1800, d: 40, T: 500, R: 15, p: 0.1, v: 5 },
    },
    defaults: { preset: 'amorphous', wire: 'Ta', Tw: 1700, d: 50, T: 250, R: 0, p: 0.02, substrate: 'glass' },
    sources: ['schropp', 'lecture'], optics: 'Amorphous silicon',
  },
  photoSiO2: {
    method: 'photo', label: 'SiO₂ from SiH₄ + N₂O', film: 'Silicon dioxide', formula: 'SiO₂',
    reaction: 'Hg + hν (253.7 nm) → Hg*;  Hg* + N₂O → Hg + N₂ + O;  SiH₄ + O → SiO₂ + …',
    precursor: 'SiH₄', precursorMass: 32.12, second: 'N₂O',
    N: 2.2e28, nLabel: 'Si atoms (2.2 g cm⁻³ SiO₂)',
    anchor: { vMin: 15, vMax: 40 }, // nm/min, Rogers
    substrates: { si: 'Si (100) wafer', poly: 'Polycarbonate' },
    defaults: { T: 150, p: 3, lamp: 100, flowA: 2, flowB: 180, substrate: 'si' },
    sources: ['rogers', 'lecture'], optics: 'Silica',
  },
  gaas: {
    method: 'bubbler', label: 'GaAs from TMGa + AsH₃', film: 'Gallium arsenide', formula: 'GaAs',
    reaction: 'Ga(CH₃)₃ (g) + AsH₃ (g) → GaAs (s) + 3 CH₄ (g)',
    precursor: 'TMGa', precursorMass: 114.83, second: 'AsH₃', carrier: 'H₂',
    N: 2.21e28, nLabel: 'Ga atoms',
    anchor: { T: 600, pg: 0.75, v: 670 / 60 }, // 0.75 Pa TMGa → 670 nm/h at 600 °C
    Ea: 1.0, transitionC: 520, // illustrative kinetic regime
    substrates: { gaas: 'GaAs (001) wafer' },
    defaults: { T: 650, p: 150, bubblerT: -10, carrier: 11, bubblerP: 1000, total: 11, line: 30, arsine: 120, substrate: 'gaas' },
    sources: ['nistTmga', 'pristovsek', 'lecture'], optics: null,
  },
  crc: {
    method: 'dli', label: 'CrCₓ from Cr(C₆H₆)₂ in toluene', film: 'Chromium carbide', formula: 'CrCₓ',
    reaction: 'Cr(C₆H₆)₂ (g) → CrCₓ (s) + hydrocarbons (g)',
    precursor: 'Cr(C₆H₆)₂ (BBC)', precursorMass: 208.2, solvent: 'toluene', carrier: 'N₂',
    N: 5.3e28, nLabel: 'Cr atoms (amorphous Cr:C ≈ 2:1)',
    EaOverR: 11700, // K, gas-phase decomposition step in the source model
    illustrativeRate: 1.6 / 60 * 1000, // nm/min at 450 °C, 70 mbar, 0.8 sccm BBC (illustrative scale)
    substrates: { steel: 'Stainless steel', si: 'Si (100) wafer' },
    defaults: { T: 450, p: 70, freq: 10, open: 2, conc: 0.36, n2: 500, vaporiser: 180, substrate: 'steel' },
    sources: ['michau', 'lecture'], optics: null,
  },
  sno2: {
    method: 'aacvd', label: 'SnO₂:P from BuSnCl₃ + OP(OEt)₃', film: 'Tin oxide', formula: 'SnO₂:P',
    reaction: 'n-BuSnCl₃ + O₂ (air) → SnO₂ (s) + by-products; OP(OEt)₃ supplies P',
    precursor: 'n-BuSnCl₃ in methanol', solvent: 'methanol', carrier: 'compressed air',
    N: 2.78e28, nLabel: 'Sn atoms (6.95 g cm⁻³)',
    anchor: { T: 550, conc: 0.055, flow: 1.0, v: 400 / 35 }, // 0.40 µm in 30–40 min
    Ea: 0.5, // illustrative outside the published 550 °C point
    substrates: { glass: 'Float glass with SiO₂ barrier' },
    defaults: { T: 550, conc: 0.055, flow: 1.0, freq: 1.6, doping: '0.5', substrate: 'glass' },
    sources: ['powell', 'lang', 'lecture'], optics: 'Tin oxide',
  },
  al2o3: {
    method: 'ald', label: 'Al₂O₃ from TMA + H₂O', film: 'Aluminium oxide', formula: 'Al₂O₃',
    reaction: 'A: ‖–OH + Al(CH₃)₃ → ‖–O–Al(CH₃)₂ + CH₄   B: ‖–Al–CH₃ + H₂O → ‖–Al–OH + CH₄',
    precursor: 'TMA', precursorMass: 72.09, second: 'H₂O',
    N: 3.54e28, nLabel: 'Al atoms (3.0 g cm⁻³ amorphous)',
    substrates: { si: 'Si (100) wafer', poly: 'Polycarbonate' },
    defaults: { T: 200, pulseA: 1, purgeA: 20, pulseB: 1, purgeB: 20, cycles: 200, substrate: 'si' },
    sources: ['kim2022', 'puurunen', 'groner', 'lecture'], optics: 'Amorphous alumina',
  },
};

// ---------------------------------------------------------------------------
// Lecture 2-step model

// h_δ = D/δ ∝ T^3/2 / p. δ shrinks as the inlet flow rises (∝ flow^-1/2).
export function cvdMassTransfer(recipe, kelvin, pMbar, flowSlm = recipe.hRefFlow ?? 10) {
  const hRef = recipe.hRef ?? 0.10;
  const tRef = recipe.hRefK ?? 1178.15;
  const fRef = recipe.hRefFlow ?? 10;
  return hRef * (kelvin / tRef) ** 1.5 * (1013.25 / pMbar) * Math.sqrt(flowSlm / fRef);
}

export function cvdReactionRate(k0, EaEv, kelvin) {
  return k0 * Math.exp(-EaEv / (CVD_KB_EV * kelvin));
}

// Steady-state flux and growth velocity from the lecture:
// J_ss = h_δ k_r /(h_δ + k_r) C_g,  v = J_ss / N,  C_g = p_g / kT,  C_s = h_δ C_g /(h_δ + k_r)
export function cvdTwoStep({ h, kr, pg, kelvin, N }) {
  const Cg = pg / (CVD_KB * kelvin);
  const kss = h * kr / (h + kr);
  const Jss = kss * Cg;
  const Cs = h * Cg / (h + kr);
  return { Cg, Cs, kss, Jss, Jd: Jss, Jr: Jss, v: Jss / N, ratio: kr / h };
}

export function cvdRegime(ratio) {
  if (ratio > 5) return { key: 'transport', label: 'Transport controlled', short: 'Transport' };
  if (ratio < .2) return { key: 'reaction', label: 'Reaction controlled', short: 'Reaction' };
  return { key: 'mixed', label: 'Mixed control', short: 'Mixed' };
}

// Mean molecular speed and reactive sticking s = 4 k_r / v̄ (J_r = k_r C_s = s C_s v̄/4).
export function cvdMeanSpeed(massAmu, kelvin) {
  return Math.sqrt(8 * CVD_KB * kelvin / (Math.PI * massAmu * cvdAmu));
}

// Step coverage of a long trench by Knudsen diffusion with reactive sticking s.
// φ = AR √(3s/(2 − s)); bottom/top thickness ≈ 1/cosh φ.
export function cvdConformality(sticking, aspectRatio) {
  const s = cvdClamp(sticking, 0, 1);
  const phi = aspectRatio * Math.sqrt(3 * s / (2 - s));
  return 1 / Math.cosh(phi);
}

// Profile of conformal film thickness down a trench wall (0 = top, 1 = bottom).
export function cvdTrenchProfile(sticking, aspectRatio, points = 21) {
  const s = cvdClamp(sticking, 0, 1);
  const phi = aspectRatio * Math.sqrt(3 * s / (2 - s));
  return Array.from({ length: points }, (_, i) => {
    const z = i / (points - 1);
    return Math.cosh(phi * (1 - z)) / Math.cosh(phi);
  });
}

// ---------------------------------------------------------------------------
// Supporting data

// EPFL CMi LPCVD nitride at 776 °C, 200 mTorr, 210 sccm (Musard 2016, Tables 2–3).
const cvdNitrideRates = [[1 / 6, 2.7], [1, 4.4], [4, 3.5], [5, 3.3], [6, 3.1]];
export function cvdNitrideRateAt776(ratio) {
  const x = cvdClamp(ratio, 1 / 6, 6);
  for (let i = 1; i < cvdNitrideRates.length; i++) {
    const [x0, v0] = cvdNitrideRates[i - 1], [x1, v1] = cvdNitrideRates[i];
    if (x <= x1) {
      const f = (Math.log(x) - Math.log(x0)) / (Math.log(x1) - Math.log(x0));
      return v0 + f * (v1 - v0);
    }
  }
  return cvdNitrideRates.at(-1)[1];
}
// Ea from the EPFL temperature pairs: 1.45 eV at 1:6, 1.07 eV at 4:1.
export function cvdNitrideEa(ratio) {
  const f = cvdClamp((Math.log(cvdClamp(ratio, 1 / 6, 4)) - Math.log(1 / 6)) / (Math.log(4) - Math.log(1 / 6)), 0, 1);
  return 1.45 + f * (1.07 - 1.45);
}
export function cvdNitrideProperties(ratio, celsius) {
  const x = cvdClamp(ratio, 1 / 6, 6);
  const stress = 10.204 * x * x - 184.79 * x + 1143.1 - 6.6 * (celsius - 776);
  return {
    n: 0.0256 * x + 1.9906,
    stress: Math.max(0, stress),
    siN: 0.0339 * x + 0.8339,
  };
}

// NIST tabulated vapour pressure of TMGa, kPa (Sackman and Long via NIST).
const cvdTmgaVp = [[240, .99], [250, 2.04], [260, 3.93], [270, 7.15], [280, 12.37], [290, 20.45], [300, 32.48], [310, 49.75], [320, 73.76]];
export function cvdTmgaVapourPressure(kelvin) {
  const t = cvdClamp(kelvin, 240, 320);
  for (let i = 1; i < cvdTmgaVp.length; i++) {
    const [t0, p0] = cvdTmgaVp[i - 1], [t1, p1] = cvdTmgaVp[i];
    if (t <= t1) {
      const f = (1 / t - 1 / t0) / (1 / t1 - 1 / t0);
      return 1000 * Math.exp(Math.log(p0) + f * (Math.log(p1) - Math.log(p0))); // Pa
    }
  }
  return 1000 * cvdTmgaVp.at(-1)[1];
}
// Molar flow picked up by the carrier: F_p = F_c p_v /(p_bubbler − p_v).
export function cvdBubblerPickup(carrierSccm, vapourPa, bubblerPa) {
  if (vapourPa >= bubblerPa) return Infinity;
  return carrierSccm * vapourPa / (bubblerPa - vapourPa);
}

// Lang (1962): droplet median diameter d = 0.34 (8πγ / ρf²)^(1/3).
export function cvdLangDiameter(gamma, density, frequencyHz) {
  return 0.34 * Math.cbrt(8 * Math.PI * gamma / (density * frequencyHz ** 2));
}

// Powell et al. (2018) Table 2, SnO₂:P on float glass, 0.40 µm, 550 °C.
export const CVD_SNO2_DOPING = {
  '0': { label: 'Undoped', rho: null, Rs: null, n: null, mu: null, T550: 80.9, Tvis: 80.8 },
  '0.1': { label: '0.1 mol% P', rho: 3.48e-3, Rs: 87.1, n: 0.80e20, mu: 22.5, T550: 81.6, Tvis: 82.2 },
  '0.25': { label: '0.25 mol% P', rho: 1.00e-3, Rs: 25.0, n: 2.23e20, mu: 27.6, T550: 84.5, Tvis: 83.8 },
  '0.5': { label: '0.5 mol% P', rho: 0.73e-3, Rs: 18.2, n: 2.44e20, mu: 35.2, T550: 76.7, Tvis: 79.3 },
  '1': { label: '1.0 mol% P', rho: 1.08e-3, Rs: 27.0, n: 1.70e20, mu: 34.1, T550: 82.8, Tvis: 82.4 },
  '1.5': { label: '1.5 mol% P', rho: 1.31e-3, Rs: 32.7, n: 2.73e20, mu: 17.8, T550: 74.0, Tvis: 73.4 },
  '5': { label: '5.0 mol% P', rho: 0.96e-3, Rs: 24.0, n: 2.76e20, mu: 23.6, T550: 76.0, Tvis: 74.4 },
  '7.5': { label: '7.5 mol% P', rho: null, Rs: null, n: null, mu: null, T550: 76.1, Tvis: 72.6 },
};

// ALD growth per cycle of Al₂O₃ (nm) in the window: 0.09 nm at 80 °C, 0.11 nm at ≥150 °C
// (Kim et al. 2022), about 0.09 nm at 300 °C (Puurunen 2005).
const cvdAldGpc = [[30, .08], [80, .09], [150, .11], [250, .11], [300, .09], [350, .08]];
export function cvdAldWindowGpc(celsius) {
  const t = cvdClamp(celsius, cvdAldGpc[0][0], cvdAldGpc.at(-1)[0]);
  for (let i = 1; i < cvdAldGpc.length; i++) {
    const [t0, g0] = cvdAldGpc[i - 1], [t1, g1] = cvdAldGpc[i];
    if (t <= t1) return g0 + (t - t0) / (t1 - t0) * (g1 - g0);
  }
  return cvdAldGpc.at(-1)[1];
}
// Purge needed to remove physisorbed water rises at low temperature (illustrative,
// 40 s at 80 °C as used by Kim et al., 5 s at 200 °C).
export function cvdAldPurgeNeeded(celsius) {
  return 5 * Math.exp(2892 * (1 / cvdKelvin(celsius) - 1 / 473.15));
}
// Exposure for a hole of aspect ratio a scales as 1 + 19a/4 + 3a²/2 (Gordon et al. 2003).
export function cvdAldExposureFactor(aspectRatio) {
  return 1 + 19 * aspectRatio / 4 + 1.5 * aspectRatio ** 2;
}

// HWCVD filament dissociation efficiency (illustrative logistic, half at 1500 °C).
export function cvdFilamentEfficiency(celsius) {
  return 1 / (1 + Math.exp(-(celsius - 1500) / 100));
}

// ---------------------------------------------------------------------------
// Settings

export function cvdNewSettings(recipeId, substrate) {
  const recipe = CVD_RECIPES[recipeId];
  const settings = { recipe: recipeId, aspect: 2, ...structuredClone(recipe.defaults) };
  if (substrate && recipe.substrates[substrate]) settings.substrate = substrate;
  return settings;
}

// Slider definitions per method. Each entry: [key, label, symbol, unit, min, max, step].
export function cvdControls(recipeId, settings) {
  const recipe = CVD_RECIPES[recipeId];
  const method = recipe.method;
  const T = (min, max, step = 5) => ['T', 'Substrate temperature', 'T<sub>s</sub>', '°C', min, max, step];
  switch (method) {
    case 'apcvd': return [
      T(600, 1300, 5),
      ['x', 'SiH₄ in H₂', 'x', '%', 0.05, 2, 0.05],
      ['flow', 'Total flow', 'Q', 'slm', 2, 40, 1],
    ];
    case 'lpcvd': return recipeId === 'polySi' ? [
      T(540, 700, 2),
      ['p', 'Total pressure', 'p', 'mbar', 0.13, 1.33, 0.01],
      ['flowA', 'SiH₄ flow', 'F', 'sccm', 50, 400, 10],
      ...(settings.reactor === 'hot' ? [['wafers', 'Wafers in load', 'n', '', 25, 150, 5], ['ramp', 'Zone ramp', 'ΔT', 'K', 0, 30, 1]] : []),
    ] : [
      T(700, 850, 2),
      ['p', 'Total pressure', 'p', 'mbar', 0.13, 0.67, 0.01],
      ['flowA', 'SiH₂Cl₂ flow', 'F<sub>DCS</sub>', 'sccm', 20, 200, 5],
      ['flowB', 'NH₃ flow', 'F<sub>NH₃</sub>', 'sccm', 25, 250, 5],
      ...(settings.reactor === 'hot' ? [['wafers', 'Wafers in load', 'n', '', 25, 150, 5], ['ramp', 'Zone ramp', 'ΔT', 'K', 0, 30, 1]] : []),
    ];
    case 'pecvd': return recipeId === 'pecvdSiN' ? [
      T(100, 400, 5),
      ['power', 'RF power', 'P', 'W', 10, 150, 5],
      ['p', 'Pressure', 'p', 'mbar', 0.5, 2.5, 0.05],
      ['flowA', 'SiH₄ flow', 'F<sub>SiH₄</sub>', 'sccm', 50, 500, 10],
      ['flowB', 'NH₃ flow', 'F<sub>NH₃</sub>', 'sccm', 10, 100, 5],
    ] : [
      T(300, 650, 5),
      ['power', 'Plasma power', 'P', 'W', 20, 200, 5],
      ['p', 'Pressure', 'p', 'mbar', 0.5, 5, 0.1],
      ['flowA', 'TiCl₄ flow', 'F<sub>TiCl₄</sub>', 'sccm', 1, 15, 0.5],
      ['flowB', 'CH₄ flow', 'F<sub>CH₄</sub>', 'sccm', 5, 60, 1],
    ];
    case 'hwcvd': return [
      ['Tw', 'Filament temperature', 'T<sub>f</sub>', '°C', 1300, 2100, 10],
      ['d', 'Filament–substrate distance', 'd', 'mm', 25, 80, 1],
      T(150, 550, 5),
      ['R', 'H₂ dilution H₂/SiH₄', 'R', '', 0, 30, 1],
      ['p', 'Pressure', 'p', 'mbar', 0.01, 0.25, 0.005],
    ];
    case 'photo': return [
      T(25, 350, 5),
      ['lamp', 'Lamp intensity', 'I', '%', 0, 100, 5],
      ['p', 'Pressure', 'p', 'mbar', 1, 10, 0.5],
      ['flowA', 'SiH₄ flow', 'F<sub>SiH₄</sub>', 'sccm', 0.5, 10, 0.5],
      ['flowB', 'N₂O flow', 'F<sub>N₂O</sub>', 'sccm', 50, 300, 10],
    ];
    case 'bubbler': return [
      T(450, 800, 5),
      ['bubblerT', 'Bubbler temperature', 'T<sub>b</sub>', '°C', -20, 20, 1],
      ['carrier', 'H₂ through bubbler', 'F<sub>c</sub>', 'sccm', 1, 50, 1],
      ['bubblerP', 'Bubbler pressure', 'p<sub>b</sub>', 'mbar', 500, 2000, 50],
      ['line', 'Line temperature', 'T<sub>line</sub>', '°C', -20, 60, 1],
      ['arsine', 'AsH₃ partial pressure', 'p<sub>AsH₃</sub>', 'Pa', 20, 400, 10],
    ];
    case 'dli': return [
      T(400, 550, 5),
      ['freq', 'Injection frequency', 'f', 'Hz', 1, 20, 1],
      ['open', 'Opening time', 't<sub>o</sub>', 'ms', 0.5, 5, 0.1],
      ['conc', 'BBC in toluene', 'x', 'mol%', 0.1, 1.0, 0.02],
      ['p', 'Total pressure', 'p', 'mbar', 7, 70, 1],
      ['vaporiser', 'Vaporiser temperature', 'T<sub>v</sub>', '°C', 120, 220, 5],
    ];
    case 'aacvd': return [
      T(350, 600, 5),
      ['conc', 'BuSnCl₃ concentration', 'c', 'mol L⁻¹', 0.01, 0.15, 0.005],
      ['flow', 'Carrier air flow', 'Q', 'L min⁻¹', 0.3, 2, 0.1],
    ];
    case 'ald': return [
      T(30, 350, 5),
      ['pulseA', 'TMA pulse', 't<sub>A</sub>', 's', 0.01, 2, 0.01],
      ['purgeA', 'Purge after TMA', 't<sub>P1</sub>', 's', 0.5, 60, 0.5],
      ['pulseB', 'H₂O pulse', 't<sub>B</sub>', 's', 0.01, 2, 0.01],
      ['purgeB', 'Purge after H₂O', 't<sub>P2</sub>', 's', 0.5, 60, 0.5],
      ['cycles', 'Number of cycles', 'N<sub>cycle</sub>', '', 10, 1000, 10],
    ];
    default: return [];
  }
}

// Option selects per method: [key, label, [[value, text], ...]]
export function cvdOptions(recipeId) {
  const recipe = CVD_RECIPES[recipeId];
  switch (recipe.method) {
    case 'apcvd': return [['tilt', 'Susceptor', [[0, 'Flat'], [1, 'Tilted (Eversteyn)']]]];
    case 'lpcvd': return [['reactor', 'Reactor', [['hot', 'Hot-wall tube furnace'], ['cold', 'Cold-wall single wafer']]]];
    case 'hwcvd': return [['preset', 'Schropp condition', Object.entries(recipe.presets).map(([k, v]) => [k, v.label])], ['wire', 'Filament', [['Ta', 'Tantalum'], ['W', 'Tungsten']]]];
    case 'aacvd': return [['doping', 'P in solution', Object.entries(CVD_SNO2_DOPING).map(([k, v]) => [k, v.label])], ['freq', 'Nebuliser', [[1.6, '1.6 MHz'], [2.4, '2.4 MHz']]]];
    default: return [];
  }
}

// ---------------------------------------------------------------------------
// Growth model

const sccmToMolS = (sccm) => sccm / 22414 / 60;

export function cvdRates(settings) {
  const recipe = CVD_RECIPES[settings.recipe];
  const kelvin = cvdKelvin(settings.T);
  const out = { recipe, kelvin, notes: [], warnings: [], illustrative: false };
  const method = recipe.method;
  const vbar = cvdMeanSpeed(recipe.precursorMass, kelvin);
  out.vbar = vbar;

  if (method === 'apcvd') {
    const pTot = settings.p * 100;
    const pg = settings.pgFix ?? pTot * settings.x / 100;
    const h = cvdMassTransfer(recipe, kelvin, settings.p, settings.flow);
    const kr = cvdReactionRate(recipe.k0, recipe.Ea, kelvin);
    Object.assign(out, cvdTwoStep({ h, kr, pg, kelvin, N: recipe.N }), { h, kr, pg, pTot });
    out.sticking = 4 * kr / vbar;
    out.structure = settings.substrate === 'si' ? (settings.T >= 900 ? 'Epitaxial Si on Si (100)' : 'Si (epitaxial quality falls at low temperature)') : 'Polycrystalline Si on SiO₂';
    // Homogeneous nucleation risk (qualitative): grows with p_g and temperature.
    const risk = pg / 100 * Math.exp(-2.2 / CVD_KB_EV * (1 / kelvin - 1 / 1373));
    out.gasPhase = risk > 3 ? 'High' : risk > 1 ? 'Moderate' : 'Low';
    if (out.gasPhase !== 'Low') out.warnings.push(`${out.gasPhase} risk of gas-phase nucleation: particles form above the substrate at high p_g.`);
  } else if (method === 'lpcvd') {
    const pTot = settings.p * 100;
    let pg, kr, Ea;
    if (settings.recipe === 'polySi') {
      pg = settings.pgFix ?? pTot; // 100 % silane
      Ea = recipe.Ea;
      const a = recipe.anchor, aK = cvdKelvin(a.T);
      const krA = a.v * 1e-9 / 60 * recipe.N * CVD_KB * aK / a.pg;
      kr = krA * Math.exp(-Ea / CVD_KB_EV * (1 / kelvin - 1 / aK));
      out.structure = settings.T < 580 ? 'Amorphous Si (below ≈ 580 °C)' : settings.T < 600 ? 'Mixed amorphous and polycrystalline Si' : 'Polycrystalline Si';
      if (settings.T < 575) out.notes.push('Below about 575 °C the rate becomes too slow to be practical.');
      if (settings.T > 650) out.warnings.push('Above about 650 °C uniformity and roughness degrade from gas-phase reactions and silane depletion.');
    } else {
      const ratio = settings.flowA / settings.flowB;
      const fraction = settings.flowA / (settings.flowA + settings.flowB);
      pg = settings.pgFix ?? pTot * fraction;
      Ea = cvdNitrideEa(ratio);
      // EPFL rates at 200 mTorr (26.66 Pa) fix k_r at 776 °C for this gas ratio.
      const aK = cvdKelvin(776);
      const krA = cvdNitrideRateAt776(ratio) * 1e-9 / 60 * recipe.N * CVD_KB * aK / (26.66 * fraction);
      kr = krA * Math.exp(-Ea / CVD_KB_EV * (1 / kelvin - 1 / aK));
      out.nitride = cvdNitrideProperties(ratio, settings.T);
      out.ratio = ratio;
      out.structure = ratio > 2 ? 'Silicon-rich amorphous SiNₓ (low stress)' : 'Near-stoichiometric amorphous Si₃N₄';
      if (ratio < 1 / 6 || ratio > 6) out.notes.push('Gas ratio outside the measured EPFL range 1:6 to 6:1. Properties are extrapolated.');
    }
    out.Ea = Ea;
    const h = cvdMassTransfer({ hRef: 0.10, hRefK: 1178.15, hRefFlow: 10 }, kelvin, settings.p);
    Object.assign(out, cvdTwoStep({ h, kr, pg, kelvin, N: recipe.N }), { h, kr, pg, pTot });
    out.sticking = 4 * kr / vbar;
  } else if (method === 'pecvd') {
    const pTot = settings.p * 100;
    if (settings.recipe === 'pecvdSiN') {
      const a = recipe.anchor;
      const fP = (1 - Math.exp(-settings.power / 60)) / (1 - Math.exp(-a.power / 60));
      const fGas = (settings.flowA / a.flowA) ** 0.6 * (settings.p / a.p) ** 0.5;
      const fT = Math.exp(-0.05 / CVD_KB_EV * (1 / kelvin - 1 / cvdKelvin(a.T)));
      const vNm = a.v * fP * fGas * fT;
      out.v = vNm * 1e-9 / 60;
      const ratio = settings.flowA / settings.flowB;
      out.nitride = { n: cvdClamp(2.0 + 0.04 * (ratio - 3) - 0.1 * (a.T - settings.T) / 140, 1.75, 2.4) };
      out.structure = 'Amorphous hydrogenated SiNₓ:H';
      out.illustrative = true;
      // Thermal (LPCVD) comparison at the same p_g: Ea 1.45 eV, anchored to 2.7 nm/min at 776 °C.
      out.thermalV = 2.7e-9 / 60 * Math.exp(-1.45 / CVD_KB_EV * (1 / kelvin - 1 / cvdKelvin(776)));
    } else {
      // TiC: reaction-controlled below ~450 °C, transport controlled above (Kim et al.).
      const tK = cvdKelvin(recipe.transitionC);
      const h = 0.05 * (kelvin / tK) ** 1.5 * (1.3 / settings.p);
      const k0 = 0.05 * Math.exp(recipe.Ea / (CVD_KB_EV * tK)) * (settings.power / 100);
      const kr = cvdReactionRate(k0, recipe.Ea, kelvin);
      const pg = pTot * settings.flowA / (settings.flowA + settings.flowB + 100);
      const two = cvdTwoStep({ h, kr, pg, kelvin, N: recipe.N });
      // Scale to the illustrative magnitude at 450 °C and default flows.
      const ref = cvdTwoStep({ h: 0.05, kr: 0.05, pg: 130 * 5 / 125, kelvin: tK, N: recipe.N });
      Object.assign(out, two, { h, kr, pg, pTot });
      out.v = two.v / ref.v * recipe.illustrativeRate * 1e-9 / 60;
      out.illustrative = true;
      out.structure = settings.T < 400 ? 'fcc TiC, carbon over-stoichiometric' : settings.T < 450 ? 'fcc TiC, near stoichiometric' : 'fcc TiC, stoichiometric, (200) texture';
      out.gibbs = recipe.gibbs.a - recipe.gibbs.b * kelvin; // kJ/mol, lecture
    }
    out.sticking = 0.3; // typical radical reaction probability (illustrative)
  } else if (method === 'hwcvd') {
    const ref = recipe.presets.amorphous;
    const pSiH4 = settings.p / (1 + settings.R);
    const pRef = ref.p / (1 + ref.R);
    const wire = settings.wire === 'W' ? 1.05 : 1;
    const vNm = 1.0 * (pSiH4 / pRef) ** 0.8 * cvdFilamentEfficiency(settings.Tw) / cvdFilamentEfficiency(ref.Tw) * (ref.d / settings.d) * wire;
    out.v = vNm * 1e-9 * 1; // nm/s → m/s
    out.vNmS = vNm;
    out.sticking = 0.3;
    out.illustrative = true;
    const crystalline = settings.R >= 10;
    out.structure = settings.T >= 430 && crystalline ? 'Polycrystalline Si:H'
      : crystalline ? 'Microcrystalline Si:H' : settings.R >= 5 ? 'Near the amorphous–microcrystalline transition' : 'Amorphous Si:H';
    out.utilisation = cvdClamp(0.8 * cvdFilamentEfficiency(settings.Tw) * (60 / (40 + settings.d)), 0.05, 0.85);
    if (settings.T > 550) out.warnings.push('Above 550 °C the advantage of a cool substrate is lost.');
    if (settings.Tw > 2000 && settings.wire === 'Ta') out.notes.push('Tantalum filaments are normally run below about 1900 °C in silicon deposition.');
  } else if (method === 'photo') {
    const a = recipe.anchor;
    const lamp = settings.lamp / 100;
    const gas = Math.min(1, settings.flowA / 2) * Math.min(1, settings.p / 3) ** 0.5;
    const vNm = (a.vMin + (a.vMax - a.vMin) * 0.5) * lamp * gas * Math.exp(-0.05 / CVD_KB_EV * (1 / kelvin - 1 / cvdKelvin(150)));
    out.v = vNm * 1e-9 / 60;
    out.sticking = 0.2;
    out.illustrative = true;
    out.structure = 'Amorphous SiO₂';
    if (settings.lamp === 0) out.notes.push('Lamp off: without UV the gases do not react at this temperature.');
  } else if (method === 'bubbler') {
    const pv = cvdTmgaVapourPressure(cvdKelvin(settings.bubblerT));
    const pickup = cvdBubblerPickup(settings.carrier, pv, settings.bubblerP * 100);
    const totalSccm = settings.total * 1000 + settings.carrier + pickup;
    const pTot = settings.p * 100;
    const pg = pTot * pickup / totalSccm;
    const a = recipe.anchor, aK = cvdKelvin(a.T);
    const hA = a.v * 1e-9 / 60 * recipe.N * CVD_KB * aK / a.pg; // transport-limited calibration
    const h = hA * (kelvin / aK) ** 1.5 * (150 / settings.p);
    const tK = cvdKelvin(recipe.transitionC);
    const kr = cvdReactionRate(hA * Math.exp(recipe.Ea / (CVD_KB_EV * tK)), recipe.Ea, kelvin);
    Object.assign(out, cvdTwoStep({ h, kr, pg, kelvin, N: recipe.N }), { h, kr, pg, pTot });
    Object.assign(out, { pv, pickup, molPerMin: sccmToMolS(pickup) * 60, vIII: settings.arsine / pg });
    out.sticking = 4 * kr / vbar;
    out.structure = 'Epitaxial GaAs on GaAs (001)';
    if (settings.line <= settings.bubblerT) out.warnings.push('The delivery line is not warmer than the bubbler. TMGa can condense in the line.');
    if (out.vIII < 20) out.warnings.push('Low V/III ratio. Typical GaAs growth uses V/III above 100 to avoid Ga-rich surfaces.');
  } else if (method === 'dli') {
    // Liquid per pulse ∝ opening time (0.87 µL per ms, illustrative injector conductance).
    const liquidMlMin = 0.87e-3 * settings.open * settings.freq * 60;
    const tolueneMolMin = liquidMlMin * 0.867 / 92.14;
    const bbcSccm = tolueneMolMin * (settings.conc / 100) * 22414;
    const tolueneSccm = tolueneMolMin * 22414;
    const pTot = settings.p * 100;
    const pg = pTot * bbcSccm / (bbcSccm + tolueneSccm + settings.n2);
    const ref = { pg: 7000 * 0.8 / (0.8 + 220 + 500) };
    const fT = Math.exp(-recipe.EaOverR * (1 / kelvin - 1 / cvdKelvin(450)));
    const vNm = recipe.illustrativeRate * (pg / ref.pg) * fT;
    out.v = vNm * 1e-9 / 60;
    Object.assign(out, { liquidMlMin, bbcSccm, tolueneSccm, pg, pTot });
    out.kr = 0.02 * fT; out.h = cvdMassTransfer({ hRef: 0.10, hRefK: 1178.15, hRefFlow: 10 }, kelvin, settings.p);
    out.ratio = out.kr / out.h;
    out.sticking = 4 * out.kr / vbar;
    out.illustrative = true;
    out.structure = settings.T < 525 ? 'Amorphous CrCₓ (Cr:C ≈ 2:1)' : 'CrCₓ, crystallisation and morphology change above ≈ 525 °C';
    if (settings.vaporiser < 160) out.warnings.push('Vaporiser below about 160 °C: droplets may not flash completely, leading to particles and unstable flow.');
  } else if (method === 'aacvd') {
    const a = recipe.anchor;
    const fT = Math.exp(-recipe.Ea / CVD_KB_EV * (1 / kelvin - 1 / cvdKelvin(a.T)));
    const vNm = a.v * (settings.conc / a.conc) * Math.sqrt(settings.flow / a.flow) * fT;
    out.v = vNm * 1e-9 / 60;
    const freq = Number(settings.freq) * 1e6;
    out.droplet = cvdLangDiameter(0.0225, 792, freq) * 1e6; // µm, methanol
    out.doping = CVD_SNO2_DOPING[settings.doping];
    out.sticking = 0.05;
    out.illustrative = settings.T !== a.T || settings.conc !== a.conc || settings.flow !== a.flow;
    out.structure = settings.T < 400 ? 'Poorly crystalline SnO₂ (low temperature)' : 'Polycrystalline rutile SnO₂';
    if (settings.T < 450) out.notes.push('The published conditions use 550 °C. Lower temperatures are outside the source data.');
  } else if (method === 'ald') {
    const gpcSat = cvdAldWindowGpc(settings.T);
    const satA = 1 - Math.exp(-settings.pulseA / 0.005);
    const satB = 1 - Math.exp(-settings.pulseB / 0.008);
    const purgeNeed = cvdAldPurgeNeeded(settings.T);
    const purgeShort = Math.max(0, 1 - Math.min(settings.purgeA, settings.purgeB) / purgeNeed);
    const decomposition = settings.T > 300 ? 0.02 * Math.exp((settings.T - 300) / 25) - 0.02 : 0; // nm per cycle, illustrative
    const cvdPart = 0.3 * purgeShort * gpcSat + decomposition;
    const gpc = gpcSat * satA * satB + cvdPart;
    const cycleTime = settings.pulseA + settings.purgeA + settings.pulseB + settings.purgeB;
    Object.assign(out, { gpc, gpcSat, satA, satB, purgeNeed, purgeShort, cycleTime, cvdPart });
    out.v = gpc * 1e-9 / cycleTime;
    out.structure = settings.T < 300 ? 'Amorphous Al₂O₃' : 'Amorphous Al₂O₃ (TMA decomposition contributes)';
    if (purgeShort > 0.05) out.warnings.push(`Purges shorter than about ${purgeNeed.toFixed(0)} s at this temperature: leftover precursor mixes with the next pulse and gives CVD growth.`);
    if (satA < 0.95 || satB < 0.95) out.notes.push('A pulse is too short to saturate the surface. Growth per cycle drops below the window value.');
    if (settings.T > 300) out.warnings.push('TMA decomposes above about 300 °C: growth is no longer self-limiting.');
    if (settings.T < 80) out.notes.push('Below 80 °C long purges are needed to remove water, and films are less dense.');
  }

  out.vNmMin = out.v * 1e9 * 60;
  if (out.h !== undefined && out.ratio === undefined) out.ratio = out.kr / out.h;
  out.regime = out.ratio !== undefined && Number.isFinite(out.ratio) ? cvdRegime(out.ratio) : null;
  return out;
}

// Conformality for the current settings in a trench of aspect ratio AR.
export function cvdStepCoverage(settings, rates) {
  const recipe = CVD_RECIPES[settings.recipe];
  if (recipe.method === 'ald') {
    const factor = cvdAldExposureFactor(settings.aspect);
    const sat = (1 - Math.exp(-settings.pulseA / (0.005 * factor))) * (1 - Math.exp(-settings.pulseB / (0.008 * factor)));
    const top = rates.satA * rates.satB;
    const ald = Math.min(1, sat / Math.max(top, 1e-6));
    const cvd = rates.cvdPart > 0 ? cvdConformality(0.05, settings.aspect) : 1;
    const weight = rates.cvdPart / Math.max(rates.gpc, 1e-9);
    return { bottom: (1 - weight) * ald + weight * cvd, sticking: null };
  }
  const s = rates.sticking ?? 0.01;
  return { bottom: cvdConformality(s, settings.aspect), sticking: s };
}

// Thickness profile along a hot-wall tube or susceptor: plug flow with depletion.
// Returns positions (0–1) and normalised thickness.
export function cvdFlowProfile(settings, points = 25) {
  const recipe = CVD_RECIPES[settings.recipe];
  const method = recipe.method;
  const positions = Array.from({ length: points }, (_, i) => i / (points - 1));
  if (method === 'apcvd') {
    // Boundary layer grows ∝ √x on a flat susceptor; tilting keeps δ roughly constant.
    let remaining = 1;
    const base = cvdRates(settings);
    const values = positions.map((x) => {
      const xx = 0.1 + 0.9 * x;
      const hScale = settings.tilt ? 1 : 1 / Math.sqrt(xx / 0.55);
      const h = base.h * hScale;
      const local = cvdTwoStep({ h, kr: base.kr, pg: base.pg * remaining, kelvin: base.kelvin, N: recipe.N });
      remaining = Math.max(0, remaining - 0.35 * local.v / Math.max(base.v, 1e-30) / points);
      return local.v;
    });
    const max = Math.max(...values);
    return { positions, values: values.map((v) => v / max), label: 'Position along susceptor', depletion: 1 - remaining };
  }
  if (method === 'lpcvd' && settings.reactor === 'hot') {
    const base = cvdRates(settings);
    const supply = sccmToMolS(settings.flowA) * cvdAvogadro; // molecules s⁻¹ of limiting precursor
    const waferArea = 2 * Math.PI * 0.05 ** 2; // two faces of 100 mm wafers
    const wallArea = 2 * Math.PI * 0.075 * 0.006; // wall strip per wafer pitch
    let remaining = 1;
    const values = positions.map((x) => {
      const T = settings.T + settings.ramp * (x - 0.5);
      const local = cvdRates({ ...settings, T });
      const v = local.v * remaining;
      const consumed = v * recipe.N * (waferArea + wallArea) * settings.wafers / points;
      remaining = Math.max(0, remaining - consumed / supply);
      return v;
    });
    const max = Math.max(...values);
    return { positions, values: values.map((v) => v / max), label: 'Position along wafer load', depletion: 1 - remaining, base };
  }
  if (method === 'dli') {
    const base = cvdRates(settings);
    const supply = sccmToMolS(base.bbcSccm) * cvdAvogadro;
    const tubeArea = Math.PI * 0.024 * 0.30; // 24 mm × 30 cm quartz tube
    let remaining = 1;
    const values = positions.map(() => {
      const v = base.v * remaining;
      remaining = Math.max(0, remaining - v * recipe.N * tubeArea / points / supply);
      return v;
    });
    const max = Math.max(...values);
    return { positions, values: values.map((v) => v / max), label: 'Position along 30 cm tube', depletion: 1 - remaining };
  }
  return null;
}

// Regime curve: log10 v vs 1000/T for a chosen total pressure.
export function cvdArrheniusCurve(settings, pMbar, range) {
  const [tMin, tMax] = range;
  return Array.from({ length: 60 }, (_, i) => {
    const T = tMin + (tMax - tMin) * i / 59;
    const r = cvdRates({ ...settings, T, p: pMbar ?? settings.p });
    return [1000 / cvdKelvin(T), Math.log10(Math.max(r.vNmMin, 1e-6))];
  });
}

export function cvdTemperatureRange(recipeId) {
  const control = cvdControls(recipeId, CVD_RECIPES[recipeId].defaults).find(([key]) => key === 'T');
  return [control[4], control[5]];
}

export const cvdUnits = { atm: cvdAtm, torr: cvdTorr };

// ------------------------------------------------------------ morphology input
// Inputs for the Atom Shop's lattice growth model (Morphology and Lightbox views).
// Species reach the surface by diffusion through the boundary layer, so arrival
// is nearly isotropic. Surface mobility uses the Atom Shop's teaching relation
// in Tₛ/Tₘ and growth rate; the plasma adds mobility in PECVD. Every ALD
// half-cycle saturates the surface, which gives the smoothest films. The
// structure (epitaxial, amorphous, micro- or polycrystalline) follows the
// model's structure output, which is based on the cited literature.
const CVD_MELTING_K = { Silicon: 1687, 'Gallium arsenide': 1511, 'Titanium carbide': 3433, 'Tin oxide': 1903,
  'Chromium carbide': 2168, 'Silicon nitride': 2173, 'Silicon dioxide': 1986, 'Aluminium oxide': 2345 };
const CVD_AFFINITY = { si: .45, oxide: .36, glass: .36, steel: .66, poly: .38, gaas: .45 };

export function cvdGrowthConditions(settings, rates) {
  const recipe = rates.recipe;
  const structure = rates.structure ?? '';
  const single = /^Epitaxial/.test(structure);
  const amorphous = /^Amorphous/.test(structure);
  const micro = /Microcrystalline|transition|Mixed|Poorly/.test(structure);
  const theta = cvdKelvin(settings.T) / (CVD_MELTING_K[recipe.film] ?? 2100);
  const rate = Math.max(1e-4, recipe.method === 'ald' ? rates.gpc / Math.max(1, rates.cycleTime) : (rates.vNmMin ?? 0) / 60); // nm/s
  let hops = .55 * Math.exp(6.6 - 1.65 / theta) / Math.sqrt(.5 + 1.6 * rate);
  if (recipe.method === 'pecvd') hops += 1.5;
  if (recipe.method === 'ald') hops = 17;
  hops = Math.min(17, Math.max(.04, hops));
  const affinity = Math.min(.92, single ? .92 : recipe.method === 'ald' ? .85 : (CVD_AFFINITY[settings.substrate] ?? .45) + (amorphous ? .2 : 0));
  // Low reactive sticking (reaction control) means little shadowing; ALD none.
  const angularSpread = recipe.method === 'ald' ? 0 : rates.sticking !== undefined ? Math.min(1.1, .2 + 2 * Math.sqrt(rates.sticking)) : 1.1;
  const conditions = { hops, angularSpread, affinity, amorphous, single, theta: null, dose: 0,
    ...(micro ? { seeds: 60 } : {}) };
  const basis = single ? 'Epitaxial: the film continues the substrate crystal, so there are no grain boundaries.'
    : amorphous ? 'Amorphous film: no grains.'
      : micro ? 'Fine-grained film: many nuclei.' : 'Polycrystalline film.';
  return { conditions, basis, structure };
}

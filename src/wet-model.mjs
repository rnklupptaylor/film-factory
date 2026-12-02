// Reduced-order liquid-phase deposition models for The Wet Lab.
// Electrochemistry and liquid-phase deposition symbols:
// Faraday's law m = MIt/(zF), the Nernst equation, the Nernst diffusion layer δN,
// the limiting current IL = zF(cs − ce)AD/δN and the cell voltage
// E = ΔEa + ηa + IR + ΔEc + ηc. Internal units are SI unless a name says otherwise.

export const WET_F = 96485.33212;
export const WET_R = 8.314462618;
const wetClamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const wetKelvin = (celsius) => celsius + 273.15;

export const WET_SOURCES = {
  schlesinger: { label: 'Schlesinger & Paunovic · Modern Electroplating, 5th ed. (Wiley 2010)', href: 'https://doi.org/10.1002/9780470602638' },
  crc: { label: 'CRC Handbook of Chemistry and Physics · ionic diffusion coefficients, Kₛₚ, E°' },
  kalliomaki: { label: 'Kalliomäki et al. · Cu²⁺ diffusion and Nernst layer (2019)', href: 'https://doi.org/10.1016/j.mineng.2019.02.027' },
  graves: { label: 'Graves · Nickel plating primer (Products Finishing)', href: 'https://www.nmfrc.org/files/pf/040102.html' },
  ibl: { label: 'Ibl · Some theoretical aspects of pulse electrolysis, Surf. Technol. 10 (1980) 81' },
  domagalski: { label: 'Domagalski, Xifre-Perez & Marsal · Nanoporous anodic alumina (2021)', href: 'https://doi.org/10.3390/nano11020430' },
  ono: { label: 'Ono & Asoh · Hot-water sealing of anodic films, Corros. Sci. 181 (2021) 109221' },
  heubach: { label: 'Heubach · Sanodal, Sanodure and Sanodye dyes for anodised aluminium, shade card SPA 3001 (2022)', href: 'https://www.omya.com/Documents/Alu/Heubach%20ShadeCard%20Pigments%20Special%20Applications%20Sanodal%20Sanodure%20and%20Sanodye.pdf' },
  jozefowicz: { label: 'Jozefowicz · Dyeing anodized aluminum, Plat. Surf. Finish. (May 2001) 104', href: 'https://sterc.org/pdf/psf2001/01may104.pdf' },
  stiller: { label: 'Stiller · Coloring anodized aluminum, Metal Finishing', href: 'https://p2infohouse.org/ref/29/28190.pdf' },
  grubbs: { label: 'Grubbs · Electrolytic coloring: a primer, Plat. Surf. Finish. (June 2001) 58', href: 'https://nmfrc.org/pdf/psf2001/01jun58.pdf' },
  snGoldPatent: { label: 'US 4,042,469 · Electrolytic colouring of aluminium in gold (tin bath with thiosulfate)', href: 'https://patents.google.com/patent/US4042469A/en' },
  niPatent: { label: 'US 3,788,956 · Electrolytic coloring of anodized aluminum (nickel sulfamate bath)', href: 'https://patents.google.com/patent/US3788956A/en' },
  pearlstein: { label: 'Pearlstein · Ferric ammonium oxalate gold on anodised aluminium, Plat. Surf. Finish. (Feb 1979)' },
  mallory: { label: 'Mallory · Fundamental aspects of electroless nickel plating, in Electroless Plating (AESF 1990)', href: 'https://www.tau.ac.il/~chemlaba/Files/Electroless/12777_01.pdf' },
  chintada: { label: 'Chintada et al. · Electroless Ni–P/Ni–B coatings review (2023)', href: 'https://doi.org/10.3390/ma16186116' },
  gao: { label: 'Gao et al. · Electroless Ni–P on PEEK, Sn/Pd activation (2023)', href: 'https://doi.org/10.3390/coatings13020388' },
  brinker: { label: 'Brinker et al. · Fundamentals of sol-gel dip coating (1991)', href: 'https://brinkerlab.unm.edu/assets/publications/1991-publications/fundamentals-of-sol-gel-dip-coating-brinkerfundamentals1991.pdf' },
  brinkerScherer: { label: 'Brinker & Scherer · Sol-Gel Science (Academic Press 1990)' },
  faustini: { label: 'Faustini et al. · Dip-coating in extreme conditions, J. Phys. Chem. C 114 (2010) 7637' },
  meyerhofer: { label: 'Meyerhofer · Characteristics of resist films produced by spinning (1978)', href: 'https://doi.org/10.1063/1.325357' },
  kozuka: { label: 'Kozuka · Stress evolution and cracking in sol-gel films, J. Sol-Gel Sci. Technol. 26 (2003) 681' },
  lincot: { label: 'Ortega-Borges & Lincot · Mechanism of CdS chemical bath deposition (1993)', href: 'https://doi.org/10.1149/1.2221111' },
  obrien: { label: 'O’Brien & McAleese · Processes controlling CBD of ZnS and CdS (1998)', href: 'https://pubs.rsc.org/en/content/articlehtml/1998/jm/a804692a' },
  rizwan: { label: 'Rizwan et al. · CdS by CBD at 70 °C (2011)', href: 'https://doi.org/10.3390/ijms12021293' },
  pawar: { label: 'Pawar et al. · Chemical bath deposition and SILAR, Curr. Appl. Phys. 11 (2011) 117' },
};

// ---------------------------------------------------------------------------
// Water and transport

// Vogel equation for water, mPa s (0.89 at 25 °C, 0.47 at 60 °C).
export function wetWaterViscosity(celsius) {
  return 0.02939 * Math.exp(507.88 / (wetKelvin(celsius) - 149.3));
}
// Stokes–Einstein scaling D η / T = constant.
export function wetDiffusion(D25, celsius) {
  return D25 * (wetKelvin(celsius) / 298.15) * (wetWaterViscosity(25) / wetWaterViscosity(celsius));
}

// Typical Nernst diffusion-layer thicknesses (m). Kalliomäki et al. quote 0.3 mm for a
// stationary cell and 0.16 mm with natural convection; agitation thins δN to tens of µm.
export const WET_AGITATION = {
  still: { label: 'Still bath (natural convection)', delta: 160e-6 },
  stir: { label: 'Mechanical stirring', delta: 100e-6 },
  air: { label: 'Air agitation', delta: 75e-6 },
  rotate: { label: 'Cathode rotation (vigorous)', delta: 25e-6 },
};

// Silver complexes (E° vs SHE, standard tables).
export const WET_SILVER_COMPLEX = {
  none: { label: 'None · Ag⁺ (AgNO₃)', E0: 0.799, D25: 1.648e-9, logK: 0 },
  ammonia: { label: 'Ammonia · [Ag(NH₃)₂]⁺', E0: 0.38, D25: 1.2e-9, logK: 7.2 },
  sulfite: { label: 'Sulfite · [Ag(SO₃)₂]³⁻', E0: 0.29, D25: 1.0e-9, logK: 8.7 },
  thiosulfate: { label: 'Thiosulfate · [Ag(S₂O₃)₂]³⁻', E0: 0.01, D25: 1.0e-9, logK: 13.4 },
  iodide: { label: 'Iodide · [AgI₄]³⁻', E0: -0.09, D25: 1.0e-9, logK: 15.0 },
  cyanide: { label: 'Cyanide · [Ag(CN)₃]²⁻', E0: -0.51, D25: 1.0e-9, logK: 22.2 },
};

// ---------------------------------------------------------------------------
// Techniques, methods and recipes

export const WET_TECHNIQUES = {
  plating: { label: 'Electroplating', methods: ['dc', 'pulse'] },
  anodising: { label: 'Anodising', methods: ['anodize'] },
  electroless: { label: 'Electroless', methods: ['eless', 'displace'] },
  solgel: { label: 'Sol-gel', methods: ['dip', 'spin'] },
  bath: { label: 'Chemical bath', methods: ['cbd', 'silar'] },
};

export const WET_METHODS = {
  dc: {
    family: 'plating', label: 'DC electroplating', title: 'Electroplating',
    summary: 'A direct current reduces metal ions at the workpiece, the cathode. Transport through the Nernst diffusion layer limits how fast you can plate a good film.',
    hardware: 'Rectifier with ammeter and voltmeter, soluble anode of the plated metal, heater and agitation.',
    recipes: ['acidCu', 'watts', 'silver'], plots: ['polar', 'nernst', 'cell', 'hull', 'throw', 'growth', 'morphology', 'lightbox'],
  },
  pulse: {
    family: 'plating', label: 'Pulse plating', title: 'Pulse plating',
    summary: 'Short current pulses separated by pauses keep the pulsating diffusion layer thin, so the peak current density can exceed the DC limit.',
    hardware: 'Pulse rectifier, soluble anode, heater and agitation.',
    recipes: ['acidCuPulse'], plots: ['pulse', 'nernst', 'polar', 'growth', 'morphology', 'lightbox'],
  },
  anodize: {
    family: 'anodising', label: 'Anodisation of aluminium', title: 'Anodisation',
    summary: 'Here the workpiece is the anode. Aluminium is oxidised and the oxide grows both into and out of the surface, so it adheres very well.',
    hardware: 'DC supply with the aluminium part as anode and a lead or stainless steel cathode, cooled acid bath.',
    recipes: ['aaoSulfuric', 'aaoOxalic', 'barrier'], plots: ['pores', 'growth', 'morphology', 'lightbox'],
  },
  eless: {
    family: 'electroless', label: 'Autocatalytic (reducing agent)', title: 'Electroless plating',
    summary: 'A reducing agent in the bath supplies the electrons. The reaction runs only on a catalytic surface, so there is no power supply and the film is very uniform.',
    hardware: 'Heated bath, part on a rack, filtration. Plastics need etching and Sn/Pd activation first.',
    recipes: ['niP', 'eCu'], plots: ['driving', 'rate', 'uniform', 'growth', 'morphology', 'lightbox'],
  },
  displace: {
    family: 'electroless', label: 'Galvanic displacement', title: 'Immersion (displacement) plating',
    summary: 'A less noble substrate dissolves and a more noble metal deposits in its place. Deposition stops once the substrate is covered.',
    hardware: 'Heated immersion bath. No reducing agent and no power supply.',
    recipes: ['immAu'], plots: ['driving', 'growth', 'morphology', 'lightbox'],
  },
  dip: {
    family: 'solgel', label: 'Dip coating', title: 'Sol-gel dip coating',
    summary: 'The substrate is pulled out of a sol at a constant speed. The entrained liquid dries and gels within seconds and is then fired to an oxide film.',
    hardware: 'Dip coater with motorised stage, sol container, drying cabinet and furnace.',
    recipes: ['silica', 'titania'], plots: ['chem', 'thickness', 'firing', 'morphology', 'lightbox'],
  },
  spin: {
    family: 'solgel', label: 'Spin coating', title: 'Sol-gel spin coating',
    summary: 'A drop of sol spreads on a spinning substrate. Centrifugal thinning and evaporation set the thickness.',
    hardware: 'Spin coater with vacuum chuck, pipette, hot plate and furnace.',
    recipes: ['silicaSpin', 'titaniaSpin'], plots: ['chem', 'thickness', 'firing', 'morphology', 'lightbox'],
  },
  cbd: {
    family: 'bath', label: 'Chemical bath deposition', title: 'Chemical bath deposition',
    summary: 'Metal ions held by a complexing agent meet a slowly released chalcogenide. Once the solubility product is exceeded the solid grows on the substrate and in the solution.',
    hardware: 'Beaker in a heated oil or water bath, stirrer, substrate holder and thermometer.',
    recipes: ['cds'], plots: ['species', 'kinetics', 'growth', 'morphology', 'lightbox'],
  },
  silar: {
    family: 'bath', label: 'SILAR', title: 'Successive ionic layer adsorption and reaction',
    summary: 'The substrate dips in turn into a cation solution, rinse water, an anion solution and rinse water. Growth happens only on the substrate, cycle by cycle.',
    hardware: 'Four beakers and a programmable dipping arm.',
    recipes: ['cdsSilar'], plots: ['cycle', 'growth', 'morphology', 'lightbox'],
  },
};

const wetAcidCu = {
  metal: 'Cu', film: 'Copper', formula: 'Cu', z: 2, M: 63.546, rho: 8960, c: 801, E0: 0.337, D25: 7.14e-10,
  j0: 10, alpha: 0.5, j0H: 1e-3, pH: 0.3, kappa25: 22,
  bath: '200 g/L CuSO₄·5H₂O, 50 g/L H₂SO₄, 60 mg/L Cl⁻',
  reaction: 'Cathode: Cu²⁺ + 2 e⁻ → Cu · Anode: Cu → Cu²⁺ + 2 e⁻',
  substrates: { seed: 'Si wafer with Cu seed layer', brass: 'Brass', steel: 'Steel (bare)' },
  sources: ['schlesinger', 'crc', 'kalliomaki'],
};

export const WET_RECIPES = {
  acidCu: {
    ...wetAcidCu, method: 'dc', label: 'Acid copper sulfate',
    defaults: { T: 25, j: 2, agitation: 'air', additives: 'full', gap: 5, substrate: 'seed' },
  },
  watts: {
    method: 'dc', label: 'Watts nickel', metal: 'Ni', film: 'Nickel', formula: 'Ni', z: 2, M: 58.693, rho: 8908, c: 1330, E0: -0.257, D25: 6.61e-10,
    j0: 0.01, alpha: 0.5, j0H: 0.05, pH: 4, kappa25: 5.5,
    bath: '300 g/L NiSO₄·6H₂O, 45 g/L NiCl₂·6H₂O, 40 g/L H₃BO₃, pH 4',
    reaction: 'Cathode: Ni²⁺ + 2 e⁻ → Ni (side reaction 2 H⁺ + 2 e⁻ → H₂)',
    substrates: { steel: 'Steel', brass: 'Brass', seed: 'Si wafer with Cu seed layer' },
    defaults: { T: 55, j: 4, agitation: 'air', additives: 'full', gap: 5, substrate: 'steel' },
    sources: ['graves', 'schlesinger', 'crc'],
  },
  silver: {
    method: 'dc', label: 'Silver with complexing agent', metal: 'Ag', film: 'Silver', formula: 'Ag', z: 1, M: 107.868, rho: 10490, c: 280, E0: -0.51, D25: 1.0e-9,
    j0: 1, alpha: 0.5, j0H: 1e-3, pH: 12, kappa25: 10,
    bath: '≈ 30 g/L Ag as a complex, excess free ligand',
    reaction: 'Cathode: [AgLₙ] + e⁻ → Ag + n L',
    substrates: { brass: 'Brass', copper: 'Copper', steel: 'Steel with Ni undercoat' },
    defaults: { T: 25, j: 0.8, agitation: 'stir', complex: 'cyanide', gap: 5, substrate: 'copper' },
    sources: ['schlesinger', 'crc'],
  },
  acidCuPulse: {
    ...wetAcidCu, method: 'pulse', label: 'Acid copper sulfate',
    defaults: { T: 25, jp: 8, logTon: 1.5, duty: 25, agitation: 'air', additives: 'chloride', gap: 5, substrate: 'seed' },
  },
  aaoSulfuric: {
    method: 'anodize', label: 'Sulfuric acid (Type II)', film: 'Anodic alumina', formula: 'Al₂O₃ (porous)', electrolyte: '15 wt% H₂SO₄',
    reaction: 'Anode: 2 Al + 3 H₂O → Al₂O₃ + 6 H⁺ + 6 e⁻ · Cathode: 6 H⁺ + 6 e⁻ → 3 H₂',
    control: 'current', orderV: [19, 25],
    substrates: { al1050: 'Aluminium 1050 (99.5 % Al)', al6061: 'Aluminium alloy 6061' },
    defaults: { T: 20, j: 1.5, seal: 'water', colour: 'none', substrate: 'al1050' },
    sources: ['domagalski', 'ono'],
  },
  aaoOxalic: {
    method: 'anodize', label: 'Oxalic acid (self-ordered)', film: 'Anodic alumina', formula: 'Al₂O₃ (porous)', electrolyte: '0.3 M (COOH)₂',
    reaction: 'Anode: 2 Al + 3 H₂O → Al₂O₃ + 6 H⁺ + 6 e⁻',
    control: 'voltage', orderV: [40, 40],
    substrates: { al1050: 'Aluminium 1050 (99.5 % Al)', al99: 'High-purity Al (99.999 %)' },
    defaults: { T: 5, U: 40, seal: 'none', colour: 'none', substrate: 'al99' },
    sources: ['domagalski'],
  },
  barrier: {
    method: 'anodize', label: 'Barrier oxide (weak acid)', film: 'Barrier alumina', formula: 'Al₂O₃ (dense)', electrolyte: 'Ammonium tartrate or boric acid, pH ≈ 7',
    reaction: 'Anode: 2 Al + 3 H₂O → Al₂O₃ + 6 H⁺ + 6 e⁻ (no pores)',
    control: 'barrier',
    substrates: { al99: 'High-purity Al (99.999 %)', al1050: 'Aluminium 1050 (99.5 % Al)' },
    defaults: { T: 20, U: 100, seal: 'none', colour: 'none', substrate: 'al99' },
    sources: ['domagalski'],
  },
  niP: {
    method: 'eless', label: 'Ni–P (acid hypophosphite)', metal: 'Ni', film: 'Nickel–phosphorus', formula: 'Ni–P',
    reducer: 'NaH₂PO₂', reducerE0: -1.38, metalE0: -0.257,
    reaction: 'Ni²⁺ + H₂PO₂⁻ + H₂O → Ni + H₂PO₃⁻ + 2 H⁺ (plus P and H₂)',
    substrates: { steel: 'Steel (catalytic)', copper: 'Copper (not catalytic)', abs: 'ABS plastic (not catalytic)', alu: 'Aluminium (zincated)' },
    defaults: { T: 88, pH: 4.8, hypo: 30, lead: 1, load: 1, activation: 'none', heat: 'none', substrate: 'steel' },
    sources: ['mallory', 'chintada', 'gao'],
  },
  eCu: {
    method: 'eless', label: 'Copper (alkaline formaldehyde)', metal: 'Cu', film: 'Copper', formula: 'Cu',
    reducer: 'HCHO', reducerE0: -1.11, metalE0: 0.337,
    reaction: 'Cu²⁺(EDTA) + 2 HCHO + 4 OH⁻ → Cu + 2 HCOO⁻ + 2 H₂O + H₂',
    substrates: { abs: 'ABS plastic', pcb: 'Epoxy circuit board (drilled holes)', glass: 'Glass' },
    defaults: { T: 45, pH: 12.5, activation: 'pd', substrate: 'pcb' },
    sources: ['schlesinger'],
  },
  immAu: {
    method: 'displace', label: 'Immersion gold on nickel (ENIG)', metal: 'Au', film: 'Gold', formula: 'Au',
    metalE0: 1.69, baseE0: -0.257,
    reaction: '2 Au⁺ + Ni → 2 Au + Ni²⁺',
    substrates: { niP: 'Electroless Ni–P on copper pads', copper: 'Copper' },
    defaults: { T: 85, substrate: 'niP' },
    sources: ['schlesinger'],
  },
  silica: {
    method: 'dip', label: 'Silica from TEOS', film: 'Sol-gel silica', formula: 'SiO₂', oxide: { M: 60.08, rho: 2200, n: 1.46 },
    reaction: 'Si(OC₂H₅)₄ + 2 H₂O → SiO₂ + 4 C₂H₅OH (hydrolysis and condensation)',
    substrates: { si: 'Si wafer', oxide: 'Si with thermal SiO₂', glass: 'Float glass' },
    defaults: { U: 2, conc: 0.5, r: 4, ethanol: 4, catalyst: 'acid', age: 0, Tfire: 500, layers: 1, substrate: 'si' },
    sources: ['brinker', 'brinkerScherer', 'faustini', 'kozuka'],
  },
  titania: {
    method: 'dip', label: 'Titania from Ti(OⁱPr)₄', film: 'Sol-gel titania', formula: 'TiO₂', oxide: { M: 79.87, rho: 3800, n: 2.45 },
    reaction: 'Ti(OⁱPr)₄ + 2 H₂O → TiO₂ + 4 ⁱPrOH (acetylacetone slows hydrolysis)',
    substrates: { glass: 'Float glass', si: 'Si wafer', oxide: 'Si with thermal SiO₂' },
    defaults: { U: 2, conc: 0.4, r: 2, ethanol: 20, catalyst: 'acid', age: 0, Tfire: 450, layers: 1, substrate: 'glass' },
    sources: ['brinkerScherer', 'kozuka'],
  },
  cds: {
    method: 'cbd', label: 'CdS (Cd²⁺, thiourea, ammonia)', film: 'Cadmium sulfide', formula: 'CdS',
    reaction: 'Cd(NH₃)₄²⁺ + SC(NH₂)₂ + 2 OH⁻ → CdS + CN₂H₂ + 4 NH₃ + 2 H₂O',
    substrates: { glass: 'Glass slide', cigs: 'CIGS absorber (solar cell buffer)' },
    defaults: { T: 65, cd: 1.5, tu: 7.5, nh3: 1.5, stir: 'on', substrate: 'glass' },
    sources: ['lincot', 'obrien', 'rizwan', 'crc'],
  },
  cdsSilar: {
    method: 'silar', label: 'CdS (CdCl₂ / Na₂S)', film: 'Cadmium sulfide', formula: 'CdS',
    reaction: 'Cd²⁺ (adsorbed) + S²⁻ → CdS',
    substrates: { glass: 'Glass slide', fto: 'FTO glass' },
    defaults: { tA: 20, tB: 20, rinse: 20, cycles: 40, substrate: 'glass' },
    sources: ['pawar'],
  },
};
WET_RECIPES.silicaSpin = { ...WET_RECIPES.silica, method: 'spin', defaults: { rpm: 3000, conc: 0.5, r: 4, ethanol: 4, catalyst: 'acid', age: 0, Tfire: 500, layers: 1, substrate: 'si' } };
WET_RECIPES.titaniaSpin = { ...WET_RECIPES.titania, method: 'spin', defaults: { rpm: 3000, conc: 0.4, r: 2, ethanol: 20, catalyst: 'acid', age: 0, Tfire: 450, layers: 1, substrate: 'glass' } };

export function wetNewSettings(recipeId, substrate) {
  const recipe = WET_RECIPES[recipeId];
  const settings = { recipe: recipeId, hullI: 2, ...structuredClone(recipe.defaults) };
  if (substrate && recipe.substrates[substrate]) settings.substrate = substrate;
  return settings;
}

// Slider definitions: [key, label, symbol, unit, min, max, step].
export function wetControls(recipeId, settings) {
  const recipe = WET_RECIPES[recipeId];
  switch (recipe.method) {
    case 'dc': return [
      ['j', 'Current density', 'j', 'A/dm²', 0.1, recipe.metal === 'Ni' ? 12 : 10, 0.1],
      ['T', 'Bath temperature', 'T', '°C', 15, recipe.metal === 'Ni' ? 70 : 50, 1],
      ['gap', 'Anode–cathode gap', 'd', 'cm', 1, 15, 0.5],
    ];
    case 'pulse': return [
      ['jp', 'Peak current density', 'j_p', 'A/dm²', 1, 60, 0.5],
      ['logTon', 'Pulse on-time', 't_on', 'log', 0, 4, 0.1],
      ['duty', 'Duty cycle', 'θ', '%', 5, 100, 1],
      ['T', 'Bath temperature', 'T', '°C', 15, 50, 1],
    ];
    case 'anodize':
      if (recipe.control === 'current') return [['j', 'Current density', 'j', 'A/dm²', 0.5, 3.5, 0.1], ['T', 'Bath temperature', 'T', '°C', 0, 30, 1]];
      if (recipe.control === 'voltage') return [['U', 'Anodising voltage', 'U', 'V', 20, 60, 1], ['T', 'Bath temperature', 'T', '°C', 0, 20, 1]];
      return [['U', 'Formation voltage', 'U', 'V', 5, 500, 5]];
    case 'eless':
      if (recipe.metal === 'Ni') return [
        ['T', 'Bath temperature', 'T', '°C', 60, 95, 1], ['pH', 'pH', 'pH', '', 4, 6, 0.1],
        ['hypo', 'NaH₂PO₂·H₂O', 'c_R', 'g/L', 10, 40, 1], ['lead', 'Pb²⁺ stabiliser', 'c_Pb', 'ppm', 0, 5, 0.1],
        ['load', 'Bath loading', 'A/V', 'dm²/L', 0.2, 3, 0.1],
      ];
      return [['T', 'Bath temperature', 'T', '°C', 20, 70, 1], ['pH', 'pH', 'pH', '', 11.5, 13.2, 0.1]];
    case 'displace': return [['T', 'Bath temperature', 'T', '°C', 60, 90, 1]];
    case 'dip': case 'spin': return [
      recipe.method === 'dip' ? ['U', 'Withdrawal speed', 'U', 'mm/s', 0.02, 10, 0.02] : ['rpm', 'Spin speed', 'ω', 'rpm', 500, 8000, 100],
      ['conc', 'Oxide in sol', 'c', 'mol/L', 0.1, 1, 0.05],
      ['r', 'Water/alkoxide ratio', 'r', '', 1, 16, 0.5],
      ['age', 'Sol aging at 50 °C', 't_age', 'days', 0, 21, 1],
      ['Tfire', 'Firing temperature', 'T_f', '°C', 25, 1000, 25],
      ['layers', 'Number of coatings', 'N', '', 1, 10, 1],
    ];
    case 'cbd': return [
      ['T', 'Bath temperature', 'T', '°C', 40, 90, 1], ['cd', 'Cd²⁺', 'c_Cd', 'mM', 0.3, 5, 0.1],
      ['tu', 'Thiourea', 'c_TU', 'mM', 2, 100, 0.5], ['nh3', 'Ammonia', 'c_NH₃', 'M', 0.2, 2.5, 0.05],
    ];
    case 'silar': return [
      ['tA', 'Cation dip', 't_c', 's', 2, 60, 1], ['tB', 'Anion dip', 't_a', 's', 2, 60, 1],
      ['rinse', 'Each rinse', 't_r', 's', 0, 60, 1], ['cycles', 'Cycles', 'N', '', 5, 150, 1],
    ];
    default: return [];
  }
}

// Colouring of porous (sulfuric acid) anodic alumina, applied after anodising
// and before sealing. hex is the shade shown in the app.
export const WET_ANODISE_COLOURS = {
  none: { label: 'None (clear)', kind: 'clear', hex: '#d3d8dd', detail: 'Clear oxide', sources: [] },
  dyeBlack: { label: 'Dye · Sanodal Black 2LW', kind: 'dye', hex: '#2a2c31', sources: ['heubach', 'jozefowicz'],
    detail: 'Organic dye adsorbed in the pores: 10 g/L (dark shade), pH 5.0–6.0 with sodium acetate and acetic acid, 25–60 °C, 10–35 min' },
  dyeRed: { label: 'Dye · Sanodal Red B3LW', kind: 'dye', hex: '#b3263a', sources: ['heubach', 'jozefowicz'],
    detail: 'Organic dye adsorbed in the pores: 5 g/L (dark shade), pH 5.0–6.0 acetate buffer, 25–60 °C, 10–35 min' },
  dyeYellow: { label: 'Dye · Sanodye Yellow 3GL', kind: 'dye', hex: '#e2b72c', sources: ['heubach', 'jozefowicz'],
    detail: 'Organic dye adsorbed in the pores: 3 g/L (dark shade), pH 5.0–6.0 acetate buffer, 25–60 °C, 10–35 min' },
  dyeGreen: { label: 'Dye · Sanodure Green LWN', kind: 'dye', hex: '#2f8f5a', sources: ['heubach', 'jozefowicz'],
    detail: 'Organic dye adsorbed in the pores: 1 g/L (dark shade), pH 5.0–6.0 acetate buffer, 25–60 °C, 10–35 min' },
  snChampagne: { label: 'Electrolytic · SnSO₄ + H₂SO₄, 20–25 s', kind: 'electrolytic', hex: '#cbb48d', sources: ['grubbs'],
    detail: 'Two-step colouring: AC in tin sulfate and sulfuric acid at 21–24 °C deposits tin in the pore bottoms; 20–25 s gives champagne' },
  snBlack: { label: 'Electrolytic · SnSO₄ + H₂SO₄, 9–10 min', kind: 'electrolytic', hex: '#211d1a', sources: ['grubbs'],
    detail: 'Two-step colouring: AC in tin sulfate and sulfuric acid at 21–24 °C; 9–10 min fills the pore bottoms with tin and gives black' },
  snGold: { label: 'Electrolytic · SnSO₄ + thiosulfate, 3 min', kind: 'electrolytic', hex: '#c39434', sources: ['snGoldPatent'],
    detail: 'SnSO₄ ≥ 1.5 g/L (3–30 g/L preferred) with 0.5–3 g/L thiosulfate and 7–25 g/L formaldehyde, pH ≤ 1.5, 20 °C, AC 12.5 V for 3 min: deep gold' },
  niBronze: { label: 'Electrolytic · Ni sulfamate, 2 min', kind: 'electrolytic', hex: '#8f6d47', sources: ['niPatent'],
    detail: 'Nickel sulfamate 220 g/L and boric acid 27 g/L, pH 4.5, 20–25 °C, DC 0.4 A/dm² for 2 min: light bronze (5 min at 0.2–0.8 A/dm²: deep bronze)' },
  cuRed: { label: 'Electrolytic · CuSO₄ + H₂SO₄', kind: 'electrolytic', hex: '#7c2f2c', sources: ['grubbs'], illustrative: true,
    detail: 'Copper deposited in the pore bottoms by AC gives red to maroon shades (shade illustrative)' },
  fao: { label: 'Dip · ferric ammonium oxalate 20 g/L', kind: 'dip', hex: '#c9a03c', sources: ['pearlstein', 'stiller'],
    detail: 'Freshly anodised part in 20 g/L ferric ammonium oxalate, pH 5.0, 50 °C: iron(III) hydroxide forms in the pores, metallic gold' },
  coMn: { label: 'Dip · cobalt acetate, then KMnO₄', kind: 'dip', hex: '#7b5b3c', sources: ['stiller'], illustrative: true,
    detail: 'Pores soaked with cobalt acetate, then reacted with potassium permanganate to a cobalt–manganese oxide: bronze (shade illustrative)' },
};

export function wetOptions(recipeId) {
  const recipe = WET_RECIPES[recipeId];
  const agitation = ['agitation', 'Agitation', Object.entries(WET_AGITATION).map(([k, a]) => [k, a.label])];
  switch (recipe.method) {
    case 'dc':
      if (recipe.metal === 'Ag') return [['complex', 'Complexing agent', Object.entries(WET_SILVER_COMPLEX).map(([k, c]) => [k, c.label])], agitation];
      return [['additives', 'Additives', [['none', 'None'], ['chloride', recipe.metal === 'Cu' ? 'Chloride only' : 'Wetting agent only'], ['full', 'Brightener and leveller']]], agitation];
    case 'pulse': return [['additives', 'Additives', [['none', 'None'], ['chloride', 'Chloride only']]], agitation];
    case 'anodize': return [
      ...(recipe.control === 'current' ? [['colour', 'Colouring', Object.entries(WET_ANODISE_COLOURS).map(([k, c]) => [k, c.label])]] : []),
      ...(recipe.control === 'barrier' ? [] : [['seal', 'Sealing', [['none', 'None'], ['water', 'Hot water, 96–100 °C'], ['nickel', 'Hot water + nickel acetate']]]]),
    ];
    case 'eless':
      return recipe.metal === 'Ni'
        ? [['activation', 'Surface activation', [['none', 'None'], ['pd', 'SnCl₂ then PdCl₂']]], ['heat', 'Heat treatment', [['none', 'As plated'], ['h400', '400 °C, 1 h']]]]
        : [['activation', 'Surface activation', [['none', 'None'], ['pd', 'SnCl₂ then PdCl₂']]]];
    case 'dip': case 'spin': return [['catalyst', 'Catalyst', [['acid', 'Acid (HCl, pH ≈ 2)'], ['base', 'Base (NH₃, pH ≈ 11)']]]];
    case 'cbd': return [['stir', 'Stirring', [['on', 'Stirred'], ['off', 'Not stirred']]]];
    default: return [];
  }
}

// ---------------------------------------------------------------------------
// Electroplating

// Cathode kinetics: Butler–Volmer (cathodic branch) in series with mass transport
// (Koutecký–Levich), plus hydrogen evolution on the growing metal. Returns the
// cathode potential E (V vs SHE) and the partial current densities (A/m²) at total j.
function wetCathode(recipe, { j, jL, kelvin, Eeq }) {
  const f = WET_F / (WET_R * kelvin);
  const EeqH = -0.0592 * recipe.pH * kelvin / 298.15;
  const metal = (E) => {
    const eta = Eeq - E;
    if (eta <= 0) return 0;
    const jk = recipe.j0 * (Math.exp(recipe.alpha * recipe.z * f * eta) - Math.exp(-(1 - recipe.alpha) * recipe.z * f * eta));
    return jk * jL / (jk + jL);
  };
  const hydrogen = (E) => (E < EeqH ? recipe.j0H * Math.exp(0.5 * f * (EeqH - E)) : 0);
  let lo = Eeq - 3, hi = Eeq;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (metal(mid) + hydrogen(mid) > j) lo = mid; else hi = mid;
  }
  const E = (lo + hi) / 2;
  const jm = Math.min(metal(E), j);
  return { E, jm, jH: Math.max(0, j - jm), EeqH };
}

function wetPlatingCore(settings, recipe, j, limitFactor = 1) {
  const kelvin = wetKelvin(settings.T);
  const complex = recipe.metal === 'Ag' ? WET_SILVER_COMPLEX[settings.complex ?? 'cyanide'] : null;
  const E0 = complex ? complex.E0 : recipe.E0;
  const D = wetDiffusion(complex ? complex.D25 : recipe.D25, settings.T);
  const delta = WET_AGITATION[settings.agitation ?? 'still'].delta;
  const jL = recipe.z * WET_F * D * recipe.c / delta;
  const Eeq = E0 + (WET_R * kelvin / (recipe.z * WET_F)) * Math.log(recipe.c / 1000);
  const r = { ...recipe, j0: recipe.j0 * (complex && complex !== WET_SILVER_COMPLEX.none ? 0.1 : 1) * Math.exp(-3e4 / WET_R * (1 / kelvin - 1 / 298.15)) };
  const cath = wetCathode(r, { j, jL: jL * limitFactor, kelvin, Eeq });
  return { kelvin, D, delta, jL, Eeq, E0, complex, ...cath };
}

function wetQuality(ratio) {
  if (ratio < 0.6) return { key: 'good', label: 'Compact, fine grained', note: 'Rule of thumb: j/j_L below about 0.6 gives compact deposits (boundary illustrative).' };
  if (ratio < 0.9) return { key: 'nodular', label: 'Rougher, nodular', note: 'Close to the limiting current the deposit roughens and grows nodules.' };
  return { key: 'burnt', label: 'Burnt (powdery, dendritic)', note: 'Above the limiting current hydrogen is evolved and the deposit becomes powdery or dendritic.' };
}

// Cell voltage terms for a soluble anode of the same metal (ΔEa = ΔEc).
function wetCellVoltage(settings, recipe, core, j) {
  const kappa = recipe.kappa25 * (1 + 0.02 * (settings.T - 25));
  const IR = j * (settings.gap / 100) / kappa;
  const etaC = core.Eeq - core.E;
  const etaA = (WET_R * core.kelvin / (recipe.alpha * recipe.z * WET_F)) * Math.asinh(j / (2 * recipe.j0));
  return { kappa, IR, etaC, etaA, total: etaC + etaA + IR };
}

// Haring–Blum cell: cathodes at distances d and 5d, same applied voltage, mean current j.
export function wetHaringBlum(settings, recipe, j, ratio = 5) {
  const d1 = settings.gap / 100, d2 = ratio * d1;
  const kappa = recipe.kappa25 * (1 + 0.02 * (settings.T - 25));
  const voltage = (jj) => { const c = wetPlatingCore(settings, recipe, jj); return { U: (c.Eeq - c.E) + jj * d1 / kappa, c }; };
  const farVoltage = (jj) => { const c = wetPlatingCore(settings, recipe, jj); return { U: (c.Eeq - c.E) + jj * d2 / kappa, c }; };
  // find j1 such that j2 (from equal voltage) satisfies (j1 + j2)/2 = j
  const j2For = (U) => { let lo = 0, hi = 50 * j + 1; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (farVoltage(m).U > U) hi = m; else lo = m; } return (lo + hi) / 2; };
  let lo = j, hi = 2 * j;
  for (let i = 0; i < 40; i++) {
    const j1 = (lo + hi) / 2;
    const j2 = j2For(voltage(j1).U);
    if ((j1 + j2) / 2 > j) hi = j1; else lo = j1;
  }
  const j1 = (lo + hi) / 2, j2 = 2 * j - j1;
  const m1 = wetPlatingCore(settings, recipe, j1).jm, m2 = wetPlatingCore(settings, recipe, Math.max(j2, 1e-6)).jm;
  const M = m1 / Math.max(m2, 1e-9);
  return { j1, j2, M, L: ratio, S: 100 * (ratio - M) / (ratio + M - 2) };
}

// Hull cell (267 mL): j = I (5.10 − 5.24 log₁₀ L), L in cm from the high-current end, j in A/dm².
export function wetHullCurrent(I, Lcm) {
  return Math.max(0, I * (5.10 - 5.24 * Math.log10(Lcm)));
}

// Pulsating diffusion layer (Ibl): δp ≈ √(2 D t_on); peak limiting current
// i_pL = i_L / (δp/δ + θ (1 − δp/δ)).
export function wetPulseLimit(jL, delta, D, tOn, duty) {
  const deltaP = Math.min(delta, Math.sqrt(2 * D * tOn));
  const x = deltaP / delta;
  return { deltaP, jpL: jL / (x + duty * (1 - x)) };
}

// ---------------------------------------------------------------------------
// Anodisation

export function wetAnodize(settings, recipe) {
  const out = {};
  const dens = 3.0e3 * (1 - 0.15); // porous anodic oxide, kg/m³ (cell wall ≈ 3.0 g/cm³)
  const faraday = (jAm2) => 0.75 * jAm2 * 0.10196 / (6 * WET_F * dens); // m/s, 75 % efficiency
  if (recipe.control === 'current') {
    out.j = settings.j;
    out.U = 10.5 + 3.5 * settings.j - 0.2 * (settings.T - 20);
    out.porosity = wetClamp(0.12 + 0.008 * (settings.T - 10), 0.08, 0.35);
    out.v = faraday(settings.j * 100);
    out.hard = settings.T <= 5 && settings.j >= 2.5;
  } else if (recipe.control === 'voltage') {
    out.U = settings.U;
    out.j = 0.15 * Math.exp(0.08 * (settings.U - 40)) * Math.exp(0.045 * (settings.T - 5));
    out.porosity = 0.10 + 0.004 * Math.max(0, settings.T - 5);
    out.v = faraday(out.j * 100);
  } else {
    out.U = settings.U;
    out.barrierNm = 1.3 * settings.U;
    out.porosity = 0;
    out.j = 0.01;
    out.v = 0;
  }
  out.Dint = 2.5 * out.U; // nm
  out.Dp = out.porosity > 0 ? out.Dint * Math.sqrt(2 * Math.sqrt(3) * out.porosity / Math.PI) : 0;
  out.barrier = out.barrierNm ?? 1.2 * out.U;
  const [a, b] = recipe.orderV ?? [0, 0];
  const miss = out.U < a ? a - out.U : out.U > b ? out.U - b : 0;
  out.order = recipe.control === 'barrier' ? 0 : Math.exp(-((miss / (recipe.control === 'voltage' ? 5 : 4)) ** 2)) * (settings.substrate === 'al99' ? 1 : 0.45);
  out.vUmMin = out.v * 6e7;
  return out;
}

// ---------------------------------------------------------------------------
// Electroless

// Ni–P: rate ≈ 15 µm/h near 85–95 °C (Chintada et al.); first order in hypophosphite
// (Gutzeit, via Mallory); Pb²⁺ above ≈ 2 ppm suppresses plating (Mallory).
// The 60 kJ/mol activation energy and the pH slope are illustrative.
export function wetElectrolessNi(settings) {
  const T = wetKelvin(settings.T);
  const arrh = Math.exp(-60000 / WET_R * (1 / T - 1 / wetKelvin(90)));
  const stab = 1 / (1 + (settings.lead / 2.5) ** 4);
  const rate = 15 * arrh * (settings.hypo / 30) * 10 ** (0.25 * (settings.pH - 4.8)) * stab; // µm/h
  const P = wetClamp(11 - 4 * (settings.pH - 4.5), 2, 13);
  const instability = Math.exp((settings.T - 90) / 3.5) * 10 ** (0.9 * (settings.pH - 4.8)) * settings.load * (settings.hypo / 30) / (0.25 + settings.lead);
  return { rate, P, instability, stab, arrh };
}

export function wetElectrolessCu(settings) {
  const T = wetKelvin(settings.T);
  const rate = 3 * Math.exp(-50000 / WET_R * (1 / T - 1 / wetKelvin(45))) * 10 ** (0.6 * (settings.pH - 12.5)); // µm/h, illustrative scale
  const instability = Math.exp((settings.T - 60) / 5) * 10 ** (1.2 * (settings.pH - 12.8));
  return { rate, instability };
}

// Immersion gold: self-limiting, h = h_max (1 − exp(−t/τ)), h_max ≈ 0.1 µm (illustrative τ).
export function wetImmersionGold(settings, minutes) {
  const tau = 6 * Math.exp(50000 / WET_R * (1 / wetKelvin(settings.T) - 1 / wetKelvin(85)));
  const hMax = settings.substrate === 'copper' ? 0.06 : 0.1; // µm
  return { tau, hMax, h: hMax * (1 - Math.exp(-minutes / tau)) };
}

// ---------------------------------------------------------------------------
// Sol-gel

// Brinker et al. (1991), Table I: porosity of acid-catalysed silica films after aging the sol at 50 °C, pH 3.
const wetAgingPorosity = [[0, 0], [3, 0.16], [14, 0.33], [21, 0.52]];
export function wetAgedPorosity(days) {
  for (let i = 1; i < wetAgingPorosity.length; i++) {
    const [d0, p0] = wetAgingPorosity[i - 1], [d1, p1] = wetAgingPorosity[i];
    if (days <= d1) return p0 + (days - d0) / (d1 - d0) * (p1 - p0);
  }
  return wetAgingPorosity.at(-1)[1];
}

// Lorentz–Lorenz mixing of oxide, air and (optionally) residual organics (n ≈ 1.45).
export function wetPorousIndex(nDense, porosity, organics = 0, nOrganic = 1.45) {
  const ll = (n) => (n ** 2 - 1) / (n ** 2 + 2);
  const L = ll(nDense) * (1 - porosity) * (1 - organics) + ll(nOrganic) * organics;
  return Math.sqrt((1 + 2 * L) / (1 - L));
}

// Gelation time trend (illustrative): slow with too little
// water (incomplete hydrolysis) and with much water (dilution); more ethanol slows gelation.
export function wetGelTime(r, ethanol) {
  return 24 * (1 + ethanol / 4) * (8 / r + r / 8) / 2; // hours
}

export function wetSolGel(settings, recipe) {
  const ox = recipe.oxide;
  const phi = settings.conc * 1000 * ox.M / 1000 / ox.rho; // oxide volume fraction in the sol
  const gel = wetGelTime(settings.r, settings.ethanol);
  const ageHours = settings.age * 24;
  const eta = 2.0e-3 / Math.max(0.15, 1 - ageHours / (gel * 6)); // Pa s; rises as the sol ages
  const gamma = 0.022, rho = 820, g = 9.81;
  let wet;
  if (recipe.method === 'dip') {
    const U = settings.U / 1000;
    const ll = 0.94 * (eta * U) ** (2 / 3) / (gamma ** (1 / 6) * Math.sqrt(rho * g)); // Landau–Levich
    const capillary = 6e-11 / U; // evaporation-fed capillary regime (Faustini et al.), illustrative constant
    wet = ll + capillary;
  } else {
    const omega = settings.rpm * 2 * Math.PI / 60;
    const e = 1.0e-6 * Math.sqrt(omega / 314); // solvent evaporation rate, m/s (illustrative), e ∝ ω^(1/2)
    wet = (3 * eta * e / (2 * rho * omega ** 2)) ** (1 / 3); // Meyerhofer: wet layer when evaporation takes over, h ∝ ω^(−1/2)
  }
  const dried = recipe.formula === 'SiO₂'
    ? (settings.catalyst === 'acid' ? wetAgedPorosity(settings.age) : 0.36)
    : (settings.catalyst === 'acid' ? 0.12 : 0.35);
  const organics = 0.3 * Math.max(0, 1 - settings.Tfire / 500); // residual water and organics, volume fraction
  const densify = recipe.formula === 'SiO₂' ? 800 : 450;
  const porosity = settings.Tfire > densify ? dried * Math.exp(-(settings.Tfire - densify) / (recipe.formula === 'SiO₂' ? 90 : 250)) : dried;
  const perLayer = wet * phi / (1 - porosity) / (1 - organics);
  const thickness = perLayer * settings.layers; // m, one side
  const nDense = recipe.formula === 'TiO₂' ? (settings.Tfire >= 400 ? ox.n : 2.1) : ox.n;
  const n = wetPorousIndex(nDense, porosity, organics);
  const critical = (recipe.formula === 'SiO₂' ? 0.5e-6 : 0.15e-6) * (settings.Tfire < 150 ? 3 : 1);
  const phase = recipe.formula === 'SiO₂'
    ? (settings.Tfire > 1000 ? 'Crystallising' : 'Amorphous silica')
    : settings.Tfire < 380 ? 'Amorphous titania' : settings.Tfire < 750 ? 'Anatase' : 'Anatase + rutile';
  return { phi, gel, eta, wet, porosity, organics, perLayer, thickness, n, nDense, critical, cracked: perLayer > critical, phase };
}

// ---------------------------------------------------------------------------
// Chemical bath deposition of CdS

// Cumulative Cd–NH₃ stability constants (log β₁…β₄ = 2.55, 4.56, 5.90, 6.74) and
// Ksp(Cd(OH)₂) = 7.2 × 10⁻¹⁵ (CRC). Ammonia sets [OH⁻] through Kb = 1.8 × 10⁻⁵.
const wetCdBeta = [2.55, 4.56, 5.90, 6.74].map((x) => 10 ** x);
export function wetCdSpeciation(cdM, nh3M) {
  const sum = 1 + wetCdBeta.reduce((s, b, i) => s + b * nh3M ** (i + 1), 0);
  const free = cdM / sum;
  const oh = Math.sqrt(1.8e-5 * nh3M);
  const pH = 14 + Math.log10(oh);
  const S = free * oh * oh / 7.2e-15; // saturation with respect to Cd(OH)₂
  return { free, fraction: 1 / sum, oh, pH, S };
}

// Growth: Ea ≈ 85 kJ/mol (Ortega-Borges & Lincot). Rate scale, induction time and
// the depletion constant are illustrative, set so that the reference bath (1.5 mM Cd²⁺,
// 7.5 mM thiourea, 1.5 M NH₃, 65 °C) gives a few tens of nm in 10–20 min.
export function wetCbd(settings) {
  const sp = wetCdSpeciation(settings.cd / 1000, settings.nh3);
  const ref = wetCdSpeciation(1.5e-3, 1.5);
  const arr = Math.exp(-85000 / WET_R * (1 / wetKelvin(settings.T) - 1 / wetKelvin(65)));
  const drive = Math.sqrt(sp.S / ref.S);
  const rate = 4.5 * arr * (settings.tu / 7.5) ** 0.6 * Math.min(drive, 6) * (settings.cd / 1.5) ** 0.3; // nm/min
  const homogeneous = arr * (settings.tu / 7.5) * Math.max(sp.S / ref.S, 0.05) ** 1.0 * (settings.stir === 'on' ? 1 : 1.3);
  const tau = 18 / homogeneous; // min, bath depletion time
  const induction = 3 / (arr * Math.sqrt(settings.tu / 7.5));
  const hInf = rate * tau * Math.min(1, settings.cd / 0.8);
  const mode = sp.S < 0.05 ? { key: 'slow', label: 'Ion-by-ion, very slow' }
    : sp.S < 3 ? { key: 'ion', label: 'Ion-by-ion, dense and adherent' }
      : sp.S < 30 ? { key: 'cluster', label: 'Hydroxide-mediated, rougher' }
        : { key: 'powder', label: 'Bulk precipitation, powdery' };
  return { ...sp, rate, tau, induction, hInf, mode, arr };
}
export function wetCbdThickness(c, minutes) {
  if (minutes <= c.induction) return 0;
  return c.hInf * (1 - Math.exp(-(minutes - c.induction) / c.tau));
}

// SILAR: growth per cycle saturates with dip times (illustrative ≈ 1 nm per cycle);
// short rinses leave loosely held ions that precipitate as powder.
export function wetSilar(settings) {
  const gpc = 1.0 * (1 - Math.exp(-settings.tA / 8)) * (1 - Math.exp(-settings.tB / 8));
  const loose = Math.exp(-settings.rinse / 6);
  return { gpc: gpc * (1 + 0.8 * loose), loose, cycleTime: settings.tA + settings.tB + 2 * settings.rinse };
}

// ---------------------------------------------------------------------------
// Rates for the current settings

export function wetRates(settings) {
  const recipe = WET_RECIPES[settings.recipe];
  const out = { recipe, notes: [], warnings: [], illustrative: false };
  switch (recipe.method) {
    case 'dc': case 'pulse': {
      const pulse = recipe.method === 'pulse';
      const duty = pulse ? settings.duty / 100 : 1;
      const tOn = pulse ? 10 ** settings.logTon * 1e-6 : Infinity;
      const base = wetPlatingCore(settings, recipe, 1);
      const jPeak = (pulse ? settings.jp : settings.j) * 100;
      let jLimit = base.jL;
      if (pulse) Object.assign(out, wetPulseLimit(base.jL, base.delta, base.D, tOn, duty), { tOn, duty });
      if (pulse) jLimit = out.jpL;
      const core = wetPlatingCore(settings, recipe, jPeak, pulse ? out.jpL / base.jL : 1);
      Object.assign(out, core, { j: jPeak, jAvg: jPeak * duty, jLimit });
      out.eff = core.jm / jPeak;
      out.ratio = core.jm / jLimit;
      out.load = jPeak / jLimit;
      out.quality = wetQuality(out.load);
      out.v = out.eff * jPeak * duty * recipe.M / 1000 / (recipe.z * WET_F * recipe.rho);
      out.cell = wetCellVoltage(settings, recipe, core, jPeak);
      out.film = recipe.film;
      if (out.load > 0.9) out.warnings.push('Above the limiting current: hydrogen bubbles, burnt and powdery deposit.');
      if (recipe.metal === 'Cu' && settings.substrate === 'steel') out.warnings.push('Iron is less noble than copper: in the acid bath copper deposits by displacement before current flows and adheres badly. Use an alkaline (cyanide) copper strike first.');
      if (recipe.metal === 'Ag') {
        const cx = WET_SILVER_COMPLEX[settings.complex];
        if (settings.substrate !== 'steel' && cx.E0 > 0.337 - 0.05) out.warnings.push(`E° = ${cx.E0.toFixed(2)} V is above Cu²⁺/Cu (+0.34 V): silver deposits by displacement on the copper alloy and adheres badly. A stronger complex lowers E°.`);
        if (settings.complex === 'none') out.warnings.push('Uncomplexed Ag⁺ gives coarse, dendritic deposits.');
        if (settings.complex === 'cyanide') out.notes.push('Cyanide baths are toxic: ventilation and waste treatment needed.');
      }
      if (recipe.metal !== 'Ag' && settings.additives === 'none') out.notes.push('Without additives the deposit is matt and coarse grained.');
      const coarse = recipe.metal === 'Ag'
        ? (settings.complex === 'none' ? 4 : settings.complex === 'cyanide' ? 0.3 : 0.6)
        : (settings.additives === 'full' ? 0.3 : settings.additives === 'chloride' ? 1.5 : 4);
      out.grain = coarse / (pulse ? Math.sqrt(Math.max(1, settings.jp / 4)) : 1); // µm, illustrative
      break;
    }
    case 'anodize': {
      Object.assign(out, wetAnodize(settings, recipe));
      out.film = recipe.film;
      if (recipe.control === 'current' && settings.T > 25) out.warnings.push('Warm sulfuric acid dissolves the pore walls: soft, powdery oxide.');
      if (out.hard) out.notes.push('Hard anodising conditions (≤ 5 °C, high current): dense, wear-resistant oxide.');
      if (recipe.control === 'barrier' && settings.U > 450) out.warnings.push('Approaching dielectric breakdown: sparks and local burning.');
      const colour = WET_ANODISE_COLOURS[settings.colour] ?? WET_ANODISE_COLOURS.none;
      if (colour.kind === 'dye' && settings.seal === 'none') out.warnings.push('Unsealed: the dye bleeds out and fades. Seal after dyeing, preferably with nickel acetate.');
      else if (colour.kind !== 'clear' && settings.seal === 'none') out.notes.push('Seal after colouring to close the pores against staining and corrosion.');
      if (colour.kind === 'dye') out.notes.push('Organic dyes fade in sunlight faster than metal deposits from electrolytic colouring.');
      if (colour.illustrative) out.notes.push('The shade of this colouring is illustrative: the source gives no bath data for it.');
      if (recipe.control !== 'barrier' && settings.substrate !== 'al99') out.notes.push('Alloying elements and impurities disturb the pore order.');
      break;
    }
    case 'eless': {
      const r = recipe.metal === 'Ni' ? wetElectrolessNi(settings) : wetElectrolessCu(settings);
      Object.assign(out, r);
      const catalytic = recipe.metal === 'Ni' ? ['steel', 'alu'].includes(settings.substrate) : false;
      out.started = catalytic || settings.activation === 'pd';
      if (!out.started) {
        out.rate = 0;
        out.warnings.push(recipe.metal === 'Ni' && settings.substrate === 'copper'
          ? 'Copper does not catalyse hypophosphite oxidation. Activate with Pd or touch with a steel wire to start.'
          : 'The surface is not catalytic. Etch it and activate with SnCl₂/PdCl₂ to seed Pd nuclei.');
      }
      if (r.instability > 4) out.warnings.push('Bath decomposition likely: black nickel particles plate out in the solution.');
      else if (r.instability > 1.5) out.notes.push('Bath near its stability limit. Keep temperature, pH and loading lower or add stabiliser.');
      if (recipe.metal === 'Ni' && settings.lead > 2.5) out.warnings.push('Too much stabiliser poisons the catalytic surface and plating slows or stops.');
      out.v = out.rate * 1e-6 / 3600;
      out.film = recipe.film;
      out.illustrative = true;
      break;
    }
    case 'displace': {
      out.film = recipe.film;
      out.v = 0;
      out.illustrative = true;
      break;
    }
    case 'dip': case 'spin': {
      Object.assign(out, wetSolGel(settings, recipe));
      out.film = recipe.film;
      if (out.cracked && settings.Tfire >= 150) out.warnings.push(`Each coating is ${(out.perLayer * 1e9).toFixed(0)} nm, above the ≈ ${(out.critical * 1e9).toFixed(0)} nm critical thickness: the film cracks during drying and firing. Use thinner coatings.`);
      if (settings.age * 24 > out.gel) out.warnings.push('The sol has gelled in the container and can no longer be coated.');
      if (recipe.method === 'dip' && settings.U < 0.1) out.notes.push('Very slow withdrawal: evaporation at the meniscus feeds the film (capillary regime).');
      break;
    }
    case 'cbd': {
      Object.assign(out, wetCbd(settings));
      out.film = recipe.film;
      if (out.mode.key === 'powder') out.warnings.push('The bath turns milky: CdS and Cd(OH)₂ precipitate in the solution and the film is powdery. Add ammonia or lower the Cd²⁺ concentration.');
      if (out.mode.key === 'slow') out.notes.push('So much ammonia binds Cd²⁺ that growth almost stops.');
      out.illustrative = true;
      break;
    }
    case 'silar': {
      Object.assign(out, wetSilar(settings));
      out.film = recipe.film;
      if (out.loose > 0.3) out.warnings.push('Rinses too short: loosely held ions react in the next beaker and give powdery CdS.');
      out.illustrative = true;
      break;
    }
    default: break;
  }
  return out;
}

// Thickness (nm) after a process time (min) or cycle count.
export function wetThickness(settings, rates, minutes) {
  const m = rates.recipe.method;
  if (m === 'dip' || m === 'spin') return rates.thickness * 1e9;
  if (m === 'silar') return rates.gpc * settings.cycles;
  if (m === 'cbd') return wetCbdThickness(rates, minutes);
  if (m === 'displace') return wetImmersionGold(settings, minutes).h * 1000;
  if (m === 'anodize' && rates.recipe.control === 'barrier') return rates.barrierNm * (1 - Math.exp(-minutes / 1.5));
  return rates.v * 1e9 * 60 * minutes;
}

export function wetDefaultMinutes(recipeId) {
  const m = WET_RECIPES[recipeId].method;
  return { dc: 30, pulse: 30, anodize: 30, eless: 60, displace: 15, cbd: 20, silar: 0, dip: 0, spin: 0 }[m] ?? 30;
}

// ------------------------------------------------------------ morphology input
// Inputs for the Atom Shop's lattice growth model (Morphology and Lightbox views).
// Ions reach the surface by diffusion, so arrival is nearly isotropic. The
// mappings below are teaching choices (illustrative) that follow the trends in
// the cited sources: additives and j well below j_L give smooth,
// fine-grained deposits; near j_L deposits roughen; high-P electroless Ni–P is
// amorphous as plated (Mallory and Hajdu); liquid sol-gel films level by surface
// tension; cluster growth in CBD gives rough, porous films (Lincot).
const wetLimit = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const WET_AFFINITY = { seed: .8, copper: .8, brass: .75, niP: .8, steel: .66, alu: .6, al99: .6, al1050: .6, al6061: .6, abs: .3, pcb: .3, glass: .36, fto: .5, cigs: .55, si: .45, oxide: .36 };

export function wetGrowthConditions(settings, rates) {
  const recipe = rates.recipe;
  const base = { angularSpread: 1.1, affinity: WET_AFFINITY[settings.substrate] ?? .5, amorphous: false, single: false, theta: null, dose: 0 };
  switch (recipe.method) {
    case 'dc': case 'pulse': {
      const smooth = recipe.metal === 'Ag'
        ? { none: 1.5, cyanide: 10 }[settings.complex] ?? 6
        : { full: 12, chloride: 5 }[settings.additives] ?? 2;
      const load = Math.min(.98, rates.load ?? rates.ratio ?? 0);
      const hops = wetLimit(smooth * (1 - load) ** 1.5 + .05, .04, 17);
      const seeds = Math.round(wetLimit(8 + 14 / Math.sqrt(rates.grain ?? 1), 10, 60));
      return { conditions: { ...base, hops, seeds }, basis: `${rates.quality.label} deposit. Smoothness from additives and j/j_L; grain density from the grain-size estimate.` };
    }
    case 'anodize':
      return { conditions: { ...base, hops: 17, angularSpread: .1, affinity: .92, amorphous: true }, pores: recipe.control !== 'barrier',
        basis: recipe.control === 'barrier' ? 'Dense amorphous barrier oxide.' : 'Amorphous porous oxide.' };
    case 'eless': {
      const amorphous = recipe.metal === 'Ni' && rates.P >= 10.5 && settings.heat === 'none';
      return { conditions: { ...base, hops: 3, amorphous, seeds: 60 },
        basis: recipe.metal === 'Ni'
          ? (amorphous ? `Ni–P with ${rates.P.toFixed(1)} wt% P is amorphous as plated, with a nodular surface.` : settings.heat === 'none' ? `Ni–P with ${rates.P.toFixed(1)} wt% P is microcrystalline, with a nodular surface.` : 'Heat treatment crystallises Ni and Ni₃P.')
          : 'Fine-grained electroless copper.' };
    }
    case 'displace':
      return { conditions: { ...base, hops: 1.5, seeds: 60, affinity: .8 }, basis: 'Thin gold that follows the nickel surface.' };
    case 'dip': case 'spin': {
      const crystalline = recipe.formula === 'TiO₂' && settings.Tfire >= 380;
      return { conditions: { ...base, hops: 17, angularSpread: 0, affinity: .9, amorphous: !crystalline, seeds: 60 },
        basis: crystalline ? 'Nanocrystalline anatase after firing. Nanometre pores are below the grid resolution.' : 'Amorphous oxide. The liquid film levels by surface tension; nanometre pores are below the grid resolution.' };
    }
    case 'cbd': {
      const key = rates.mode?.key ?? 'ion';
      const hops = { slow: 4, ion: 4, cluster: .6, powder: .15 }[key];
      return { conditions: { ...base, hops, angularSpread: key === 'ion' || key === 'slow' ? 1.1 : 1.4, seeds: 60 }, basis: `${rates.mode?.label ?? 'Ion-by-ion'} growth of nanocrystalline CdS.` };
    }
    case 'silar':
      return { conditions: { ...base, hops: wetLimit(3 * (1 - (rates.loose ?? 0)) + .2, .2, 4), seeds: 60 },
        basis: (rates.loose ?? 0) > .2 ? 'Short rinses leave loosely bound particles: rougher film.' : 'Layer-by-layer growth of nanocrystalline CdS.' };
    default:
      return { conditions: { ...base, hops: 3 }, basis: '' };
  }
}

// Reduced-order CVD models for The Reaction Room.
// Symbols of the 2-step (Grove) model: J_d, J_r, J_ss, C_g, C_s,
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
  ohring: { label: 'Ohring · Materials Science of Thin Films, ch. 6, CVD (Academic Press 2002)', href: 'https://doi.org/10.1016/B978-012524975-1/50010-0' },
  bloem: { label: 'Bloem · Gas phase diffusion and surface reactions in the CVD of silicon, Pure Appl. Chem. 50 (1978) 435', href: 'https://joomla.iupac.org/publications/pac/1978/pdf/5005x0435.pdf' },
  eversteyn: { label: 'Eversteyn et al. · Stagnant layer model for Si epitaxy from silane in a horizontal reactor, J. Electrochem. Soc. 117 (1970) 925', href: 'https://doi.org/10.1149/1.2407685' },
  grove: { label: 'Grove · Physics and Technology of Semiconductor Devices (Wiley 1967): the 2-step CVD model' },
  janaf: { label: 'NIST-JANAF Thermochemical Tables, 4th ed. (Chase 1998)', href: 'https://janaf.nist.gov/' },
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
  holzer: { label: 'Holzer · Deposition of SiO₂ (TU Wien thesis, 2.4.2): 10–100 nm/min', href: 'https://www.iue.tuwien.ac.at/phd/holzer/node42.html' },
  mitLto: { label: 'MIT MTL · LPCVD LTO SOP: 425 °C, 200 mTorr, ≈ 7 nm/min', href: 'https://mtlsites.mit.edu/fabrication/sops/tube6c-LTO.html' },
  waterlooLto: { label: 'Univ. Waterloo QNFCF · LPCVD LTO, 400–450 °C', href: 'https://uwaterloo.ca/quantum-nano-fabrication-and-characterization-facility/qnc-lab-equipment/lpcvd-lto' },
  gatechTeos: { label: 'Georgia Tech IEN · LPCVD TEOS oxide: 625–725 °C, 20–25 nm/min', href: 'https://cleanroom.gatech.edu/articles/213' },
  dtuTeos: { label: 'DTU Nanolab · LPCVD TEOS: 725 °C, 190 mTorr, 10.5 nm/min', href: 'https://labadviser.nanolab.dtu.dk/index.php?oldid=7336' },
  heitzinger: { label: 'Heitzinger · TEOS deposition mechanism (TU Wien thesis)', href: 'https://iue.tuwien.ac.at/phd/heitzinger/node82.html' },
  pykaW: { label: 'Pyka · Tungsten CVD rate law, Eₐ = 68.4 kJ/mol (TU Wien thesis)', href: 'https://www.iue.tuwien.ac.at/phd/pyka/node73.html' },
  ucsbOx: { label: 'UCSB Nanofab · PECVD SiO₂ standard recipe: 250 °C, 35 nm/min, n = 1.46', href: 'https://wiki.nanofab.ucsb.edu/w/images/6/6e/PECVD1-SiO2-standard_recipe_2014.pdf' },
  ucsbOxAdv: { label: 'UCSB Nanofab · Advanced PECVD SiO₂ at 300 °C: 28 nm/min, n = 1.472', href: 'https://wiki.nanofab.ucsb.edu/w/images/d/d6/AdvPECVD_OXIDE_300C_standard_recipe.pdf' },
  upennAld: { label: 'UPenn Singh Center · ALD recipes (Al₂O₃, HfO₂, TiO₂): growth per cycle and purge times', href: 'https://www.engineering.upenn.edu/~nanosop/ALD_Recipes.htm' },
  wikiPc: { label: 'Wikipedia · Polycarbonate: Tg ≈ 147 °C, upper working temperature 115–130 °C', href: 'https://en.wikipedia.org/wiki/Polycarbonate' },
  wikiGlass: { label: 'Wikipedia · Soda–lime glass: Tg of flat glass 564 °C, annealing near 500 °C', href: 'https://en.wikipedia.org/wiki/Soda%E2%80%93lime_glass' },
  wikiSilane: { label: 'Wikipedia · Silane', href: 'https://en.wikipedia.org/wiki/Silane' },
  wikiDcs: { label: 'Wikipedia · Dichlorosilane', href: 'https://en.wikipedia.org/wiki/Dichlorosilane' },
  wikiWf6: { label: 'Wikipedia · Tungsten hexafluoride (vapour pressure after Cady and Hargreaves 1961)', href: 'https://en.wikipedia.org/wiki/Tungsten_hexafluoride' },
  wikiTeos: { label: 'Wikipedia · Tetraethyl orthosilicate', href: 'https://en.wikipedia.org/wiki/Tetraethyl_orthosilicate' },
  wikiTma: { label: 'Wikipedia · Trimethylaluminium', href: 'https://en.wikipedia.org/wiki/Trimethylaluminium' },
  wikiDez: { label: 'Wikipedia · Diethylzinc', href: 'https://en.wikipedia.org/wiki/Diethylzinc' },
  wikiTicl4: { label: 'Wikipedia · Titanium tetrachloride', href: 'https://en.wikipedia.org/wiki/Titanium_tetrachloride' },
  wikiTmga: { label: 'Wikipedia · Trimethylgallium', href: 'https://en.wikipedia.org/wiki/Trimethylgallium' },
  wikiArsine: { label: 'Wikipedia · Arsine', href: 'https://en.wikipedia.org/wiki/Arsine' },
  wikiTdmat: { label: 'Wikipedia · Tetrakis(dimethylamido)titanium', href: 'https://en.wikipedia.org/wiki/Tetrakis(dimethylamido)titanium' },
  nistTma: { label: 'NIST WebBook · Trimethylaluminium, Antoine equation (McCullough et al. 1963)', href: 'https://webbook.nist.gov/cgi/cbook.cgi?ID=C75241&Mask=4' },
  nistDez: { label: 'NIST WebBook · Diethylzinc, Antoine equation (Stull 1947)', href: 'https://webbook.nist.gov/cgi/cbook.cgi?ID=C557200&Mask=4' },
  nistTeos: { label: 'NIST WebBook · Tetraethyl silicate, Antoine equation (Stull 1947)', href: 'https://webbook.nist.gov/cgi/cbook.cgi?ID=C78104&Mask=4' },
  nistTicl4: { label: 'NIST WebBook · Titanium tetrachloride, Antoine equation (Luchinskii 1966)', href: 'https://webbook.nist.gov/cgi/cbook.cgi?ID=C7550450&Mask=4' },
  gordon: { label: 'Gordon et al. · A kinetic model for step coverage by ALD in narrow holes or trenches, Chem. Vap. Deposition 9 (2003) 73', href: 'https://doi.org/10.1002/cvde.200390005' },
  bergonzoSiO2: { label: 'Bergonzo and Boyd · Low temperature photodeposition of SiO₂ thin films from silane and oxygen using a xenon excimer lamp, J. Appl. Phys. 76 (1994) 4372', href: 'https://doi.org/10.1063/1.357326' },
  bergonzoSiN: { label: 'Bergonzo and Boyd · Low pressure photodeposition of silicon nitride films using a xenon excimer lamp, Appl. Phys. Lett. 63 (1993) 1757', href: 'https://doi.org/10.1063/1.110705' },
  kogelschatz: { label: 'Kogelschatz · Dielectric-barrier discharges: their history, discharge physics, and industrial applications, Plasma Chem. Plasma Process. 23 (2003) 1', href: 'https://doi.org/10.1023/A:1022470901385' },
  wikiAmmonia: { label: 'Wikipedia · Ammonia', href: 'https://en.wikipedia.org/wiki/Ammonia' },
  wikiOxygen: { label: 'Wikipedia · Oxygen', href: 'https://en.wikipedia.org/wiki/Oxygen' },
  kinnunen: { label: 'Kinnunen et al. · ZnO ALD from DEZ and H₂O, 30–200 °C (2021)', href: 'https://doi.org/10.3390/coatings11050542' },
};

// ---------------------------------------------------------------------------
// Techniques and methods

export const CVD_TECHNIQUES = {
  thermal: { label: 'Thermal CVD', methods: ['apcvd', 'lpcvd'] },
  stimulated: { label: 'Stimulated CVD', methods: ['pecvd', 'hwcvd', 'photo', 'excimer'] },
  delivery: { label: 'MOCVD', methods: ['bubbler', 'dli', 'aacvd'] },
  ald: { label: 'ALD', methods: ['ald'] },
};

export const CVD_METHODS = {
  apcvd: {
    family: 'thermal', label: 'APCVD', title: 'Atmospheric pressure CVD',
    summary: 'Gases flow over a heated susceptor at atmospheric pressure. Transport across the boundary layer competes with the surface reaction.',
    hardware: 'Cold-wall horizontal reactor. An RF coil heats the graphite susceptor.',
    recipes: ['siEpi', 'apSiO2'], profile: 'susceptor',
  },
  lpcvd: {
    family: 'thermal', label: 'LPCVD', title: 'Low pressure CVD',
    summary: 'Reduced total pressure speeds up transport across the boundary layer. Growth becomes reaction controlled, so temperature uniformity matters most.',
    hardware: 'Hot-wall tube furnace with three heater zones, or a cold-wall single-wafer chamber.',
    recipes: ['polySi', 'nitride', 'lto', 'teos', 'tungsten'], profile: 'tube',
  },
  pecvd: {
    family: 'stimulated', label: 'PECVD', title: 'Plasma-enhanced CVD',
    summary: 'Electrons in a plasma break up the precursor molecules, so the film grows at a much lower substrate temperature than in thermal CVD.',
    hardware: 'Parallel-plate reactor. The upper electrode is a gas showerhead.',
    recipes: ['pecvdSiN', 'pecvdSiO2', 'pecvdTiC'], profile: null,
  },
  hwcvd: {
    family: 'stimulated', label: 'Hot-wire CVD', title: 'Hot-wire CVD',
    summary: 'A very hot filament dissociates silane. The substrate stays cool, and most of the gas ends up in the film.',
    hardware: 'Filaments between the gas showerhead and a separately heated substrate.',
    recipes: ['hwSi'], profile: null,
  },
  photo: {
    family: 'stimulated', label: 'Photo-CVD (Hg-sensitised)', title: 'Hg-sensitised photo-CVD (253.7 nm)',
    summary: 'Ultraviolet light supplies the activation energy. In mercury-sensitised CVD, excited Hg atoms pass their energy to the reactant gases.',
    hardware: 'Low-pressure mercury lamp above a quartz window. Hg vapour is added to the gas feed.',
    recipes: ['photoSiO2'], profile: null,
  },
  excimer: {
    family: 'stimulated', label: 'Excimer-lamp photo-CVD', title: 'Photo-CVD with a Xe₂* excimer lamp (172 nm)',
    summary: 'Direct photolysis: 172 nm photons (7.2 eV) split O₂ or NH₃ in the gas. SiH₄ does not absorb at 172 nm; it reacts with the radicals. No mercury is needed, and good films grow at 100–300 °C.',
    hardware: 'Water-cooled dielectric-barrier-discharge Xe₂* lamp (built in-house, up to 40 mW/cm²) in its own chamber, above a MgF₂ window. The gas enters through a ring just above the substrate, which sits on a heater that moves up and down (window–substrate distance 10–50 mm).',
    recipes: ['excimerSiO2', 'excimerSiN'], profile: null,
  },
  bubbler: {
    family: 'delivery', label: 'Bubbler', title: 'MOCVD with a bubbler',
    summary: 'Metal-organic CVD uses volatile metal-organic precursors; the three methods differ in how the precursor reaches the reactor. Here a carrier gas bubbles through a liquid metal-organic precursor and leaves saturated with its vapour. Bubbler temperature and carrier flow set the precursor supply.',
    hardware: 'Thermostatted TMGa bubbler, heated delivery line and a horizontal cold-wall reactor.',
    recipes: ['gaas'], profile: null,
  },
  dli: {
    family: 'delivery', label: 'Direct liquid injection (DLICVD)', title: 'MOCVD by direct liquid injection',
    summary: 'Metal-organic CVD for precursors that are not volatile or stable enough for a bubbler. A pulsed injector sprays a solution of the metal-organic precursor into a vaporiser. Injection frequency and opening time meter the precursor.',
    hardware: 'Pulsed liquid injector, flash vaporiser and hot-wall tube reactor.',
    recipes: ['crc'], profile: 'tube',
  },
  aacvd: {
    family: 'delivery', label: 'Aerosol-assisted (AACVD)', title: 'MOCVD by aerosol-assisted CVD',
    summary: 'Metal-organic CVD for precursors that need not be volatile at all. An ultrasonic nebuliser turns a solution of the metal-organic precursor into a mist. A carrier gas takes the droplets to the hot substrate.',
    hardware: 'Piezoelectric nebuliser, cold-wall reactor with a carbon block heater, top plate 8 mm above the substrate.',
    recipes: ['sno2'], profile: null,
  },
  ald: {
    family: 'ald', label: 'Thermal ALD', title: 'Atomic layer deposition',
    summary: 'Two precursors are pulsed in turn and separated by purges. Each self-limiting surface reaction adds a fixed amount per cycle.',
    hardware: 'Cross-flow ALD chamber with fast valves, N₂ purge and a heated chuck.',
    recipes: ['al2o3', 'hfo2', 'tio2', 'zno'], profile: null,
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
    // Ea = 35 kcal/mol in the reaction-controlled range (Bloem, 0.1 % SiH₄ in H₂). k0 is set
    // below so that k_r equals the LPCVD polysilicon anchor at 620 °C: one silane kinetics for both.
    Ea: 1.52,
    hRef: 0.10, hRefK: 1178.15, hRefFlow: 10, // h_δ = 10 cm/s at 905 °C, 1 atm, 10 slm
    substrates: { si: 'Si (100) wafer', oxide: 'Si with thermal SiO₂' },
    defaults: { T: 1000, p: 1013, x: 0.1, flow: 10, tilt: 0, substrate: 'si' },
    sources: ['grove', 'bloem', 'eversteyn', 'ohring'],
    optics: null,
    species: { pre: 'SiH4', carrier: 'H2', by: 'H2' },
  },
  polySi: {
    method: 'lpcvd', label: 'Polysilicon from SiH₄', film: 'Silicon', formula: 'Si',
    reaction: 'SiH₄ (g) → Si (s) + 2 H₂ (g)',
    precursor: 'SiH₄', precursorMass: 32.12, carrier: 'none (100 % SiH₄)',
    N: 4.99e28, nLabel: 'Si atoms', Ea: 1.7,
    anchor: { T: 620, pg: 40, v: 15 }, // °C, Pa, nm/min (eesemi: 580–650 °C, 25–130 Pa, 10–20 nm/min)
    substrates: { oxide: 'Si with thermal SiO₂' },
    defaults: { T: 620, p: 0.40, flowA: 150, flowB: 0, wafers: 100, ramp: 0, reactor: 'hot', substrate: 'oxide' },
    sources: ['eesemi'], optics: 'Polysilicon',
    species: { pre: 'SiH4', by: 'H2' },
  },
  nitride: {
    method: 'lpcvd', label: 'Si₃N₄ from SiH₂Cl₂ + NH₃', film: 'Silicon nitride', formula: 'SiNₓ',
    reaction: '3 SiH₂Cl₂ (g) + 4 NH₃ (g) → Si₃N₄ (s) + 6 HCl (g) + 6 H₂ (g)',
    precursor: 'SiH₂Cl₂ (DCS)', precursorMass: 101.0, second: 'NH₃', carrier: 'none',
    N: 4.0e28, nLabel: 'Si atoms (3.1 g cm⁻³ Si₃N₄)',
    substrates: { si: 'Si (100) wafer', oxide: 'Si with thermal SiO₂' },
    defaults: { T: 776, p: 0.267, flowA: 30, flowB: 180, wafers: 100, ramp: 0, reactor: 'hot', substrate: 'si' },
    sources: ['epfl', 'ualberta', 'cornell'], optics: 'Silicon nitride',
    species: { pre: 'SiH2Cl2', co: 'NH3', by: 'HCl', by2: 'H2' },
  },
  pecvdSiN: {
    method: 'pecvd', label: 'SiNₓ:H from SiH₄ + NH₃', film: 'Silicon nitride', formula: 'SiNₓ:H',
    reaction: 'SiH₄ + NH₃ → SiNₓ:H (s) + H₂ (plasma)',
    precursor: 'SiH₄', precursorMass: 32.12, second: 'NH₃', excitation: '13.56 MHz RF',
    N: 4.0e28, nLabel: 'Si atoms',
    anchor: { T: 340, p: 1.2, power: 50, flowA: 150, flowB: 50, v: 12.3 }, // 10.2–14.5 nm/min
    substrates: { si: 'Si (100) wafer', oxide: 'Si with thermal SiO₂' },
    defaults: { T: 340, p: 1.2, power: 50, flowA: 150, flowB: 50, substrate: 'si' },
    thermal: { Ea: 1.45, label: 'LPCVD nitride' },
    sources: ['smietana'], optics: 'Silicon nitride',
    species: { pre: 'SiH4', co: 'NH3', act: 'SiH3', act2: 'NH2', by: 'H2' },
  },
  apSiO2: {
    method: 'apcvd', label: 'SiO₂ from SiH₄ + O₂ in N₂', film: 'Silicon dioxide', formula: 'SiO₂',
    reaction: 'SiH₄ (g) + 2 O₂ (g) → SiO₂ (s) + 2 H₂O (g)',
    precursor: 'SiH₄', precursorMass: 32.12, second: 'O₂', carrier: 'N₂',
    N: 2.2e28, nLabel: 'Si atoms (2.2 g cm⁻³ SiO₂)',
    anchor: { T: 430, x: 0.2, v: 50 }, Ea: 0.4, // 10–100 nm/min range (Holzer); T dependence illustrative
    hRef: 0.10, hRefK: 1178.15, hRefFlow: 10,
    substrates: { si: 'Si (100) wafer', oxide: 'Si with thermal SiO₂' },
    defaults: { T: 430, p: 1013, x: 0.2, flow: 10, tilt: 0, substrate: 'si' },
    sources: ['holzer', 'ohring'], optics: 'Silica', sticking: 0.3,
    species: { pre: 'SiH4', co: 'O2', carrier: 'N2', by: 'H2O' },
  },
  lto: {
    method: 'lpcvd', label: 'SiO₂ (LTO) from SiH₄ + O₂', film: 'Silicon dioxide', formula: 'SiO₂',
    reaction: 'SiH₄ (g) + O₂ (g) → SiO₂ (s) + 2 H₂ (g)',
    precursor: 'SiH₄', precursorMass: 32.12, second: 'O₂', carrier: 'none',
    N: 2.2e28, nLabel: 'Si atoms (2.2 g cm⁻³ SiO₂)', Ea: 0.6, // apparent Ea illustrative
    anchor: { T: 425, pg: 26.66 * 175 / 300, v: 7 }, // MIT: 425 °C, 200 mTorr, 175 sccm SiH₄ + 125 sccm O₂, ≈ 7 nm/min
    substrates: { si: 'Si (100) wafer', oxide: 'Si with thermal SiO₂' },
    defaults: { T: 425, p: 0.267, flowA: 175, flowB: 125, wafers: 50, ramp: 0, reactor: 'hot', substrate: 'si' },
    sources: ['mitLto', 'waterlooLto', 'holzer'], optics: 'Silica', sticking: 0.2,
    species: { pre: 'SiH4', co: 'O2', by: 'H2' },
  },
  teos: {
    method: 'lpcvd', label: 'SiO₂ from TEOS', film: 'Silicon dioxide', formula: 'SiO₂',
    reaction: 'Si(OC₂H₅)₄ (g) → SiO₂ (s) + 4 C₂H₄ (g) + 2 H₂O (g)',
    precursor: 'TEOS', precursorMass: 208.33, carrier: 'none',
    N: 2.2e28, nLabel: 'Si atoms (2.2 g cm⁻³ SiO₂)', Ea: 1.9, // typical literature value (illustrative)
    anchor: { T: 700, pg: 40, v: 22 }, // Georgia Tech: 625–725 °C, 225–350 mTorr, 100–150 sccm, 20–25 nm/min
    substrates: { si: 'Si (100) wafer', oxide: 'Si with thermal SiO₂' },
    defaults: { T: 700, p: 0.40, flowA: 125, wafers: 50, ramp: 0, reactor: 'hot', substrate: 'si' },
    sources: ['gatechTeos', 'dtuTeos', 'heitzinger', 'holzer'], optics: 'Silica', sticking: 0.005,
    species: { pre: 'TEOS', by: 'C2H4' },
  },
  tungsten: {
    method: 'lpcvd', label: 'W from WF₆ + H₂', film: 'Tungsten', formula: 'W',
    reaction: 'WF₆ (g) + 3 H₂ (g) → W (s) + 6 HF (g)',
    precursor: 'WF₆', precursorMass: 297.83, second: 'H₂', carrier: 'none',
    N: 6.31e28, nLabel: 'W atoms (19.3 g cm⁻³)',
    rateLaw: { c1: 4.9e-2, c2: 25, EaJ: 68400 }, // R = c1 e^(−Eₐ/RT) p(WF₆) p(H₂)^½ /(1 + c2 p(WF₆)), mol cm⁻² s⁻¹, Torr
    substrates: { tin: 'Si wafer with TiN adhesion layer' },
    defaults: { T: 400, p: 53, flowA: 50, flowB: 500, wafers: 25, ramp: 0, reactor: 'cold', substrate: 'tin' },
    sources: ['pykaW', 'ohring'], optics: 'Tungsten',
    species: { pre: 'WF6', co: 'H2', by: 'HF' },
  },
  pecvdSiO2: {
    method: 'pecvd', label: 'SiO₂ from SiH₄ + N₂O', film: 'Silicon dioxide', formula: 'SiOₓ:H',
    reaction: 'SiH₄ + 2 N₂O → SiO₂ (s) + 2 N₂ + 2 H₂ (plasma)',
    precursor: 'SiH₄', precursorMass: 32.12, second: 'N₂O', excitation: '13.56 MHz RF',
    N: 2.2e28, nLabel: 'Si atoms',
    anchor: { T: 250, p: 1.2, power: 22, flowA: 100, flowB: 300, v: 35 }, // UCSB PECVD1: 250 °C, 900 mTorr, 22 W, ≈ 35 nm/min, n = 1.46
    substrates: { si: 'Si (100) wafer', oxide: 'Si with thermal SiO₂' },
    defaults: { T: 250, p: 1.2, power: 22, flowA: 100, flowB: 300, substrate: 'si' },
    sources: ['ucsbOx', 'ucsbOxAdv'], optics: 'Silica',
    species: { pre: 'SiH4', co: 'N2O', act: 'SiH3', act2: 'O', by: 'N2', by2: 'H2' },
  },
  pecvdTiC: {
    method: 'pecvd', label: 'TiC from TiCl₄ + CH₄ + H₂', film: 'Titanium carbide', formula: 'TiC',
    reaction: 'TiCl₄ (g) + CH₄ (g) → TiC (s) + 4 HCl (g)',
    precursor: 'TiCl₄', precursorMass: 189.7, second: 'CH₄', excitation: '60 Hz low frequency',
    N: 4.93e28, nLabel: 'Ti atoms (4.93 g cm⁻³)', Ea: 1.1, transitionC: 450,
    illustrativeRate: 6, // nm/min at 450 °C, illustrative scale
    substrates: { si: 'Si (100) wafer', glass: 'Float glass' },
    defaults: { T: 450, p: 1.3, power: 100, flowA: 5, flowB: 20, substrate: 'si' },
    gibbs: { a: 286, b: 0.23 }, // ΔG = 286 − 0.23 T kJ/mol from JANAF data
    sources: ['kim2018', 'janaf'], optics: null,
    species: { pre: 'TiCl4', co: 'CH4', carrier: 'H2', act: 'TiCl3', by: 'HCl' },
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
    sources: ['schropp'], optics: 'Amorphous silicon',
    species: { pre: 'SiH4', carrier: 'H2', act: 'Si', act2: 'H', by: 'H2' },
  },
  photoSiO2: {
    method: 'photo', label: 'SiO₂ from SiH₄ + N₂O', film: 'Silicon dioxide', formula: 'SiO₂',
    reaction: 'Hg + hν (253.7 nm) → Hg*;  Hg* + N₂O → Hg + N₂ + O;  SiH₄ + O → SiO₂ + …',
    precursor: 'SiH₄', precursorMass: 32.12, second: 'N₂O',
    N: 2.2e28, nLabel: 'Si atoms (2.2 g cm⁻³ SiO₂)',
    anchor: { vMin: 15, vMax: 40 }, // nm/min, Rogers
    substrates: { si: 'Si (100) wafer', poly: 'Polycarbonate' },
    defaults: { T: 150, p: 3, lamp: 100, flowA: 2, flowB: 180, substrate: 'si' },
    sources: ['rogers'], optics: 'Silica',
    species: { pre: 'SiH4', co: 'N2O', act: 'O', by: 'N2', by2: 'H2O' },
  },
  excimerSiO2: {
    method: 'excimer', label: 'SiO₂ from SiH₄ + O₂ (Ar)', film: 'Silicon dioxide', formula: 'SiO₂',
    reaction: 'O₂ + hν (172 nm) → 2 O;  O + O₂ (+M) → O₃;  SiH₄ + O, OH → SiH₃ → … → SiO₂ + H₂O',
    overall: 'SiH₄ (g) + 2 O₂ (g) → SiO₂ (s) + 2 H₂O (g)',
    precursor: 'SiH₄', precursorMass: 32.12, second: 'O₂',
    N: 2.2e28, nLabel: 'Si atoms (2.2 g cm⁻³ SiO₂)',
    anchor: { T: 200, p: 8, v: 20, n: 1.46 }, // Bergonzo & Boyd 1994: best compromise ≈ 200 Å/min, n = 1.46
    substrates: { si: 'Si (100) wafer', glass: 'Float glass', poly: 'Polycarbonate' },
    defaults: { T: 200, p: 8, lamp: 20, flowA: 1, flowB: 10, flowC: 55, d: 12, purge: false, shade: false, substrate: 'si' },
    sources: ['bergonzoSiO2'], optics: 'Silica',
    species: { pre: 'SiH4', co: 'O2', carrier: 'Ar', carrierRole: 'diluent', act: 'O', by: 'H2O', by2: 'H2' },
  },
  excimerSiN: {
    method: 'excimer', label: 'SiNₓ from SiH₄ + NH₃', film: 'Silicon nitride', formula: 'SiNₓ',
    reaction: 'NH₃ + hν (172 nm) → NH₂ + H (95 %), NH + H₂, NH + 2 H;  NH₂, NH, H + SiH₄ → SiNₓ',
    overall: '3 SiH₄ (g) + 4 NH₃ (g) → Si₃N₄ (s) + 12 H₂ (g)',
    precursor: 'SiH₄', precursorMass: 32.12, second: 'NH₃',
    N: 4.0e28, nLabel: 'Si atoms (3.1 g cm⁻³ Si₃N₄)',
    anchor: { T: 300, p: 10, v: 1.35, n: 1.71 }, // Bergonzo & Boyd 1993: R = 10 %, ≈ 10 mW/cm², 12 mm
    substrates: { si: 'Si (100) wafer', glass: 'Float glass', poly: 'Polycarbonate' },
    defaults: { T: 300, p: 10, lamp: 10, flowA: 2, flowB: 20, d: 12, purge: true, purity: '5.0', substrate: 'si' },
    sources: ['bergonzoSiN'], optics: 'Silicon nitride',
    species: { pre: 'SiH4', co: 'NH3', act: 'NH2', by: 'H2' },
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
    sources: ['nistTmga', 'pristovsek'], optics: null,
    species: { pre: 'TMGa', co: 'AsH3', carrier: 'H2', by: 'CH4' },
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
    sources: ['michau'], optics: null,
    species: { pre: 'BBC', carrier: 'N2', by: 'C6H6' },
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
    sources: ['powell', 'lang'], optics: 'Tin oxide',
    species: { pre: 'MBTC', co: 'O2', carrier: 'N2', by: 'HCl' },
  },
  al2o3: {
    method: 'ald', label: 'Al₂O₃ from TMA + H₂O', film: 'Aluminium oxide', formula: 'Al₂O₃',
    reaction: 'A: ‖–OH + Al(CH₃)₃ → ‖–O–Al(CH₃)₂ + CH₄   B: ‖–Al–CH₃ + H₂O → ‖–Al–OH + CH₄',
    precursor: 'TMA', precursorMass: 72.09, second: 'H₂O',
    N: 3.54e28, nLabel: 'Al atoms (3.0 g cm⁻³ amorphous)',
    substrates: { si: 'Si (100) wafer', oxide: 'Si with thermal SiO₂', poly: 'Polycarbonate' },
    defaults: { T: 200, pulseA: 1, purgeA: 20, pulseB: 1, purgeB: 20, cycles: 200, substrate: 'si' },
    sources: ['kim2022', 'puurunen', 'gordon', 'groner', 'upennAld'], optics: 'Amorphous alumina',
    species: { pre: 'TMA', co: 'H2O', carrier: 'N2', by: 'CH4' },
  },
  hfo2: {
    method: 'ald', label: 'HfO₂ from TDMAHf + H₂O', film: 'Hafnium oxide', formula: 'HfO₂',
    reaction: 'A: ‖–OH + Hf(NMe₂)₄ → ‖–O–Hf(NMe₂)₃ + HNMe₂   B: ‖–Hf–NMe₂ + H₂O → ‖–Hf–OH + HNMe₂',
    precursor: 'TDMAHf', precursorMass: 354.8, second: 'H₂O',
    N: 2.72e28, nLabel: 'Hf atoms (9.5 g cm⁻³)',
    window: [[30, .118], [100, .112], [150, .104], [200, .101], [250, .098], [300, .095]], decompC: 300,
    purge: [[100, 60], [150, 20], [200, 10], [250, 5], [300, 3]], satA: 0.05, satB: 0.003, crystalC: 250,
    substrates: { si: 'Si (100) wafer' },
    defaults: { T: 200, pulseA: 0.2, purgeA: 10, pulseB: 0.015, purgeB: 10, cycles: 300, substrate: 'si' },
    sources: ['upennAld', 'puurunen', 'gordon'], optics: 'Hafnia',
    species: { pre: 'TDMAHf', co: 'H2O', carrier: 'N2', by: 'HNMe2' },
  },
  tio2: {
    method: 'ald', label: 'TiO₂ from TDMAT + H₂O', film: 'Titanium dioxide', formula: 'TiO₂',
    reaction: 'A: ‖–OH + Ti(NMe₂)₄ → ‖–O–Ti(NMe₂)₃ + HNMe₂   B: ‖–Ti–NMe₂ + H₂O → ‖–Ti–OH + HNMe₂',
    precursor: 'TDMAT', precursorMass: 224.2, second: 'H₂O',
    N: 2.87e28, nLabel: 'Ti atoms (3.8 g cm⁻³)',
    window: [[30, .042], [150, .040], [200, .040], [250, .039], [275, .038]], decompC: 275,
    purge: [[100, 40], [150, 20], [200, 10], [250, 5], [300, 3]], satA: 0.02, satB: 0.003, crystalC: 220,
    substrates: { si: 'Si (100) wafer', oxide: 'Si with thermal SiO₂', glass: 'Float glass' },
    defaults: { T: 200, pulseA: 0.1, purgeA: 10, pulseB: 0.015, purgeB: 10, cycles: 1000, substrate: 'si' },
    sources: ['upennAld', 'puurunen', 'gordon'], optics: 'Titania',
    species: { pre: 'TDMAT', co: 'H2O', carrier: 'N2', by: 'HNMe2' },
  },
  zno: {
    method: 'ald', label: 'ZnO from DEZ + H₂O', film: 'Zinc oxide', formula: 'ZnO',
    reaction: 'A: ‖–OH + Zn(C₂H₅)₂ → ‖–O–Zn(C₂H₅) + C₂H₆   B: ‖–Zn–C₂H₅ + H₂O → ‖–Zn–OH + C₂H₆',
    precursor: 'DEZ', precursorMass: 123.5, second: 'H₂O',
    N: 4.14e28, nLabel: 'Zn atoms (5.6 g cm⁻³)',
    window: [[30, .035], [40, .040], [100, .150], [150, .170], [200, .150], [250, .140]], decompC: 250,
    purge: [[40, 40], [100, 15], [150, 10], [200, 8], [250, 5]], satA: 0.03, satB: 0.05, crystalC: 0,
    substrates: { si: 'Si (100) wafer', oxide: 'Si with thermal SiO₂', glass: 'Float glass', poly: 'Polycarbonate' },
    defaults: { T: 150, pulseA: 0.15, purgeA: 10, pulseB: 0.5, purgeB: 20, cycles: 300, substrate: 'si' },
    sources: ['kinnunen', 'puurunen', 'gordon'], optics: 'Zinc oxide',
    species: { pre: 'DEZ', co: 'H2O', carrier: 'N2', by: 'C2H6' },
  },
};

// Silane pyrolysis has one surface rate constant: APCVD silicon takes k_r at 620 °C from
// the LPCVD polysilicon anchor (15 nm/min at 40 Pa SiH₄) and extrapolates with Bloem's 1.52 eV.
{
  const a = CVD_RECIPES.polySi.anchor, aK = a.T + 273.15;
  const krA = a.v * 1e-9 / 60 * CVD_RECIPES.polySi.N * 1.380649e-23 * aK / a.pg;
  CVD_RECIPES.siEpi.k0 = krA * Math.exp(CVD_RECIPES.siEpi.Ea / (8.617333262e-5 * aK));
}

// ---------------------------------------------------------------------------
// 2-step model (Grove)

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

// Steady-state flux and growth velocity of the 2-step model:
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
export function cvdAldWindowGpc(celsius, table = cvdAldGpc) {
  const t = cvdClamp(celsius, table[0][0], table.at(-1)[0]);
  for (let i = 1; i < table.length; i++) {
    const [t0, g0] = table[i - 1], [t1, g1] = table[i];
    if (t <= t1) return g0 + (t - t0) / (t1 - t0) * (g1 - g0);
  }
  return table.at(-1)[1];
}
// Purge time needed, interpolated in log from a recipe's published waits.
function cvdAldPurgeFromTable(celsius, table) {
  const t = cvdClamp(celsius, table[0][0], table.at(-1)[0]);
  for (let i = 1; i < table.length; i++) {
    const [t0, p0] = table[i - 1], [t1, p1] = table[i];
    if (t <= t1) return Math.exp(Math.log(p0) + (t - t0) / (t1 - t0) * (Math.log(p1) - Math.log(p0)));
  }
  return table.at(-1)[1];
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
// Partial pressure of a precursor during its pulse in a flow-type ALD reactor
// (about 40 mTorr; illustrative, it depends on the reactor and the source).
export const CVD_ALD_PULSE_PA = 5;
// Gordon et al. (2003): the exposure p·t needed to coat a hole of aspect ratio a is
// E = S √(2π m k T) (1 + 19a/4 + 3a²/2), with S the molecules needed per unit area.
// S = one precursor molecule, and one H₂O molecule, per metal atom deposited per cycle.
export function cvdAldMinExposure(recipe, celsius, massAmu, aspectRatio = 0) {
  const S = cvdAldWindowGpc(celsius, recipe.window ?? cvdAldGpc) * 1e-9 * recipe.N; // m⁻²
  return S * Math.sqrt(2 * Math.PI * massAmu * cvdAmu * CVD_KB * cvdKelvin(celsius)) * cvdAldExposureFactor(aspectRatio); // Pa s
}
// Exposure delivered by a pulse of length t: the partial pressure rises with the
// reactor fill time τ (the recipe's satA or satB), so E = p (t − τ (1 − e^(−t/τ))).
export function cvdAldDeliveredExposure(pulse, tau, pressurePa = CVD_ALD_PULSE_PA) {
  return pressurePa * Math.max(0, pulse - tau * (1 - Math.exp(-pulse / tau)));
}
// Exposures needed for the hole and delivered by the current pulses (Pa s).
export function cvdAldExposure(settings) {
  const recipe = CVD_RECIPES[settings.recipe];
  const tauA = recipe.satA ?? 0.005, tauB = recipe.satB ?? 0.008;
  const needA = cvdAldMinExposure(recipe, settings.T, recipe.precursorMass, settings.aspect);
  const needB = cvdAldMinExposure(recipe, settings.T, 18.02, settings.aspect);
  const gotA = cvdAldDeliveredExposure(settings.pulseA, tauA);
  const gotB = cvdAldDeliveredExposure(settings.pulseB, tauB);
  // Shortest pulse that delivers the needed exposure (Newton steps on t − τ(1 − e^(−t/τ)) = E/p).
  const pulseFor = (need, tau) => {
    let t = need / CVD_ALD_PULSE_PA + tau;
    for (let i = 0; i < 30; i++) {
      const f = t - tau * (1 - Math.exp(-t / tau)) - need / CVD_ALD_PULSE_PA;
      t = Math.max(1e-6, t - f / (1 - Math.exp(-t / tau)));
    }
    return t;
  };
  return { needA, needB, gotA, gotB, pulseA: pulseFor(needA, tauA), pulseB: pulseFor(needB, tauB), pressure: CVD_ALD_PULSE_PA };
}
// Local coverage at depth fraction z of a hole: each half-reaction reaches 95 %
// where the delivered exposure equals the exposure needed to that depth.
function cvdAldDepthProfile(settings, points = 21) {
  const recipe = CVD_RECIPES[settings.recipe];
  const tauA = recipe.satA ?? 0.005, tauB = recipe.satB ?? 0.008;
  const gotA = cvdAldDeliveredExposure(settings.pulseA, tauA);
  const gotB = cvdAldDeliveredExposure(settings.pulseB, tauB);
  const local = (z) => {
    const a = settings.aspect * z;
    const cA = 1 - Math.exp(-3 * gotA / cvdAldMinExposure(recipe, settings.T, recipe.precursorMass, a));
    const cB = 1 - Math.exp(-3 * gotB / cvdAldMinExposure(recipe, settings.T, 18.02, a));
    return cA * cB;
  };
  const top = Math.max(local(0), 1e-9);
  return Array.from({ length: points }, (_, i) => Math.min(1, local(i / (points - 1)) / top));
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
    case 'apcvd': return recipeId === 'apSiO2' ? [
      T(300, 500, 5),
      ['x', 'SiH₄ in N₂ (O₂ in excess)', 'x', '%', 0.05, 1, 0.05],
      ['flow', 'Total flow', 'Q', 'slm', 2, 40, 1],
    ] : [
      T(600, 1300, 5),
      ['x', 'SiH₄ in H₂', 'x', '%', 0.05, 2, 0.05],
      ['flow', 'Total flow', 'Q', 'slm', 2, 40, 1],
    ];
    case 'lpcvd': if (recipeId === 'lto') return [
      T(380, 470, 1),
      ['p', 'Total pressure', 'p', 'mbar', 0.13, 0.53, 0.01],
      ['flowA', 'SiH₄ flow', 'F<sub>SiH₄</sub>', 'sccm', 50, 300, 5],
      ['flowB', 'O₂ flow', 'F<sub>O₂</sub>', 'sccm', 25, 400, 5],
      ...(settings.reactor === 'hot' ? [['wafers', 'Wafers in load', 'n', '', 25, 150, 5], ['ramp', 'Zone ramp', 'ΔT', 'K', 0, 30, 1]] : []),
    ];
    if (recipeId === 'teos') return [
      T(625, 750, 1),
      ['p', 'Total pressure', 'p', 'mbar', 0.2, 0.67, 0.01],
      ['flowA', 'TEOS flow', 'F<sub>TEOS</sub>', 'sccm', 30, 200, 5],
      ...(settings.reactor === 'hot' ? [['wafers', 'Wafers in load', 'n', '', 25, 150, 5], ['ramp', 'Zone ramp', 'ΔT', 'K', 0, 30, 1]] : []),
    ];
    if (recipeId === 'tungsten') return [
      T(300, 500, 5),
      ['p', 'Total pressure', 'p', 'mbar', 1, 100, 1],
      ['flowA', 'WF₆ flow', 'F<sub>WF₆</sub>', 'sccm', 5, 150, 5],
      ['flowB', 'H₂ flow', 'F<sub>H₂</sub>', 'sccm', 50, 1500, 25],
    ];
    return recipeId === 'polySi' ? [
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
    case 'pecvd': if (recipeId === 'pecvdSiO2') return [
      T(100, 400, 5),
      ['power', 'RF power', 'P', 'W', 5, 100, 1],
      ['p', 'Pressure', 'p', 'mbar', 0.5, 2.5, 0.05],
      ['flowA', 'SiH₄ flow', 'F<sub>SiH₄</sub>', 'sccm', 20, 300, 5],
      ['flowB', 'N₂O flow', 'F<sub>N₂O</sub>', 'sccm', 50, 1500, 10],
    ];
    return recipeId === 'pecvdSiN' ? [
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
    case 'excimer': return recipeId === 'excimerSiO2' ? [
      T(25, 500, 5),
      ['lamp', 'Lamp intensity at 172 nm', 'I', 'mW/cm²', 0, 40, 1],
      ['p', 'Total pressure', 'p', 'mbar', 1, 10, 0.5],
      ['flowA', 'SiH₄ flow', 'F<sub>SiH₄</sub>', 'sccm', 0.1, 2, 0.1],
      ['flowB', 'O₂ flow', 'F<sub>O₂</sub>', 'sccm', 5, 20, 1],
      ['flowC', 'Ar diluent flow', 'F<sub>Ar</sub>', 'sccm', 0, 100, 5],
      ['d', 'Window–substrate distance', 'd', 'mm', 10, 50, 1],
    ] : [
      T(25, 350, 5),
      ['lamp', 'Lamp intensity at 172 nm', 'I', 'mW/cm²', 0, 40, 1],
      ['p', 'Total pressure', 'p', 'mbar', 1, 10, 0.5],
      ['flowA', 'SiH₄ flow', 'F<sub>SiH₄</sub>', 'sccm', 0.1, 5, 0.1],
      ['flowB', 'NH₃ flow', 'F<sub>NH₃</sub>', 'sccm', 5, 40, 1],
      ['d', 'Window–substrate distance', 'd', 'mm', 10, 50, 1],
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
      ['pulseA', `${recipe.precursor} pulse`, 't<sub>A</sub>', 's', 0.01, 2, 0.01],
      ['purgeA', `Purge after ${recipe.precursor}`, 't<sub>P1</sub>', 's', 0.5, 90, 0.5],
      ['pulseB', 'H₂O pulse', 't<sub>B</sub>', 's', 0.01, 2, 0.01],
      ['purgeB', 'Purge after H₂O', 't<sub>P2</sub>', 's', 0.5, 90, 0.5],
      ['cycles', 'Number of cycles', 'N<sub>cycle</sub>', '', 10, 3000, 10],
    ];
    default: return [];
  }
}

// Option selects per method: [key, label, [[value, text], ...]]; a checkbox is [key, label, 'check'].
export const CVD_PURITY = {
  '5.0': { label: '5.0 (≤ 10 ppm O₂/H₂O)', ppm: 10 },
  '4.0': { label: '4.0 (≈ 100 ppm)', ppm: 100 },
  leak: { label: 'Small air leak (≈ 1000 ppm)', ppm: 1000 },
};
export function cvdOptions(recipeId) {
  const recipe = CVD_RECIPES[recipeId];
  switch (recipe.method) {
    case 'excimer': return recipeId === 'excimerSiN'
      ? [['purity', 'Gas purity', Object.entries(CVD_PURITY).map(([k, v]) => [k, v.label])], ['purge', 'Ar window purge', 'check']]
      : [['purge', 'Ar window purge', 'check'], ['shade', 'Shade half the wafer', 'check']];
    case 'apcvd': return [['tilt', 'Susceptor', [[0, 'Flat'], [1, 'Tilted (Eversteyn)']]]];
    case 'lpcvd': return recipeId === 'tungsten' ? [['reactor', 'Reactor', [['cold', 'Cold-wall single wafer']]]]
      : [['reactor', 'Reactor', [['hot', 'Hot-wall tube furnace'], ['cold', 'Cold-wall single wafer']]]];
    case 'hwcvd': return [['preset', 'Schropp condition', Object.entries(recipe.presets).map(([k, v]) => [k, v.label])], ['wire', 'Filament', [['Ta', 'Tantalum'], ['W', 'Tungsten']]]];
    case 'aacvd': return [['doping', 'P in solution', Object.entries(CVD_SNO2_DOPING).map(([k, v]) => [k, v.label])], ['freq', 'Nebuliser', [[1.6, '1.6 MHz'], [2.4, '2.4 MHz']]]];
    default: return [];
  }
}

// ---------------------------------------------------------------------------
// Growth model

const sccmToMolS = (sccm) => sccm / 22414 / 60;

// ---------------------------------------------------------------------------
// Excimer-lamp photo-CVD (Bergonzo and Boyd 1993, 1994). Data digitised from the
// papers' figures (rates in nm/min); used for the fits below, the tests and the
// paper points in the plots.
export const CVD_BERGONZO = {
  // SiO₂, Fig. 1: SiH₄:O₂:Ar = 1:10:55, 10 mbar, 20 mW/cm².
  fig1On: [[100, 8.5], [150, 20], [200, 30], [300, 48], [500, 100]],
  fig1Off: [[200, 1.0], [300, 13], [400, 90], [500, 100]],
  // SiO₂, Fig. 3: 7 mbar, 200 °C. [R = SiH₄/O₂ (%), rate, n]
  fig3: [[2, 5.5, 1.460], [4, 9.0, 1.455], [7, 11.5, 1.460], [10, 17, 1.475], [12, 23, 1.49]],
  // SiO₂, Fig. 5: R = 10 %, 200 °C. [p (mbar), rate, n]
  fig5: [[1, 0.7], [3, 2.0, 1.46], [4, 4.0, 1.455], [5, 9.5, 1.45], [6, 14, 1.455], [7, 20, 1.455], [8, 25, 1.45], [9, 32, 1.425], [10, 40, 1.38]],
  // SiO₂, Fig. 7: R = 7 %. [T (°C), rate, n]
  fig7: { 10: [[100, 11, 1.31], [150, 21, 1.36], [200, 28, 1.41], [300, 45, 1.445], [500, 95, 1.45]], 5: [[100, 4.0, 1.445], [200, 7.5, 1.455], [300, 13.5, 1.46]] },
  // Nitride, Fig. 3: 300 °C, NH₃ 20 sccm, 12 mm, 10 mbar, ≈ 10 mW/cm². [R = SiH₄/NH₃ (%), rate, n]
  nitride: [[0.5, 0.83, 1.86], [1, 0.86, 1.85], [2.5, 0.88, 1.83], [5, 1.11, 1.75], [10, 1.35, 1.71], [20, 1.35, 1.70]],
};
// Effective absorption per mbar of absorber and cm of path, calibrated to the measured
// light: 70 % of the light reaches the wafer at 5 mbar and 50 % at 10 mbar (oxide,
// 1:10:55); 60 % is absorbed in one pass at SiH₄/NH₃ = 2/20 sccm and 10 mbar (nitride,
// 12 mm). The wafer reflects part of the rest back through the gas (Si: 0.7, paper;
// glass and polycarbonate: 0.05, illustrative). Without the Ar purge an absorbing
// deposit grows on the window during a nitride run (1/e in 30 min, illustrative).
export const CVD_EXCIMER = {
  dRef: 12,
  kO2: -Math.log(0.7) / (5 * 10 / 66 * 1.2),
  kNH3: -Math.log(0.4) / (10 * 20 / 22 * 1.2),
  reflect: { si: 0.7, oxide: 0.7, glass: 0.05, poly: 0.05 },
  windowTau: 30,
  // Oxide rate fit (all four figures within about ±25 %): radical supply in series with a
  // thermally activated surface step, plus the lamp-off (pyrolytic) route, limited by
  // the silane supply. Fitted lamp-on Eₐ (100–300 °C) ≈ 0.13 eV; lamp off 0.6 eV.
  ox: { vRad: 24.2, vSurf: 188.5, eSurf: 0.403, vTherm: 1.0, eTherm: 0.6, vSupply: 100, dLoss: 60 },
  // Oxide refractive index: Si-rich above R ≈ 9 %, porous at high pressure and low temperature.
  oxN: { n0: 1.457, s: 0.0074, r1: 9.2, p0: 0.0843, rExp: 1.45, w: 0.684, e: 0.169 },
  // Nitride: Eₐ ≈ 0 (no change between 200 and 300 °C); radicals made far from the wafer
  // recombine (illustrative 20 mm decay length).
  sin: { ea: 0.01, dLoss: 20 },
};
// Interpolation in log x (log y for rates). Outside the table: proportional to x
// (silane- or pressure-limited) when proportional is set, otherwise the end value.
const cvdLogInterp = (table, x, col = 1, proportional = false) => {
  const pts = table.filter((row) => row[col] !== undefined);
  const lx = Math.log(x);
  const scale = (row) => (proportional ? x / row[0] : 1);
  if (x <= pts[0][0]) return pts[0][col] * scale(pts[0]);
  if (x >= pts.at(-1)[0]) return pts.at(-1)[col] * scale(pts.at(-1));
  const i = pts.findIndex((row) => row[0] >= x);
  const [a, b] = [pts[i - 1], pts[i]];
  const q = (lx - Math.log(a[0])) / (Math.log(b[0]) - Math.log(a[0]));
  return col === 1 ? Math.exp(Math.log(a[col]) + q * (Math.log(b[col]) - Math.log(a[col]))) : a[col] + q * (b[col] - a[col]);
};
// Light in the reactor: the absorbing gas (O₂ or NH₃) at its partial pressure over the
// distance d, a reflected second pass, and the window transmission.
export function cvdExcimerOptics(settings) {
  const nitride = settings.recipe === 'excimerSiN';
  const total = settings.flowA + settings.flowB + (nitride ? 0 : settings.flowC ?? 0);
  const pAbs = settings.p * settings.flowB / total;
  const transmitted = Math.exp(-(nitride ? CVD_EXCIMER.kNH3 : CVD_EXCIMER.kO2) * pAbs * settings.d / 10);
  const window = nitride && !settings.purge ? Math.exp(-(settings.runMin ?? 0) / CVD_EXCIMER.windowTau) : 1;
  const lamp = settings.lamp * window;
  const reflect = CVD_EXCIMER.reflect[settings.substrate] ?? 0.7;
  return { pAbs, transmitted, single: 1 - transmitted, absorbed: (1 - transmitted) * (1 + reflect * transmitted), atWafer: lamp * transmitted, window, lamp, reflect };
}
const cvdExcimerRef = (settings, patch) => cvdExcimerOptics({ ...settings, substrate: 'si', runMin: 0, purge: true, ...patch });

// Thickness after a run of the given minutes. Only the nitride without window purge
// changes during a run (the light fades as the window clouds over).
export function cvdThicknessAfter(settings, minutes) {
  const recipe = CVD_RECIPES[settings.recipe];
  const v0 = cvdRates({ ...settings, runMin: 0 }).vNmMin;
  if (recipe.method === 'excimer' && settings.recipe === 'excimerSiN' && !settings.purge) {
    const tau = CVD_EXCIMER.windowTau;
    return v0 * tau * (1 - Math.exp(-minutes / tau));
  }
  return v0 * minutes;
}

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
    let kr;
    if (recipe.anchor) {
      // Calibrate k_r so that the anchor conditions give the anchor rate.
      const a = recipe.anchor, aK = cvdKelvin(a.T);
      const hA = cvdMassTransfer(recipe, aK, 1013, recipe.hRefFlow);
      const kss = a.v * 1e-9 / 60 * recipe.N * CVD_KB * aK / (101300 * a.x / 100);
      const krA = kss * hA / Math.max(hA - kss, 1e-12);
      kr = krA * Math.exp(-recipe.Ea / CVD_KB_EV * (1 / kelvin - 1 / aK));
      out.illustrative = true;
    } else kr = cvdReactionRate(recipe.k0, recipe.Ea, kelvin);
    Object.assign(out, cvdTwoStep({ h, kr, pg, kelvin, N: recipe.N }), { h, kr, pg, pTot });
    out.sticking = recipe.sticking ?? 4 * kr / vbar;
    if (settings.recipe === 'apSiO2') {
      out.structure = 'Amorphous SiO₂';
      out.notes.push('APCVD oxide from silane conformality is poor: reactive intermediates stick near the top of features.');
    } else out.structure = settings.substrate === 'si' ? (settings.T >= 900 ? 'Epitaxial Si on Si (100)' : 'Si (epitaxial quality falls at low temperature)') : 'Polycrystalline Si on SiO₂';
    // Homogeneous nucleation risk (qualitative): grows with p_g and temperature. For silane in
    // H₂ it sets in at about 0.1 vol% (Bloem); the temperature dependence is illustrative.
    const risk = settings.recipe === 'siEpi'
      ? settings.x / 0.1 * Math.exp(-2.2 / CVD_KB_EV * (1 / kelvin - 1 / 1273.15)) / 1.5
      : pg / 100 * Math.exp(-2.2 / CVD_KB_EV * (1 / kelvin - 1 / 1373));
    out.gasPhase = risk > 3 ? 'High' : risk > 1 ? 'Moderate' : 'Low';
    // Share of the growth disturbed by particles: rises smoothly from 0 (risk 1) to 1 (risk 5), illustrative.
    out.particles = cvdClamp((risk - 1) / 4, 0, 1);
    if (settings.recipe === 'siEpi' && out.particles >= .5) out.structure = 'Poorly ordered polycrystalline Si: particles from the gas phase fall on the film (hazy, rough)';
    else if (settings.recipe === 'siEpi' && out.particles > 0 && settings.substrate === 'si') {
      out.structure = 'Epitaxial Si with particle defects (stacking faults, hillocks)';
      out.notes.push('Some particles land on the film and disturb the crystal: stacking faults and hillocks.');
    }
    if (out.gasPhase !== 'Low') out.warnings.push(`${out.gasPhase} risk of gas-phase nucleation: particles form above the substrate at high p_g.`);
  } else if (method === 'lpcvd') {
    const pTot = settings.p * 100;
    let pg, kr, Ea;
    if (settings.recipe === 'tungsten') {
      // Surface rate law (McInerney via Pyka): first order in WF₆ at low p, zero order once saturated; ½ order in H₂.
      const law = recipe.rateLaw;
      const fW = settings.flowA / (settings.flowA + settings.flowB);
      const pTorr = pTot / cvdTorr;
      const pW = pTorr * fW, pH = pTorr * (1 - fW);
      const R = law.c1 * Math.exp(-law.EaJ / (8.314462 * kelvin)) * pW * Math.sqrt(pH) / (1 + law.c2 * pW); // mol cm⁻² s⁻¹
      pg = settings.pgFix ?? pTot * fW;
      const Cg = pg / (CVD_KB * kelvin);
      kr = R * cvdAvogadro * 1e4 / Math.max(Cg, 1e-12);
      Ea = law.EaJ / 96485;
      out.structure = 'Polycrystalline α-W (bcc)';
      out.wfOrder = law.c2 * pW > 1 ? 'zero order in WF₆ (surface saturated)' : 'first order in WF₆';
      if (settings.flowB / settings.flowA < 3) out.warnings.push('H₂:WF₆ below 3:1, the stoichiometric ratio: H₂ limits growth and HF etches the TiN.');
      out.notes.push('W needs a TiN or TiW adhesion layer: it does not stick to SiO₂, and WF₆ attacks bare Si.');
    } else if (recipe.anchor && (settings.recipe === 'lto' || settings.recipe === 'teos')) {
      const fraction = recipe.second ? settings.flowA / (settings.flowA + settings.flowB) : 1;
      pg = settings.pgFix ?? pTot * fraction;
      Ea = recipe.Ea;
      const a = recipe.anchor, aK = cvdKelvin(a.T);
      const krA = a.v * 1e-9 / 60 * recipe.N * CVD_KB * aK / a.pg;
      kr = krA * Math.exp(-Ea / CVD_KB_EV * (1 / kelvin - 1 / aK));
      out.structure = 'Amorphous SiO₂';
      out.illustrative = true;
      if (settings.recipe === 'lto') {
        if (settings.flowB / settings.flowA < 0.5) out.warnings.push('Too little O₂: the oxide becomes silicon-rich and the rate falls.');
        out.notes.push('LTO is deposited below 450 °C, so it can go over aluminium. Its step coverage is poor and it is densified by annealing.');
      } else {
        out.notes.push('TEOS oxide coats steps very conformally. At 725 °C, 190 mTorr and 50 sccm, DTU reports 10.5 nm/min: rates differ between furnaces by about a factor of 2.');
        if (settings.T > 740) out.warnings.push('Above about 740 °C gas-phase reactions degrade uniformity.');
      }
    } else if (settings.recipe === 'polySi') {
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
    out.sticking = recipe.sticking ?? 4 * kr / vbar;
  } else if (method === 'pecvd') {
    const pTot = settings.p * 100;
    if (settings.recipe === 'pecvdSiO2') {
      const a = recipe.anchor;
      const fP = (1 - Math.exp(-settings.power / 25)) / (1 - Math.exp(-a.power / 25));
      const fGas = (settings.flowA / a.flowA) ** 0.6 * (settings.p / a.p) ** 0.5 * Math.min(1, (settings.flowB / settings.flowA) / 2) ** 0.3;
      const fT = Math.exp(-0.05 / CVD_KB_EV * (1 / kelvin - 1 / cvdKelvin(a.T)));
      out.v = a.v * fP * fGas * fT * 1e-9 / 60;
      const ratio = settings.flowB / settings.flowA;
      out.oxide = { n: cvdClamp(1.46 + 0.06 * Math.max(0, 3 - ratio) - 0.01 * (settings.T - a.T) / 50, 1.44, 1.75), ratio };
      out.structure = 'Amorphous hydrogenated SiOₓ:H';
      out.illustrative = true;
      if (ratio < 2) out.warnings.push('N₂O/SiH₄ below about 2: the oxide becomes silicon-rich (higher n, absorbing).');
      if (settings.T < 200) out.notes.push('Below about 200 °C more hydrogen and Si–OH stay in the film; it etches faster in HF.');
    } else if (settings.recipe === 'pecvdSiN') {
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
      out.gibbs = recipe.gibbs.a - recipe.gibbs.b * kelvin; // kJ/mol (JANAF)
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
  } else if (method === 'excimer') {
    const E = CVD_EXCIMER;
    const optics = cvdExcimerOptics(settings);
    const R = 100 * settings.flowA / settings.flowB; // SiH₄/NH₃ or SiH₄/O₂ in %
    const inv = (kel) => 1 / (CVD_KB_EV * kel);
    const refK = cvdKelvin(settings.recipe === 'excimerSiO2' ? 200 : 300);
    out.excimer = { ...optics, R };
    out.sticking = 0.2; // radical value, as for Hg photo-CVD (illustrative)
    out.illustrative = true;
    if (settings.recipe === 'excimerSiO2') {
      const o = E.ox;
      const total = settings.flowA + settings.flowB + settings.flowC;
      // Fits to Fig. 5 (pressure) and Fig. 3 (gas ratio) at the paper's 1:10:55 mixture; other
      // mixtures, distances and intensities scale with the absorbed light (illustrative).
      const ref = cvdExcimerRef(settings, { flowA: 1, flowB: 10, flowC: 55, d: E.dRef, lamp: 20 });
      const fP = cvdLogInterp(CVD_BERGONZO.fig5, settings.p, 1, true) / cvdLogInterp(CVD_BERGONZO.fig5, 8);
      const fR = cvdLogInterp(CVD_BERGONZO.fig3, R, 1, true) / cvdLogInterp(CVD_BERGONZO.fig3, 10);
      const vRad = o.vRad * (optics.lamp / 20) * (optics.absorbed / ref.absorbed) * fP * fR * Math.exp(-(settings.d - E.dRef) / o.dLoss);
      const vSurf = o.vSurf * Math.exp(-o.eSurf * (inv(kelvin) - inv(refK)));
      const vPhoto = vRad > 0 ? 1 / (1 / vRad + 1 / vSurf) : 0;
      const vTherm = o.vTherm * (settings.p * settings.flowA / total) / (10 / 66) * Math.exp(-o.eTherm * (inv(kelvin) - inv(refK)));
      const raw = vPhoto + vTherm, vSupply = o.vSupply * settings.flowA;
      const vNm = raw / (1 + (raw / vSupply) ** 4) ** 0.25;
      out.v = vNm * 1e-9 / 60;
      Object.assign(out.excimer, { vRad, vSurf, vPhoto, vTherm, vSupply });
      const c = E.oxN;
      const dense = Math.min(2.0, c.n0 + c.s * Math.max(0, R - c.r1) ** 1.5);
      const porosity = c.p0 * (R / 10) ** c.rExp * Math.exp((settings.p - 10) / c.w) * Math.exp(c.e * (inv(kelvin) - inv(cvdKelvin(200))));
      const n = Math.max(1.2, dense - porosity);
      const H = Math.min(25, 10 * Math.exp((settings.p - 10) / 2.2) * Math.exp(0.35 * (inv(kelvin) - inv(cvdKelvin(200)))) * (1 + Math.max(0, R - 10) / 5));
      out.excFilm = { n, H, porous: n < 1.44, etch: 20 + 40 * Math.min(1, Math.max(0, dense - n) / 0.08), siRich: R > 10 };
      out.structure = n < 1.44 ? 'Porous, hydrogen-rich amorphous SiOₓ:H' : R > 10 ? 'Si-rich amorphous SiOₓ (more Si–H)' : 'Amorphous SiO₂';
      out.notes.push('SiH₄ does not absorb at 172 nm: only O₂ is split by the light. O atoms and ozone then attack the silane.');
      if (settings.lamp === 0) out.notes.push('Without the 172 nm light the gases hardly react below about 350 °C.');
      if (settings.p > 8.5) out.warnings.push('Above about 8.5 mbar the film is porous and hydrogen-rich (low n, fast etching in buffered HF).');
      if (R > 10) out.warnings.push(`SiH₄/O₂ = ${R.toFixed(0)} %: above about 10 % the film is Si-rich and n rises above that of thermal oxide.`);
      if (settings.purge) out.notes.push('The window purge makes no difference here: deposits on the window hardly absorb at 172 nm, and the SiO₂ rate does not fall in long runs.');
      if (settings.shade) out.notes.push('Half the wafer is shaded from the light. Rate and n are the same under the mask: the UV acts only in the gas, the radicals diffuse under the mask, and the surface reactions are thermal.');
    } else {
      const s = E.sin;
      const tableAbs = (r) => cvdExcimerRef(settings, { flowA: 20 * r / 100, flowB: 20, p: 10, d: E.dRef, lamp: 10 }).absorbed;
      const fR = (cvdLogInterp(CVD_BERGONZO.nitride, R) / tableAbs(R)) / (cvdLogInterp(CVD_BERGONZO.nitride, 10) / tableAbs(10));
      const vNm = settings.lamp > 0 ? 1.35 * (optics.lamp / 10) * (optics.absorbed / tableAbs(10)) * fR
        * Math.exp(-(settings.d - E.dRef) / s.dLoss) * Math.exp(-s.ea * (inv(kelvin) - inv(refK))) : 0;
      out.v = vNm * 1e-9 / 60;
      const purity = CVD_PURITY[settings.purity] ?? CVD_PURITY['5.0'];
      const oxygen = (purity.ppm - 10) / (purity.ppm - 10 + 300); // share of oxide character, illustrative
      const nPure = cvdLogInterp(CVD_BERGONZO.nitride, R, 2);
      const n = nPure - (nPure - 1.46) * oxygen;
      out.excFilm = { n, nPure, oxygen, H: 'below a few %' };
      out.structure = oxygen > 0.5 ? 'Amorphous SiOₓNᵧ, oxide-like (oxygen from the gas)' : oxygen > 0 ? 'Amorphous SiOₓNᵧ (oxygen from the gas)' : 'Amorphous SiNₓ, low hydrogen';
      out.notes.push('SiH₄ does not absorb at 172 nm: only NH₃ is split by the light (mostly NH₃ → NH₂ + H). The radicals then react with the silane.');
      if (settings.lamp === 0) out.notes.push('No deposition without UV.');
      if (R > 5) out.notes.push('At high SiH₄/NH₃ there are too few N radicals per silane: the Si–N bonding weakens and n falls.');
      if (oxygen > 0) out.warnings.push('Impure gas: O₂ and H₂O are far more reactive in the photochemistry than NH₃, so oxygen enters the film and it becomes oxide-like (size of the effect illustrative).');
      if (!settings.purge) out.warnings.push('No Ar window purge: an opaque deposit grows on the MgF₂ window and less light reaches the gas (rate falls during the run; time scale illustrative).');
    }
    if (settings.d !== E.dRef) out.notes.push('Distance dependence is illustrative: more light is absorbed over a longer path, but radicals made far from the wafer are lost before they arrive.');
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
    const gpcSat = cvdAldWindowGpc(settings.T, recipe.window ?? cvdAldGpc);
    const satA = 1 - Math.exp(-settings.pulseA / (recipe.satA ?? 0.005));
    const satB = 1 - Math.exp(-settings.pulseB / (recipe.satB ?? 0.008));
    const purgeNeed = recipe.purge ? cvdAldPurgeFromTable(settings.T, recipe.purge) : cvdAldPurgeNeeded(settings.T);
    const purgeShort = Math.max(0, 1 - Math.min(settings.purgeA, settings.purgeB) / purgeNeed);
    const dC = recipe.decompC ?? 300;
    const decomposition = settings.T > dC ? (0.02 * Math.exp((settings.T - dC) / 25) - 0.02) * (gpcSat / 0.1) : 0; // nm per cycle, illustrative
    const cvdPart = 0.3 * purgeShort * gpcSat + decomposition;
    const gpc = gpcSat * satA * satB + cvdPart;
    const cycleTime = settings.pulseA + settings.purgeA + settings.pulseB + settings.purgeB;
    Object.assign(out, { gpc, gpcSat, satA, satB, purgeNeed, purgeShort, cycleTime, cvdPart });
    out.v = gpc * 1e-9 / cycleTime;
    const crystalline = recipe.crystalC !== undefined && settings.T >= recipe.crystalC;
    const phase = { al2o3: 'Al₂O₃', hfo2: crystalline ? 'HfO₂, partly crystalline (monoclinic)' : 'HfO₂', tio2: crystalline ? 'TiO₂, anatase crystallites' : 'TiO₂', zno: 'ZnO' }[settings.recipe];
    out.structure = settings.recipe === 'zno' ? 'Polycrystalline wurtzite ZnO' : crystalline && settings.recipe !== 'al2o3' ? `Polycrystalline ${phase}` : `Amorphous ${phase}`;
    if (settings.T > dC) out.structure += ` (${recipe.precursor} decomposition contributes)`;
    if (purgeShort > 0.05) out.warnings.push(`Purges shorter than about ${purgeNeed.toFixed(0)} s at this temperature: leftover precursor mixes with the next pulse and gives CVD growth.`);
    if (satA < 0.95 || satB < 0.95) out.notes.push('A pulse is too short to saturate the surface. Growth per cycle drops below the window value.');
    if (settings.T > dC) out.warnings.push(`${recipe.precursor} decomposes above about ${dC} °C${recipe.window ? ' (illustrative onset)' : ''}: growth is no longer self-limiting.`);
    if (settings.T < 80) out.notes.push('Below 80 °C long purges are needed to remove water, and films are less dense.');
    if (recipe.crystalC && settings.recipe !== 'zno') out.notes.push(`Films grown above about ${recipe.crystalC} °C start to crystallise (illustrative boundary).`);
  }

  out.vNmMin = out.v * 1e9 * 60;
  const damage = cvdSubstrateDamage(settings);
  if (damage) {
    out.substrateDamage = damage;
    out.warnings.push(`${damage.name} above about ${damage.maxC} °C (${damage.basis}): ${damage.damage}.`);
  }
  if (out.h !== undefined && out.ratio === undefined) out.ratio = out.kr / out.h;
  out.regime = out.ratio !== undefined && Number.isFinite(out.ratio) ? cvdRegime(out.ratio) : null;
  return out;
}

// ---------------------------------------------------------------------------
// Precursor cards. Vapour pressures: Antoine log₁₀ p(bar) = A − B/(T + C), T in K
// (NIST WebBook), except WF₆ where T is in °C (Cady and Hargreaves via Wikipedia).
// valid: temperature range of the fit in °C; outside it the curve is an extrapolation.
export const CVD_VAPOUR = {
  TMA: { A: 4.67984, B: 1724.231, C: -31.398, valid: [63.8, 127.1], source: 'nistTma' },
  DEZ: { A: 4.41445, B: 1571.638, C: -34.978, valid: [-22.4, 117.9], source: 'nistDez' },
  TEOS: { A: 4.17312, B: 1561.277, C: -67.572, valid: [15.9, 168.6], source: 'nistTeos' },
  TiCl4: { A: 4.84969, B: 1990.235, C: 2.0, valid: [-23.2, 149.9], source: 'nistTicl4' },
  WF6: { A: 4.55569, B: 1021.208, C: 208.45, celsius: true, valid: [-70, 17], source: 'wikiWf6' },
};
export function cvdVapourPressure(species, celsius) {
  if (species === 'TMGa') return cvdTmgaVapourPressure(cvdKelvin(celsius));
  const a = CVD_VAPOUR[species];
  if (!a) return null;
  const T = a.celsius ? celsius : cvdKelvin(celsius);
  return 1e5 * 10 ** (a.A - a.B / (T + a.C)); // Pa
}
const CVD_SCRUB = {
  silane: 'Unreacted SiH₄ ignites in air: it is burned in a burn box or diluted with N₂ before the exhaust. H₂ is diluted.',
  hcl: 'HCl is removed in a wet (water or caustic) scrubber.',
  hf: 'HF is removed in a wet scrubber. Pumps and lines need fluorine-resistant materials.',
  arsine: 'AsH₃ is removed in a dry adsorber or burn box; the gas cabinet and exhaust are monitored for AsH₃.',
  aldTrap: 'Unreacted precursor is caught in a trap before the pump; the organic by-products go to the exhaust.',
  organics: 'Organic by-products and solvent vapour go to the exhaust (burner or scrubber).',
  ammonia: 'NH₃ is removed in a wet (acid) scrubber or burnt.',
};
export const CVD_PRECURSORS = {
  SiH4: { name: 'Silane SiH₄', state: 'Colourless gas (boils at −112 °C), from a cylinder', vapour: 'Gas above 1 atm at 20 °C',
    decomposition: 'Above 420 °C to Si + H₂', hazards: 'Pyrophoric: ignites in air. Extremely flammable, slightly toxic.', sources: ['wikiSilane'] },
  SiH2Cl2: { name: 'Dichlorosilane SiH₂Cl₂ (DCS)', state: 'Colourless gas (boils at 8 °C)', vapour: '167 kPa at 20 °C',
    decomposition: 'Self-ignites in air from 55 °C', hazards: 'Flammable, very toxic, corrosive. Hydrolyses in moist air to HCl.', sources: ['wikiDcs'] },
  WF6: { name: 'Tungsten hexafluoride WF₆', state: 'Colourless gas (boils at 17.1 °C, freezes at 2.3 °C)', vapour: '1.06 bar at 17 °C',
    decomposition: 'Reduced on hot Si and by H₂; deposition at 300–800 °C', hazards: 'Toxic and corrosive. Gives HF with moisture.', sources: ['wikiWf6'] },
  TEOS: { name: 'Tetraethyl orthosilicate Si(OC₂H₅)₄ (TEOS)', state: 'Colourless liquid (boils at 168 °C)', vapour: '0.18 kPa at 20 °C (Antoine fit)',
    decomposition: 'Above about 600 °C to SiO₂', hazards: 'Flammable (flash point 45 °C), harmful by inhalation.', sources: ['wikiTeos', 'nistTeos'] },
  TMA: { name: 'Trimethylaluminium Al(CH₃)₃ (TMA)', state: 'Colourless liquid (melts at 15 °C, boils at 125–130 °C)', vapour: '1.2 kPa at 20 °C',
    decomposition: 'Cracks from dimer to monomer when heated', hazards: 'Pyrophoric. Reacts violently with water. Severe skin burns.', sources: ['wikiTma', 'nistTma'] },
  DEZ: { name: 'Diethylzinc Zn(C₂H₅)₂ (DEZ)', state: 'Colourless liquid (boils at 117 °C)', vapour: '2.1 kPa at 20 °C (Antoine fit)',
    decomposition: 'See ALD window: CVD growth above about 250 °C (illustrative)', hazards: 'Pyrophoric, may explode in contact with water. Corrosive.', sources: ['wikiDez', 'nistDez'] },
  TiCl4: { name: 'Titanium tetrachloride TiCl₄', state: 'Colourless liquid (boils at 136 °C)', vapour: '1.3 kPa at 20 °C',
    decomposition: 'Stable; reacts with water to TiO₂ + HCl', hazards: 'Toxic and corrosive. Fumes in moist air, releasing HCl.', sources: ['wikiTicl4', 'nistTicl4'] },
  TMGa: { name: 'Trimethylgallium Ga(CH₃)₃ (TMGa)', state: 'Colourless liquid (boils at 55.7 °C)', vapour: '≈ 24 kPa at 20 °C',
    decomposition: 'Cracks on the hot substrate', hazards: 'Pyrophoric. Reacts with water, releasing methane.', sources: ['wikiTmga', 'nistTmga'] },
  AsH3: { name: 'Arsine AsH₃', state: 'Colourless gas (boils at −62.5 °C), from a cylinder', vapour: 'Gas, from a cylinder',
    decomposition: 'From about 230 °C to As + H₂', hazards: 'Extremely toxic, flammable, pyrophoric.', sources: ['wikiArsine'] },
  TDMAT: { name: 'Tetrakis(dimethylamido)titanium Ti(NMe₂)₄ (TDMAT)', state: 'Yellow liquid (boils at 50 °C at 0.05 mmHg)', vapour: 'Low: the bottle is heated to 75 °C',
    decomposition: 'See ALD window: above about 275 °C (illustrative)', hazards: 'Flammable, corrosive, reacts with water to give dimethylamine.', sources: ['wikiTdmat', 'upennAld'] },
  TDMAHf: { name: 'Tetrakis(dimethylamido)hafnium Hf(NMe₂)₄ (TDMAHf)', state: 'Heated source (bottle at 75 °C)', vapour: 'Low: the bottle is heated to 75 °C',
    decomposition: 'See ALD window: above about 300 °C (illustrative)', hazards: 'Reacts with water to give dimethylamine.', sources: ['upennAld'] },
  BBC: { name: 'Bis(benzene)chromium Cr(C₆H₆)₂ (BBC)', state: 'Solid, dissolved in toluene for liquid injection', vapour: 'Too low for a bubbler: flash-vaporised from solution',
    decomposition: 'In the gas phase and on the hot substrate', hazards: 'Toluene solution is flammable.', sources: ['michau'] },
  NH3: { name: 'Ammonia NH₃', state: 'Colourless gas (boils at −33 °C), liquefied in a cylinder', vapour: '8.6 bar at 20 °C',
    decomposition: 'Split by light below about 220 nm: NH₃ + hν (172 nm) → NH₂ + H', hazards: 'Toxic and corrosive (eyes, lungs). Flammable.', sources: ['wikiAmmonia', 'bergonzoSiN'] },
  O2: { name: 'Oxygen O₂', state: 'Colourless gas (boils at −183 °C), from a cylinder', vapour: 'Permanent gas at 20 °C',
    decomposition: 'Split into O atoms by light below about 242 nm (here 172 nm)', hazards: 'Oxidiser: other materials burn much more fiercely. Silane ignites with O₂, so the two gases are fed separately and meet only in the reaction cell.', sources: ['wikiOxygen', 'bergonzoSiO2'] },
  MBTC: { name: 'Monobutyltin trichloride n-BuSnCl₃ (MBTC)', state: 'Liquid, dissolved in methanol for the aerosol', vapour: 'Not needed: carried as droplets',
    decomposition: 'On the hot glass (550 °C)', hazards: 'Methanol solution is flammable and toxic. HCl forms.', sources: ['powell'] },
};
// Precursors shown for each recipe, and how the exhaust is treated.
export const CVD_RECIPE_PRECURSORS = {
  siEpi: { list: ['SiH4'], scrub: ['silane'] }, polySi: { list: ['SiH4'], scrub: ['silane'] }, nitride: { list: ['SiH2Cl2'], scrub: ['hcl'] },
  pecvdSiN: { list: ['SiH4'], scrub: ['silane'] }, apSiO2: { list: ['SiH4'], scrub: ['silane'] }, lto: { list: ['SiH4'], scrub: ['silane'] },
  teos: { list: ['TEOS'], scrub: ['organics'] }, tungsten: { list: ['WF6'], scrub: ['hf'] }, pecvdSiO2: { list: ['SiH4'], scrub: ['silane'] },
  pecvdTiC: { list: ['TiCl4'], scrub: ['hcl'] }, hwSi: { list: ['SiH4'], scrub: ['silane'] }, photoSiO2: { list: ['SiH4'], scrub: ['silane'] },
  excimerSiO2: { list: ['SiH4', 'O2'], scrub: ['silane'] }, excimerSiN: { list: ['SiH4', 'NH3'], scrub: ['silane', 'ammonia'] },
  gaas: { list: ['TMGa', 'AsH3'], scrub: ['arsine', 'organics'] }, crc: { list: ['BBC'], scrub: ['organics'] }, sno2: { list: ['MBTC'], scrub: ['hcl', 'organics'] },
  al2o3: { list: ['TMA'], scrub: ['aldTrap'] }, hfo2: { list: ['TDMAHf'], scrub: ['aldTrap'] }, tio2: { list: ['TDMAT'], scrub: ['aldTrap'] }, zno: { list: ['DEZ'], scrub: ['aldTrap'] },
};
export function cvdPrecursorCard(recipeId) {
  const entry = CVD_RECIPE_PRECURSORS[recipeId];
  const by = CVD_RECIPES[recipeId].species;
  return { precursors: entry.list.map((key) => ({ key, ...CVD_PRECURSORS[key] })), scrub: entry.scrub.map((k) => CVD_SCRUB[k]), byproducts: [by.by, by.by2].filter(Boolean) };
}

// ---------------------------------------------------------------------------
// Substrate temperature limits. Above maxC the substrate deforms: severity rises
// from 0 at maxC to 1 at fullC (illustrative scale between the cited points).
export const CVD_SUBSTRATE_LIMITS = {
  poly: { name: 'Polycarbonate', maxC: 130, fullC: 170, basis: 'glass transition ≈ 147 °C, upper working temperature 115–130 °C',
    damage: 'it softens, warps and yellows', tint: '#a8873f', source: 'wikiPc' },
  glass: { name: 'Float glass', maxC: 550, fullC: 650, basis: 'glass transition of flat soda-lime glass ≈ 564 °C',
    damage: 'it sags and warps', tint: null, source: 'wikiGlass' },
};
export function cvdSubstrateDamage(settings) {
  const limit = CVD_SUBSTRATE_LIMITS[settings.substrate];
  if (!limit || !(settings.T > limit.maxC)) return null;
  return { ...limit, severity: cvdClamp((settings.T - limit.maxC) / (limit.fullC - limit.maxC), 0.05, 1) };
}

// ---------------------------------------------------------------------------
// Stimulated CVD against the thermal route at the same substrate temperature.
// PECVD nitride: LPCVD nitride kinetics (Eₐ 1.45 eV, 2.7 nm/min at 776 °C, EPFL).
// PECVD and photo-CVD oxide: the LPCVD LTO recipe run at this temperature.
// Hot-wire Si: the LPCVD polysilicon recipe run at this temperature.
export const CVD_THERMAL_ROUTE = {
  pecvdSiN: { label: 'Thermal LPCVD nitride (Eₐ 1.45 eV)', short: 'thermal LPCVD nitride' },
  pecvdSiO2: { recipe: 'lto', label: 'Thermal LPCVD LTO recipe (Eₐ 0.6 eV, illustrative)', short: 'thermal LPCVD LTO' },
  photoSiO2: { recipe: 'lto', label: 'Thermal LPCVD LTO recipe (Eₐ 0.6 eV, illustrative)', short: 'thermal LPCVD LTO' },
  hwSi: { recipe: 'polySi', label: 'Thermal LPCVD polysilicon recipe (Eₐ 1.7 eV)', short: 'thermal LPCVD polysilicon' },
  // Excimer oxide: the paper's lamp-off control in the same cold-wall reactor (Eₐ 0.6 eV, as LTO).
  excimerSiO2: { lampOff: true, label: 'Lamp off, same reactor (Eₐ 0.6 eV)', short: 'the same reactor with the lamp off' },
  excimerSiN: { label: 'Thermal LPCVD nitride (Eₐ 1.45 eV)', short: 'thermal LPCVD nitride' },
};
// settings: the current conditions, used for the lamp-off route (otherwise the recipe defaults).
export function cvdThermalRoute(recipeId, celsius, settings = cvdNewSettings(recipeId)) {
  const route = CVD_THERMAL_ROUTE[recipeId];
  if (!route) return null;
  const vNmMin = route.lampOff ? cvdRates({ ...settings, lamp: 0, T: celsius }).vNmMin
    : route.recipe ? cvdRates({ ...cvdNewSettings(route.recipe), T: celsius }).vNmMin
      : 2.7 * Math.exp(-1.45 / CVD_KB_EV * (1 / cvdKelvin(celsius) - 1 / cvdKelvin(776)));
  return { ...route, vNmMin };
}
// Growth rate of the stimulated method over the thermal route at its own temperature.
export function cvdThermalRatio(settings, rates = cvdRates(settings)) {
  const route = cvdThermalRoute(settings.recipe, settings.T, settings);
  if (!route) return null;
  return { ...route, ratio: rates.vNmMin / Math.max(route.vNmMin, 1e-300) };
}

// ---------------------------------------------------------------------------
// Thermochemistry. ΔG°(T) ≈ ΔH°₂₉₈ − T ΔS°₂₉₈ from the NIST-JANAF 298.15 K values
// (kJ/mol and J/(mol K)): SiH₄ g 34.309, 204.653; SiH₂Cl₂ g −320.494, 286.734;
// SiO₂ quartz −910.857, 41.463; Si 0, 18.820; H₂ 0, 130.680; N₂ 0, 191.609;
// O₂ 0, 205.147; H₂O g −241.826, 188.834; HCl g −92.312, 186.901; N₂O g 82.048, 219.957;
// HF g −272.546, 173.780; W 0, 32.660; WF₆ g −1721.716, 341.127; NH₃ g −45.898, 192.774;
// Si₃N₄ cr −744.752, 101.294.
// Heat capacities are neglected, so values at high T are approximate.
export const CVD_THERMO = {
  silane: { reaction: 'SiH₄ (g) → Si (s) + 2 H₂ (g)', dH: -34.309, dS: 75.527 },
  silaneOx: { reaction: 'SiH₄ (g) + 2 O₂ (g) → SiO₂ (s) + 2 H₂O (g)', dH: -1428.818, dS: -195.816 },
  lto: { reaction: 'SiH₄ (g) + O₂ (g) → SiO₂ (s) + 2 H₂ (g)', dH: -945.166, dS: -106.977 },
  hto: { reaction: 'SiH₂Cl₂ (g) + 2 N₂O (g) → SiO₂ (s) + 2 HCl (g) + 2 N₂ (g)', dH: -939.083, dS: 71.835, label: 'HTO (high-temperature oxide, ≈ 900 °C)' },
  tungsten: { reaction: 'WF₆ (g) + 3 H₂ (g) → W (s) + 6 HF (g)', dH: 86.440, dS: 342.173 },
  silaneNitride: { reaction: '3 SiH₄ (g) + 4 NH₃ (g) → Si₃N₄ (s) + 12 H₂ (g)', dH: -664.087, dS: 284.399 },
};
// Recipes with a thermodynamic entry; oxide recipes also show HTO for comparison.
export const CVD_RECIPE_THERMO = {
  siEpi: ['silane'], polySi: ['silane'], hwSi: ['silane'], apSiO2: ['silaneOx', 'hto'], lto: ['lto', 'hto'], teos: ['hto'], tungsten: ['tungsten'],
  excimerSiO2: ['silaneOx', 'lto'], excimerSiN: ['silaneNitride'],
};
// ΔG in kJ/mol and log₁₀ K with K = exp(−ΔG/RT).
export function cvdGibbs(entry, kelvin) {
  const dG = entry.dH - kelvin * entry.dS / 1000;
  return { dG, log10K: -dG * 1000 / (8.314462618 * kelvin) / Math.LN10 };
}

// Conformality for the current settings in a trench of aspect ratio AR.
export function cvdStepCoverage(settings, rates) {
  const recipe = CVD_RECIPES[settings.recipe];
  if (recipe.method === 'ald') {
    // Self-limiting part: Gordon exposure model with the recipe's fill times (satA, satB).
    // CVD part (short purges, decomposition): reactive sticking 0.05 (illustrative).
    const ald = cvdAldDepthProfile(settings);
    const cvd = cvdTrenchProfile(0.05, settings.aspect, ald.length);
    const weight = rates.cvdPart / Math.max(rates.gpc, 1e-9);
    const profile = ald.map((c, i) => (1 - weight) * c + weight * cvd[i]);
    return { bottom: profile.at(-1), sticking: null, profile, exposure: cvdAldExposure(settings) };
  }
  const s = rates.sticking ?? 0.01;
  return { bottom: cvdConformality(s, settings.aspect), sticking: s, profile: cvdTrenchProfile(s, settings.aspect) };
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
const CVD_MELTING_K = { Tungsten: 3695, 'Hafnium oxide': 3031, 'Titanium dioxide': 2116, 'Zinc oxide': 2248, Silicon: 1687, 'Gallium arsenide': 1511, 'Titanium carbide': 3433, 'Tin oxide': 1903,
  'Chromium carbide': 2168, 'Silicon nitride': 2173, 'Silicon dioxide': 1986, 'Aluminium oxide': 2345 };
const CVD_AFFINITY = { tin: .6, si: .45, oxide: .36, glass: .36, steel: .66, poly: .38, gaas: .45 };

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
  // Particles nucleated in the gas phase roughen the film and break up the crystal,
  // in proportion to the share of growth they disturb (smooth, illustrative).
  const dust = recipe.method === 'apcvd' ? rates.particles ?? 0 : 0;
  const dusty = dust >= .5;
  const dustyHops = dust > 0 ? Math.exp(Math.log(hops) + dust * (Math.log(Math.min(hops, .3)) - Math.log(hops))) : hops;
  const seedsFrom = (h) => 13 + 19 / (1 + h); // the lattice model's default nucleus count
  const conditions = { hops: dustyHops, angularSpread: angularSpread + dust * (1.1 - angularSpread), affinity, amorphous, single, theta: null, dose: 0,
    ...(dust > 0 ? { seeds: Math.round(seedsFrom(dustyHops) + dust * (60 - seedsFrom(dustyHops))) } : micro ? { seeds: 60 } : {}) };
  const basis = dusty ? 'Gas-phase particles land on the film: many nuclei and a rough, hazy surface.'
    : dust > 0 ? 'Epitaxial film disturbed by some particles from the gas phase: defects and growing roughness.' : single ? 'Epitaxial: the film continues the substrate crystal, so there are no grain boundaries.'
    : amorphous ? 'Amorphous film: no grains.'
      : micro ? 'Fine-grained film: many nuclei.' : 'Polycrystalline film.';
  return { conditions, basis, structure };
}

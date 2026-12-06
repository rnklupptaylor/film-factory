// The Inspection Room (characterisation): instrument models for the samples made
// in the other rooms. Symbols follow common thin-film characterisation usage
// Physical models are standard textbook
// relations; where a number is a teaching choice it is marked illustrative.

export const CHR_SOURCES = {
  iso25178: { label: 'ISO 21920-2 / ISO 25178-2 · profile and areal parameters Ra, Rq, Sq', href: 'https://www.iso.org/standard/72226.html' },
  dektak: { label: 'Bruker DektakXT stylus profiler (stylus 0.05–25 µm, 0.03–15 mg)', href: 'https://www.bruker.com/en/products-and-solutions/test-and-measurement/stylus-profilometers/dektakxt.html' },
  johnson: { label: 'K. L. Johnson · Contact Mechanics (Cambridge University Press, 1985): Hertz contact, yield at p₀ ≈ 1.6 Y' },
  degroot: { label: 'P. de Groot · Coherence scanning interferometry, in Optical Measurement of Surface Topography (Springer, 2011)', href: 'https://doi.org/10.1007/978-3-642-12012-1_9' },
  fujiwara: { label: 'H. Fujiwara · Spectroscopic Ellipsometry: Principles and Applications (Wiley, 2007)', href: 'https://doi.org/10.1002/9780470060193' },
  ri: { label: 'refractiveindex.info: Si (Green 2008), SiO₂ (Malitson 1965), Si₃N₄ (Luke 2015), CdS (Treharne 2011), Au and Cu (Johnson and Christy 1972)', href: 'https://refractiveindex.info' },
  parratt: { label: 'L. G. Parratt · Phys. Rev. 95, 359 (1954)', href: 'https://doi.org/10.1103/PhysRev.95.359' },
  nevot: { label: 'L. Névot and P. Croce · Rev. Phys. Appl. 15, 761 (1980): interface roughness factor' },
  henke: { label: 'B. L. Henke, E. M. Gullikson, J. C. Davis · X-ray atomic scattering factors, At. Data Nucl. Data Tables 54, 181 (1993)', href: 'https://doi.org/10.1006/adnd.1993.1013' },
  nistXps: { label: 'NIST X-ray Photoelectron Spectroscopy Database (binding energies)', href: 'https://srdata.nist.gov/xps/' },
  moulder: { label: 'J. F. Moulder et al. · Handbook of X-ray Photoelectron Spectroscopy (Perkin-Elmer, 1992)' },
  wagner: { label: 'C. D. Wagner et al. · Surf. Interface Anal. 3, 211 (1981): atomic sensitivity factors' },
  seahDench: { label: 'M. P. Seah and W. A. Dench · Surf. Interface Anal. 1, 2 (1979): electron attenuation lengths', href: 'https://doi.org/10.1002/sia.740010103' },
  seahSpencer: { label: 'M. P. Seah and S. J. Spencer · Surf. Interface Anal. 33, 640 (2002): ultrathin SiO₂ on Si by XPS' },
  goldstein: { label: 'J. I. Goldstein et al. · Scanning Electron Microscopy and X-Ray Microanalysis, 4th ed. (Springer, 2018)', href: 'https://doi.org/10.1007/978-1-4939-6676-9' },
  kanaya: { label: 'K. Kanaya and S. Okayama · J. Phys. D 5, 43 (1972): electron range', href: 'https://doi.org/10.1088/0022-3727/5/1/308' },
  nistXray: { label: 'NIST X-ray Transition Energies Database', href: 'https://physics.nist.gov/PhysRefData/XrayTrans/Html/search.html' },
  villarrubia: { label: 'J. S. Villarrubia · J. Res. NIST 102, 425 (1997): tip dilation in AFM', href: 'https://doi.org/10.6028/jres.102.030' },
  iso2409: { label: 'ISO 2409:2020 · Paints and varnishes, cross-cut test', href: 'https://www.iso.org/standard/76569.html' },
  astmC1624: { label: 'ASTM C1624 · Adhesion strength of ceramic coatings by quantitative single-point scratch testing', href: 'https://www.astm.org/c1624-22.html' },
  bull: { label: 'S. J. Bull · Surf. Coat. Technol. 50, 25 (1991): failure modes in scratch adhesion testing' },
  hutchinson: { label: 'J. W. Hutchinson and Z. Suo · Adv. Appl. Mech. 29, 63 (1992): mixed-mode cracking in layered materials' },
  charalambides: { label: 'P. G. Charalambides et al. · J. Appl. Mech. 56, 77 (1989): four-point bend test' },
  dauskardt: { label: 'R. H. Dauskardt et al. · Eng. Fract. Mech. 61, 141 (1998): adhesion of thin-film interconnect structures' },
  iec62047: { label: 'IEC 62047-31:2019 · Four-point bending test for interfacial adhesion energy of layered MEMS materials', href: 'https://webstore.iec.ch/en/publication/30587' },
};

export const CHR_TECHNIQUES = {
  profile: { label: 'Profilometry', methods: ['stylus', 'csi'] },
  ellips: { label: 'Ellipsometry', methods: ['se'] },
  xray: { label: 'X-rays', methods: ['xrr', 'xps'] },
  micro: { label: 'Microscopy', methods: ['sem', 'afm'] },
  adhesion: { label: 'Adhesion', methods: ['tape', 'scratch', 'bend'] },
};

export const CHR_METHODS = {
  stylus: {
    family: 'profile', label: 'Stylus profilometry', title: 'Stylus profilometry',
    summary: 'A diamond stylus is dragged across a step at the edge of the film. Its vertical deflection gives a height profile: the step height is the film thickness, and the trace gives the roughness Ra and Rq.',
    hardware: 'Diamond stylus on a low-force arm, inductive (LVDT) height sensor, motorised stage. The step comes from a masked edge, lift-off or a scratch to the substrate.',
    measures: 'Thickness (step) and roughness',
    samples: ['thermalOx', 'nitride', 'auSi', 'cu', 'solgel', 'cds', 'nip'], plots: ['profile', 'contact', 'roughness'],
  },
  csi: {
    family: 'profile', label: 'Coherence scanning interferometry', title: 'Coherence scanning interferometry',
    summary: 'White light from the sample interferes with a reference beam while the objective scans in height. Fringes appear only where the optical paths match, so the peak of the fringe envelope gives the surface height at every pixel.',
    hardware: 'White LED, interference objective (Michelson or Mirau), piezo z-scanner and camera.',
    measures: 'Areal topography, step height, roughness',
    samples: ['thermalOx', 'nitride', 'auSi', 'cu', 'solgel', 'cds', 'nip'], plots: ['signal', 'profile', 'lateral'],
  },
  se: {
    family: 'ellips', label: 'Spectroscopic ellipsometry', title: 'Spectroscopic ellipsometry',
    summary: 'Polarised light reflected from the film changes its polarisation. The ratio of the p and s reflection coefficients gives Ψ and Δ at each wavelength. A layer model is fitted to the data to find the thickness and optical constants.',
    hardware: 'Broadband lamp, polariser, sample at the angle of incidence θ, rotating compensator or analyser, spectrometer.',
    measures: 'Thickness of individual layers, optical constants, porosity',
    samples: ['thermalOx', 'native', 'nitride', 'ald', 'solgel', 'cds', 'auSi', 'cu'], plots: ['psi', 'delta', 'mse'],
  },
  xrr: {
    family: 'xray', label: 'X-ray reflectivity', title: 'X-ray reflectivity',
    summary: 'Cu Kα X-rays are reflected at grazing angles. Below the critical angle all X-rays are reflected; above it the reflectivity falls steeply and Kiessig fringes from the film appear. The model is fitted with the Parratt recursion.',
    hardware: 'Cu Kα tube with mirror and slits, sample stage, detector on the 2θ arm (same set-up as X-ray diffraction, at very small angles).',
    measures: 'Thickness 0.5–400 nm, density, surface and interface roughness',
    samples: ['native', 'thermalOx', 'ald', 'auSi', 'auTi', 'solgel', 'cds'], plots: ['curve', 'density'],
  },
  xps: {
    family: 'xray', label: 'X-ray photoelectron spectroscopy', title: 'X-ray photoelectron spectroscopy',
    summary: 'X-rays eject core electrons. Their kinetic energy gives the binding energy, E_B = hν − E_k − φ, which identifies the element and its chemical state. Only electrons from the top few nanometres escape without losing energy.',
    hardware: 'Al or Mg Kα X-ray source, hemispherical electron analyser, ultra-high vacuum.',
    measures: 'Surface composition and chemical states, ultrathin layer thickness',
    samples: ['native', 'thermalOx', 'nitride', 'ald', 'solgel', 'auSi', 'cu', 'cds', 'nip', 'dlc'], plots: ['survey', 'region', 'depth'],
  },
  sem: {
    family: 'micro', label: 'Scanning electron microscopy', title: 'Scanning electron microscopy',
    summary: 'A focused electron beam is scanned over the sample. Secondary electrons show topography, back-scattered electrons show atomic-number contrast, and characteristic X-rays (EDS) give the composition of the interaction volume.',
    hardware: 'Field-emission electron column, in-lens and Everhart–Thornley secondary-electron detectors, back-scatter detector, EDS X-ray detector.',
    measures: 'Morphology, cross-section thickness, composition',
    samples: ['thermalOx', 'ald', 'auSi', 'auTi', 'cu', 'cds', 'nip', 'dlc', 'tin'], plots: ['volume', 'eds', 'contrast'],
  },
  afm: {
    family: 'micro', label: 'Atomic force microscopy', title: 'Atomic force microscopy',
    summary: 'A sharp tip on a cantilever is scanned over the surface. A laser on the cantilever measures its deflection, and feedback keeps the force (contact mode) or the oscillation amplitude (tapping mode) constant. The image is the tip shape convolved with the surface.',
    hardware: 'Piezo scanner, cantilever with tip, laser and four-quadrant photodiode, feedback controller.',
    measures: 'Topography, roughness Sq, grain size',
    samples: ['thermalOx', 'ald', 'solgel', 'auSi', 'cu', 'cds', 'nip', 'dlc'], plots: ['image', 'line', 'stats'],
  },
  tape: {
    family: 'adhesion', label: 'Tape test (cross-cut)', title: 'Cross-cut tape test',
    summary: 'A lattice is cut through the film, adhesive tape is pressed on and pulled off, and the cut area is compared with the reference pictures of ISO 2409. The test rates adhesion; it does not measure it.',
    hardware: 'Multi-blade cutter or single blade with guide, brush, adhesive tape, magnifier.',
    measures: 'Adhesion class 0–5 (qualitative)',
    samples: ['auSi', 'auTi', 'cu', 'cuNoTi', 'solgel', 'cds', 'dlcNo', 'dlc'], plots: ['grid', 'energy'],
  },
  scratch: {
    family: 'adhesion', label: 'Scratch test', title: 'Scratch test (ASTM C1624)',
    summary: 'A Rockwell C diamond is drawn across the coating while the normal load rises. Critical loads mark the first cracks (Lc1), the first delamination (Lc2) and the exposure of the substrate (Lc3). They measure practical, not fundamental, adhesion.',
    hardware: 'Rockwell C diamond (200 µm tip radius), load cell, friction-force sensor, acoustic-emission sensor, optical microscope.',
    measures: 'Critical loads Lc1, Lc2, Lc3 (semi-quantitative)',
    samples: ['dlc', 'dlcNo', 'tin', 'nip'], plots: ['trace', 'track'],
  },
  bend: {
    family: 'adhesion', label: 'Four-point bend test', title: 'Four-point bend test',
    summary: 'The film stack is bonded between two silicon beams and a notch is cut to the interface. In four-point bending a crack runs along the weakest interface at a constant load. The plateau load P_c gives the interfacial fracture energy G_c.',
    hardware: 'Four-point bend fixture with inner and outer pins, displacement-controlled load frame, load cell.',
    measures: 'Interfacial fracture energy G_c (quantitative)',
    samples: ['cu', 'cuNoTi', 'auSi', 'auTi', 'ald'], plots: ['load', 'energy'],
  },
};

// ------------------------------------------------------------------ elements
// Z, A; EDS lines [line energy, edge energy] in keV (NIST X-ray transition
// energies); XPS core levels [orbital, binding energy of the element (eV),
// spin–orbit splitting (eV), area of the lower-j peak relative to the upper-j
// peak, sensitivity factor of the whole level (after Wagner et al.)].
export const CHR_ELEMENTS = {
  B: { Z: 5, A: 10.81, K: [0.183, 0.188], xps: [['1s', 193.0, 0, 0, 0.13]] },
  C: { Z: 6, A: 12.011, K: [0.277, 0.284], xps: [['1s', 284.8, 0, 0, 0.25]] },
  N: { Z: 7, A: 14.007, K: [0.392, 0.410], xps: [['1s', 397.5, 0, 0, 0.42]] },
  O: { Z: 8, A: 15.999, K: [0.525, 0.543], xps: [['1s', 531.0, 0, 0, 0.66]], auger: 509 },
  Na: { Z: 11, A: 22.99, K: [1.041, 1.072], xps: [['1s', 1071.8, 0, 0, 2.3]] },
  Mg: { Z: 12, A: 24.305, K: [1.254, 1.305], xps: [['2p', 49.8, 0, 0, 0.12]] },
  Al: { Z: 13, A: 26.982, K: [1.487, 1.560], xps: [['2p', 72.7, 0.41, 0.5, 0.185], ['2s', 117.8, 0, 0, 0.23]] },
  Si: { Z: 14, A: 28.086, K: [1.740, 1.839], xps: [['2p', 99.4, 0.61, 0.5, 0.27], ['2s', 150.5, 0, 0, 0.26]] },
  P: { Z: 15, A: 30.974, K: [2.013, 2.145], xps: [['2p', 129.6, 0.84, 0.5, 0.39], ['2s', 188.9, 0, 0, 0.29]] },
  S: { Z: 16, A: 32.06, K: [2.307, 2.472], xps: [['2p', 161.7, 1.18, 0.5, 0.54], ['2s', 225.7, 0, 0, 0.4]] },
  Ca: { Z: 20, A: 40.078, K: [3.692, 4.038], xps: [['2p', 347.0, 3.5, 0.5, 1.6]] },
  Ti: { Z: 22, A: 47.867, K: [4.511, 4.966], L: [0.452, 0.454], xps: [['2p', 453.9, 6.1, 0.5, 1.8]] },
  Cr: { Z: 24, A: 51.996, K: [5.415, 5.989], L: [0.573, 0.574], xps: [['2p', 574.2, 9.3, 0.5, 2.3]] },
  Fe: { Z: 26, A: 55.845, K: [6.404, 7.112], L: [0.705, 0.707], xps: [['2p', 706.8, 13.1, 0.5, 3.8]] },
  Ni: { Z: 28, A: 58.693, K: [7.478, 8.333], L: [0.851, 0.853], xps: [['2p', 852.7, 17.3, 0.5, 4.5], ['3p', 66.2, 0, 0, 0.5]] },
  Cu: { Z: 29, A: 63.546, K: [8.048, 8.979], L: [0.930, 0.933], xps: [['2p', 932.6, 19.8, 0.5, 6.3], ['3p', 75.1, 0, 0, 0.9]], auger: 918.6 },
  Ag: { Z: 47, A: 107.87, L: [2.984, 3.351], xps: [['3d', 368.2, 6.0, 2 / 3, 5.5]] },
  Cd: { Z: 48, A: 112.41, L: [3.134, 3.538], xps: [['3d', 405.2, 6.74, 2 / 3, 5.8]] },
  In: { Z: 49, A: 114.82, L: [3.287, 3.730], xps: [['3d', 444.4, 7.54, 2 / 3, 6.5]] },
  Sn: { Z: 50, A: 118.71, L: [3.444, 3.929], xps: [['3d', 485.0, 8.41, 2 / 3, 7.2]] },
  Au: { Z: 79, A: 196.97, M: [2.123, 2.206], L: [9.713, 11.919], xps: [['4f', 84.0, 3.67, 0.75, 5.0], ['4d', 335.1, 17.9, 2 / 3, 2.4]] },
};

// ----------------------------------------------------------------- materials
// rho (g/cm³); xr: X-ray δ and β per unit density at Cu Kα (δ·10⁶, β·10⁸ per
// g cm⁻³), from Henke atomic scattering factors; H hardness (GPa), E modulus
// (GPa), ν Poisson ratio (typical thin-film values, approximate); atoms: formula;
// xps: chemical states [element, atoms in formula, binding energy of the first
// level]; att: electron attenuation length relative to SiO₂ (approximate).
export const CHR_MATERIALS = {
  si: { label: 'Si', rho: 2.329, xr: [3.2539, 7.4164], H: 12, E: 169, nu: 0.22, atoms: { Si: 1 }, xps: [['Si', 1, 99.4, 'Si⁰']], att: 0.9, optics: 'si', metal: false },
  sio2: { label: 'SiO₂', rho: 2.2, xr: [3.2392, 4.1859], H: 8.5, E: 72, nu: 0.17, atoms: { Si: 1, O: 2 }, xps: [['Si', 1, 103.5, 'SiO₂'], ['O', 2, 532.9, 'SiO₂']], att: 1, optics: 'sio2' },
  si3n4: { label: 'Si₃N₄', rho: 3.1, xr: [3.2397, 4.7899], H: 20, E: 250, nu: 0.25, atoms: { Si: 3, N: 4 }, xps: [['Si', 3, 101.8, 'Si₃N₄'], ['N', 4, 397.5, 'Si₃N₄']], att: 0.85, optics: 'si3n4' },
  al2o3: { label: 'Al₂O₃ (ALD)', rho: 3.0, xr: [3.1801, 3.6733], H: 10, E: 170, nu: 0.24, atoms: { Al: 2, O: 3 }, xps: [['Al', 2, 74.6, 'Al₂O₃'], ['O', 3, 531.1, 'Al₂O₃']], att: 0.85, optics: 'al2o3' },
  au: { label: 'Au', rho: 19.32, xr: [2.4404, 25.12], H: 1.0, E: 79, nu: 0.42, atoms: { Au: 1 }, xps: [['Au', 1, 84.0, 'Au⁰']], att: 0.5, optics: 'au', metal: true },
  ti: { label: 'Ti', rho: 4.5, xr: [2.9788, 25.0159], H: 3, E: 116, nu: 0.32, atoms: { Ti: 1 }, xps: [['Ti', 1, 453.9, 'Ti⁰']], att: 0.7, optics: 'ti', metal: true },
  cu: { label: 'Cu', rho: 8.96, xr: [2.7263, 6.1302], H: 1.5, E: 120, nu: 0.34, atoms: { Cu: 1 }, xps: [['Cu', 1, 932.6, 'Cu⁰']], att: 0.55, optics: 'cu', metal: true },
  cu2o: { label: 'Cu₂O', rho: 6.0, xr: [2.75, 7.5], H: 2, E: 30, nu: 0.45, atoms: { Cu: 2, O: 1 }, xps: [['Cu', 2, 932.4, 'Cu₂O'], ['O', 1, 530.3, 'Cu₂O']], att: 0.7 },
  cds: { label: 'CdS', rho: 4.82, xr: [2.8616, 23.4227], H: 1.2, E: 50, nu: 0.38, atoms: { Cd: 1, S: 1 }, xps: [['Cd', 1, 405.2, 'CdS'], ['S', 1, 161.7, 'CdS']], att: 0.75, optics: 'cds' },
  cdoh: { label: 'Cd(OH)₂ / CdO', rho: 4.8, xr: [2.85, 20], atoms: { Cd: 1, O: 2 }, xps: [['Cd', 1, 405.6, 'Cd(OH)₂'], ['O', 2, 531.4, 'OH⁻']], att: 0.8 },
  nip: { label: 'Ni–P (10 wt% P)', rho: 7.9, xr: [2.7747, 6.0552], H: 5.5, E: 170, nu: 0.3, atoms: { Ni: 4.75, P: 1 }, xps: [['Ni', 4.75, 852.8, 'Ni–P'], ['P', 1, 129.6, 'Ni–P']], att: 0.6, metal: true },
  niox: { label: 'Ni(OH)₂ + phosphate', rho: 4, xr: [2.8, 6], atoms: { Ni: 1, O: 3, P: 0.25 }, xps: [['Ni', 1, 855.8, 'Ni(OH)₂'], ['O', 3, 531.3, 'OH⁻, PO₄³⁻'], ['P', 0.25, 133.3, 'PO₄³⁻']], att: 0.8 },
  dlc: { label: 'DLC (a-C:H)', rho: 2.0, xr: [3.2125, 0.5124], H: 20, E: 180, nu: 0.25, atoms: { C: 1 }, xps: [['C', 0.45, 284.4, 'sp² C'], ['C', 0.55, 285.3, 'sp³ C']], att: 0.9 },
  cr: { label: 'Cr', rho: 7.19, xr: [2.9397, 29.973], H: 4, E: 279, nu: 0.21, atoms: { Cr: 1 }, xps: [['Cr', 1, 574.2, 'Cr⁰']], att: 0.6, metal: true },
  tin: { label: 'TiN', rho: 5.4, xr: [3.033, 19.543], H: 22, E: 450, nu: 0.25, atoms: { Ti: 1, N: 1 }, xps: [['Ti', 1, 455.1, 'TiN'], ['N', 1, 397.0, 'TiN']], att: 0.65, metal: true },
  steel: { label: 'Steel', rho: 7.9, xr: [2.8532, 36.8362], H: 7, E: 210, nu: 0.3, atoms: { Fe: 0.7, Cr: 0.19, Ni: 0.09 }, xps: [['Fe', 0.7, 706.8, 'Fe⁰']], att: 0.55, metal: true },
  glass: { label: 'Soda-lime glass', rho: 2.5, xr: [3.2, 4.6], H: 5.5, E: 70, nu: 0.22, atoms: { Si: 1, O: 2.45, Na: 0.4, Ca: 0.15, Mg: 0.1 }, xps: [['Si', 1, 103.3, 'silicate'], ['O', 2.45, 532.3, 'silicate']], att: 1, optics: 'glass' },
  // Films and substrates of the Atom Shop (Stocker wafers). X-ray δ from the
  // electron density (Z/A), β from Cu Kα mass attenuation coefficients;
  // mechanical values are typical thin-film or bulk values (illustrative).
  ag: { label: 'Ag', rho: 10.5, xr: [2.79, 26.7], H: 1.0, E: 83, nu: 0.37, atoms: { Ag: 1 }, xps: [['Ag', 1, 368.2, 'Ag⁰']], att: 0.5, metal: true },
  al: { label: 'Al', rho: 2.70, xr: [3.14, 5.97], H: 0.6, E: 70, nu: 0.35, atoms: { Al: 1 }, xps: [['Al', 1, 72.7, 'Al⁰']], att: 0.9, metal: true },
  ito: { label: 'ITO (In₂O₃:Sn)', rho: 7.1, xr: [2.81, 24.9], H: 7, E: 120, nu: 0.35, atoms: { In: 1.8, Sn: 0.2, O: 3 }, xps: [['In', 1.8, 444.6, 'In₂O₃'], ['Sn', 0.2, 486.6, 'SnO₂'], ['O', 3, 530.0, 'oxide']], att: 0.75 },
  insn: { label: 'In–Sn alloy', rho: 7.3, xr: [2.80, 25.5], H: 0.2, E: 15, nu: 0.42, atoms: { In: 0.9, Sn: 0.1 }, xps: [['In', 0.9, 443.8, 'In⁰'], ['Sn', 0.1, 485.0, 'Sn⁰']], att: 0.6, metal: true },
  boro: { label: 'Borosilicate glass', rho: 2.23, xr: [3.24, 4.0], H: 6, E: 64, nu: 0.2, atoms: { Si: 1, O: 2.3, B: 0.28, Na: 0.09 }, xps: [['Si', 1, 103.3, 'silicate'], ['O', 2.3, 532.6, 'silicate'], ['B', 0.28, 193.0, 'B₂O₃']], att: 1, optics: 'boro' },
  pc: { label: 'Polycarbonate', rho: 1.20, xr: [3.41, 0.67], H: 0.15, E: 2.4, nu: 0.37, atoms: { C: 16, O: 3 }, xps: [['C', 12, 284.7, 'aromatic C'], ['C', 3, 286.1, 'C–O'], ['C', 1, 290.4, 'O–(C=O)–O'], ['O', 3, 533.0, 'C–O']], att: 1.1, optics: 'pc' },
  pi: { label: 'Polyimide (Kapton)', rho: 1.42, xr: [3.32, 0.73], H: 0.4, E: 2.5, nu: 0.34, atoms: { C: 22, N: 2, O: 5 }, xps: [['C', 16, 284.6, 'aromatic C'], ['C', 2, 285.7, 'C–N'], ['C', 4, 288.5, 'C=O'], ['N', 2, 400.6, 'imide N'], ['O', 5, 532.0, 'C=O']], att: 1.1, optics: 'pi' },
  adv: { label: 'Adventitious carbon', rho: 1.2, xr: [3.2, 1], atoms: { C: 1, O: 0.2 }, xps: [['C', 0.8, 284.8, 'C–C, C–H'], ['C', 0.12, 286.4, 'C–O'], ['C', 0.08, 288.8, 'O–C=O'], ['O', 0.2, 532.5, 'C–O']], att: 1.1 },
};

// ------------------------------------------------------------------- samples
// Layers from the top of the film down; t is the true thickness (nm), which
// differs a little from the nominal value so that a measurement has something to
// find. rough: rms roughness of the top of the layer (nm); corr: lateral feature
// size (nm). Gc: interfacial fracture energy (J/m²) and stress (GPa, + tensile)
// are typical literature ranges, illustrative.
export const CHR_SAMPLES = {
  thermalOx: { label: 'Thermal SiO₂ on Si', from: 'Reference sample', nominal: '100 nm SiO₂', substrate: 'si',
    layers: [{ mat: 'sio2', t: 102.4, rough: 0.25 }], corr: 40, kind: 'smooth', Gc: 20, stress: -0.3 },
  native: { label: 'Si wafer with native oxide', from: 'Reference sample', nominal: 'About 1.5 nm SiO₂', substrate: 'si',
    layers: [{ mat: 'sio2', t: 1.6, rough: 0.15 }], corr: 30, kind: 'smooth' },
  nitride: { label: 'LPCVD Si₃N₄ on Si', from: 'Reaction Room', nominal: '150 nm Si₃N₄', substrate: 'si',
    layers: [{ mat: 'sio2', t: 1.2, rough: 0.4, surface: true }, { mat: 'si3n4', t: 148.6, rough: 0.5 }], corr: 40, kind: 'smooth', Gc: 15, stress: 1.0 },
  ald: { label: 'ALD Al₂O₃ on Si', from: 'Reaction Room', nominal: '20 nm Al₂O₃ (200 cycles)', substrate: 'si',
    layers: [{ mat: 'al2o3', t: 21.3, rough: 0.3 }], corr: 30, kind: 'smooth', Gc: 8, stress: 0.4 },
  solgel: { label: 'Sol-gel SiO₂ on Si (fired at 500 °C)', from: 'Wet Lab', nominal: '120 nm, porous', substrate: 'si',
    layers: [{ mat: 'sio2', t: 117.5, rough: 0.6, porosity: 0.3 }], corr: 40, kind: 'smooth', Gc: 6, stress: 0.1, H: 1.5 },
  auSi: { label: 'Au on Si, no adhesion layer', from: 'Atom Shop', nominal: '50 nm Au', substrate: 'si',
    layers: [{ mat: 'au', t: 51.6, rough: 1.3 }], corr: 35, kind: 'grains', Gc: 0.4, stress: 0.1 },
  auTi: { label: 'Au on 5 nm Ti on Si', from: 'Atom Shop', nominal: '50 nm Au on 5 nm Ti', substrate: 'si',
    layers: [{ mat: 'au', t: 50.8, rough: 1.2 }, { mat: 'ti', t: 5.3, rough: 0.6 }], corr: 35, kind: 'grains', Gc: 8, stress: 0.1 },
  cu: { label: 'Electroplated Cu on Ti/Cu seed on Si', from: 'Wet Lab', nominal: '2 µm Cu', substrate: 'si',
    layers: [{ mat: 'cu2o', t: 1.5, rough: 18, surface: true }, { mat: 'cu', t: 2040, rough: 18 }, { mat: 'ti', t: 20, rough: 1 }], corr: 400, kind: 'grains', Gc: 10, stress: 0.03 },
  cuNoTi: { label: 'Electroplated Cu on Cu seed on SiO₂ (no Ti)', from: 'Wet Lab', nominal: '2 µm Cu', substrate: 'si',
    layers: [{ mat: 'cu', t: 2040, rough: 18 }, { mat: 'sio2', t: 100, rough: 0.3 }], corr: 400, kind: 'grains', Gc: 1.0, stress: 0.03 },
  cds: { label: 'CBD CdS on glass', from: 'Wet Lab', nominal: '80 nm CdS', substrate: 'glass',
    layers: [{ mat: 'cdoh', t: 0.6, rough: 4, surface: true }, { mat: 'cds', t: 76, rough: 4 }], corr: 60, kind: 'grains', Gc: 4, stress: 0.2 },
  nip: { label: 'Electroless Ni–P on steel', from: 'Wet Lab', nominal: '10 µm Ni–P', substrate: 'steel',
    layers: [{ mat: 'niox', t: 1.5, rough: 25, surface: true }, { mat: 'nip', t: 10300, rough: 25 }], corr: 900, kind: 'nodules', Gc: 12, stress: -0.05 },
  dlc: { label: 'DLC on steel with Cr interlayer', from: 'Reaction Room (PECVD)', nominal: '2 µm DLC on 0.3 µm Cr', substrate: 'steel',
    layers: [{ mat: 'dlc', t: 2000, rough: 1.0 }, { mat: 'cr', t: 300, rough: 1 }], corr: 50, kind: 'smooth', Gc: 20, stress: -1.0 },
  dlcNo: { label: 'DLC directly on steel', from: 'Reaction Room (PECVD)', nominal: '2 µm DLC', substrate: 'steel',
    layers: [{ mat: 'dlc', t: 2000, rough: 1.0 }], corr: 50, kind: 'smooth', Gc: 6, stress: -0.8 },
  tin: { label: 'TiN on hardened steel', from: 'Atom Shop (reactive sputtering)', nominal: '3 µm TiN', substrate: 'steel',
    layers: [{ mat: 'tin', t: 3000, rough: 8 }], corr: 150, kind: 'grains', Gc: 80, stress: -3.0 },
};

export const CHR_ADV = { mat: 'adv', t: 0.6, rough: 0 };
// Native or sputtered alumina (same constants as the ALD film).
CHR_MATERIALS.alox = { ...CHR_MATERIALS.al2o3, label: 'Al₂O₃' };

export function chrFilm(sample) {
  return sample.layers.find((l) => !l.surface) ?? sample.layers[0];
}

export function chrFilmThickness(sample) {
  return sample.layers.reduce((sum, l) => sum + l.t, 0);
}

// Deterministic pseudo-random numbers (xorshift) so that "measured" data do not
// change between redraws.
export function chrRandom(seed = 1) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
export function chrGauss(rand) {
  const u = Math.max(1e-12, rand()), v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
const chrHash = (text) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const chrClamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

// ------------------------------------------------------------ complex numbers
const chrCx = (re, im = 0) => [re, im];
const chrCadd = (a, b) => [a[0] + b[0], a[1] + b[1]];
const chrCsub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const chrCmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const chrCdiv = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
const chrCexp = (a) => { const m = Math.exp(a[0]); return [m * Math.cos(a[1]), m * Math.sin(a[1])]; };
const chrCabs = (a) => Math.hypot(a[0], a[1]);
const chrCarg = (a) => Math.atan2(a[1], a[0]);
function chrCsqrt(a) {
  const r = chrCabs(a);
  let re = Math.sqrt(Math.max(0, (r + a[0]) / 2));
  let im = Math.sqrt(Math.max(0, (r - a[0]) / 2));
  if (a[1] < 0) im = -im;
  return [re, im];
}
export const chrComplex = { cx: chrCx, cadd: chrCadd, csub: chrCsub, cmul: chrCmul, cdiv: chrCdiv, cexp: chrCexp, cabs: chrCabs, carg: chrCarg, csqrt: chrCsqrt };

// ------------------------------------------------------------- optical models
// n and k from 300 to 1000 nm in 25 nm steps (refractiveindex.info data).
const CHR_NK_TABLES = {
  si: [4.976, 4.234, 5.154, 3.202, 5.494, 2.938, 6.753, 1.558, 5.613, 0.296, 5.034, 0.157, 4.691, 0.086, 4.458, 0.059, 4.294, 0.044, 4.172, 0.035, 4.077, 0.028, 4.002, 0.023, 3.940, 0.020, 3.889, 0.017, 3.844, 0.014, 3.806, 0.012, 3.772, 0.011, 3.743, 0.009, 3.717, 0.008, 3.695, 0.007, 3.675, 0.005, 3.657, 0.004, 3.641, 0.004, 3.627, 0.003, 3.614, 0.002, 3.602, 0.002, 3.591, 0.001, 3.581, 0.001, 3.572, 0.001],
  cds: [2.616, 0.387, 2.555, 0.379, 2.523, 0.367, 2.510, 0.354, 2.509, 0.340, 2.519, 0.326, 2.543, 0.311, 2.601, 0.288, 2.680, 0.156, 2.583, 0.016, 2.494, 0, 2.446, 0, 2.414, 0, 2.390, 0, 2.372, 0, 2.356, 0, 2.343, 0, 2.332, 0, 2.323, 0, 2.315, 0, 2.308, 0, 2.302, 0, 2.296, 0, 2.291, 0, 2.287, 0, 2.283, 0, 2.280, 0, 2.277, 0, 2.274, 0],
  au: [1.526, 1.888, 1.515, 1.892, 1.493, 1.868, 1.470, 1.915, 1.468, 1.953, 1.453, 1.951, 1.383, 1.915, 1.270, 1.847, 0.971, 1.874, 0.592, 2.136, 0.424, 2.472, 0.320, 2.777, 0.249, 3.074, 0.197, 3.354, 0.156, 3.602, 0.137, 3.837, 0.131, 4.062, 0.134, 4.278, 0.139, 4.491, 0.146, 4.700, 0.154, 4.908, 0.161, 5.115, 0.164, 5.319, 0.168, 5.524, 0.174, 5.723, 0.188, 5.909, 0.202, 6.096, 0.215, 6.283, 0.228, 6.473],
  cu: [1.402, 1.674, 1.363, 1.799, 1.366, 1.897, 1.344, 2.012, 1.313, 2.131, 1.260, 2.274, 1.240, 2.393, 1.246, 2.495, 1.213, 2.571, 1.156, 2.603, 1.007, 2.582, 0.768, 2.677, 0.494, 2.962, 0.285, 3.309, 0.238, 3.626, 0.217, 3.905, 0.211, 4.159, 0.222, 4.388, 0.237, 4.611, 0.246, 4.815, 0.254, 5.013, 0.262, 5.212, 0.276, 5.420, 0.290, 5.627, 0.302, 5.825, 0.307, 6.002, 0.313, 6.180, 0.318, 6.357, 0.326, 6.543],
  ti: [1.444, 2.449, 1.575, 2.693, 1.787, 2.853, 1.948, 2.916, 2.091, 2.956, 2.187, 3.000, 2.267, 3.038, 2.326, 3.114, 2.373, 3.208, 2.454, 3.319, 2.542, 3.435, 2.587, 3.548, 2.636, 3.652, 2.687, 3.743, 2.741, 3.814, 2.796, 3.883, 2.851, 3.949, 2.917, 3.980, 2.984, 4.004, 3.061, 4.010, 3.142, 4.010, 3.215, 4.007, 3.243, 3.990, 3.271, 3.972, 3.295, 3.961, 3.312, 3.964, 3.328, 3.966, 3.344, 3.969, 3.373, 3.978],
};
function chrTable(table, nm) {
  const x = chrClamp((nm - 300) / 25, 0, 28);
  const i = Math.min(27, Math.floor(x)), f = x - i;
  return [table[2 * i] * (1 - f) + table[2 * i + 2] * f, table[2 * i + 1] * (1 - f) + table[2 * i + 3] * f];
}
const chrSellmeier = (um, B, C) => Math.sqrt(1 + B.reduce((s, b, i) => s + b * um * um / (um * um - C[i] * C[i]), 0));

// Lorentz–Lorenz mixing of a dense material with voids (porous sol-gel films).
export function chrPorousIndex(n, porosity) {
  const L = (n * n - 1) / (n * n + 2) * (1 - porosity);
  return Math.sqrt((1 + 2 * L) / (1 - L));
}

// Complex refractive index N = n − ik at wavelength nm (Fujiwara's convention).
export function chrIndex(key, nm, porosity = 0) {
  const um = nm / 1000;
  let n, k = 0;
  switch (key) {
    case 'sio2': n = chrSellmeier(um, [0.6961663, 0.4079426, 0.8974794], [0.0684043, 0.1162414, 9.896161]); break; // Malitson
    case 'si3n4': n = chrSellmeier(um, [3.0249, 40314], [0.1353406, 1239.842]); break; // Luke et al.
    case 'al2o3': n = 1.625 + 0.0060 / (um * um); break; // Cauchy, n ≈ 1.64 at 633 nm for ALD Al₂O₃ (illustrative fit)
    case 'glass': n = 1.5130 + 0.0035 / (um * um); break; // soda-lime float glass, n_D ≈ 1.52
    case 'boro': n = 1.4620 + 0.0032 / (um * um); break; // borosilicate (BOROFLOAT 33), n_d = 1.471
    case 'pc': n = 1.5640 + 0.0076 / (um * um); break; // polycarbonate, n_d ≈ 1.586
    case 'pi': n = 1.6600 + 0.0160 / (um * um); break; // polyimide film, n ≈ 1.70 at 633 nm (absorption in the blue ignored, illustrative)
    case 'air': n = 1; break;
    default: [n, k] = chrTable(CHR_NK_TABLES[key], nm);
  }
  if (porosity > 0) n = chrPorousIndex(n, porosity);
  return [n, -k];
}

// Reflection coefficients (r_p, r_s) of a stack: ambient / layers / substrate.
// Layers are [{ key, d (nm), porosity }] from the top; q = N cos θ.
export function chrStackReflection(layers, substrate, nm, thetaDeg) {
  const s0 = Math.sin(thetaDeg * Math.PI / 180);
  const N0 = chrCx(1);
  const q = (N) => { let r = chrCsqrt(chrCsub(chrCmul(N, N), chrCx(s0 * s0))); if (r[0] < 0) r = [-r[0], -r[1]]; return r; };
  const media = [{ N: N0 }, ...layers.map((l) => ({ N: chrIndex(l.key, nm, l.porosity), d: l.d })), { N: chrIndex(substrate, nm) }];
  media.forEach((m) => { m.q = q(m.N); m.N2 = chrCmul(m.N, m.N); });
  const iface = (a, b) => ({
    s: chrCdiv(chrCsub(a.q, b.q), chrCadd(a.q, b.q)),
    p: chrCdiv(chrCsub(chrCmul(b.N2, a.q), chrCmul(a.N2, b.q)), chrCadd(chrCmul(b.N2, a.q), chrCmul(a.N2, b.q))),
  });
  let r = iface(media.at(-2), media.at(-1));
  for (let j = media.length - 2; j >= 1; j--) {
    const top = iface(media[j - 1], media[j]);
    const beta = chrCmul(chrCx(2 * Math.PI * media[j].d / nm), media[j].q);
    const phase = chrCexp(chrCmul(chrCx(0, -2), beta)); // e^(−i2β)
    const combine = (a, b) => chrCdiv(chrCadd(a, chrCmul(b, phase)), chrCadd(chrCx(1), chrCmul(chrCmul(a, b), phase)));
    r = { p: combine(top.p, r.p), s: combine(top.s, r.s) };
  }
  return r;
}

// Ψ and Δ (degrees): ρ = r_p/r_s = tan Ψ e^{iΔ}; Δ in [0, 360).
export function chrPsiDelta(layers, substrate, nm, thetaDeg) {
  const { p, s } = chrStackReflection(layers, substrate, nm, thetaDeg);
  const rho = chrCdiv(p, s);
  const psi = Math.atan(chrCabs(rho)) * 180 / Math.PI;
  let delta = chrCarg(rho) * 180 / Math.PI;
  if (delta < 0) delta += 360;
  return [psi, delta];
}

export const CHR_SE_WAVELENGTHS = Array.from({ length: 71 }, (_, i) => 300 + 10 * i);

// Optical layers of a sample for ellipsometry (Ti under Au is ignored: the 50 nm
// Au film transmits only a few per cent).
export function chrOpticalLayers(sample) {
  return sample.layers.filter((l) => CHR_MATERIALS[l.mat].optics)
    .map((l) => ({ key: CHR_MATERIALS[l.mat].optics, d: l.t, porosity: l.porosity ?? 0 }));
}

// "Measured" spectra: the true sample plus detector noise (0.02° in Ψ, 0.05° in Δ).
export function chrSeData(sampleId, thetaDeg) {
  const sample = CHR_SAMPLES[sampleId];
  const layers = chrOpticalLayers(sample);
  const subKey = CHR_MATERIALS[sample.substrate].optics;
  const rand = chrRandom(chrHash(sampleId) + Math.round(thetaDeg * 10));
  return CHR_SE_WAVELENGTHS.map((nm) => {
    const [psi, delta] = chrPsiDelta(layers, subKey, nm, thetaDeg);
    return [nm, psi + 0.02 * chrGauss(rand), (delta + 0.05 * chrGauss(rand) + 360) % 360];
  });
}

// Student's model: the main film with thickness d and (sol-gel) porosity; other
// layers as in the sample.
export function chrSeModelLayers(sampleId, model) {
  const sample = CHR_SAMPLES[sampleId];
  const main = chrFilm(sample);
  return sample.layers.filter((l) => CHR_MATERIALS[l.mat].optics).map((l) => ({
    key: CHR_MATERIALS[l.mat].optics, d: l === main ? model.d : l.t, porosity: l === main ? (model.porosity ?? l.porosity ?? 0) : (l.porosity ?? 0),
  }));
}

export function chrSeModel(sampleId, model, thetaDeg) {
  const sample = CHR_SAMPLES[sampleId];
  const layers = chrSeModelLayers(sampleId, model);
  return CHR_SE_WAVELENGTHS.map((nm) => [nm, ...chrPsiDelta(layers, CHR_MATERIALS[sample.substrate].optics, nm, thetaDeg)]);
}

// Root-mean-square deviation of model and data in degrees (Ψ and Δ together).
export function chrSeMse(data, model) {
  let sum = 0;
  data.forEach(([, p, d], i) => {
    let dd = d - model[i][2];
    dd -= 360 * Math.round(dd / 360);
    sum += (p - model[i][1]) ** 2 + dd ** 2;
  });
  return Math.sqrt(sum / (2 * data.length));
}

// Local least-squares fit by pattern search from the current guess. Like a real
// fit, it finds the nearest minimum, which need not be the right one.
export function chrFit(params, bounds, error) {
  let best = { ...params }, bestErr = error(best);
  const keys = Object.keys(bounds);
  const step = Object.fromEntries(keys.map((k) => [k, (bounds[k][1] - bounds[k][0]) / 40]));
  for (let iter = 0; iter < 200; iter++) {
    let improved = false;
    for (const k of keys) {
      for (const sgn of [1, -1]) {
        const trial = { ...best, [k]: chrClamp(best[k] + sgn * step[k], bounds[k][0], bounds[k][1]) };
        const e = error(trial);
        if (e < bestErr - 1e-12) { best = trial; bestErr = e; improved = true; break; }
      }
    }
    if (!improved) {
      let done = true;
      for (const k of keys) { step[k] /= 2; if (step[k] > (bounds[k][1] - bounds[k][0]) * 1e-6) done = false; }
      if (done) break;
    }
  }
  return { params: best, error: bestErr };
}

// Thickness period of Δ for a transparent film (no absorption): d = λ/(2√(n² − sin²θ)).
export function chrSePeriod(n, nm, thetaDeg) {
  const s = Math.sin(thetaDeg * Math.PI / 180);
  return nm / (2 * Math.sqrt(n * n - s * s));
}

// ------------------------------------------------------------------------ XRR
export const CHR_CU_KA = 0.15406; // nm
const CHR_RE = 2.8179403262e-6; // classical electron radius, nm

export function chrXrayIndex(mat, density) {
  const m = CHR_MATERIALS[mat];
  const rho = density ?? m.rho;
  return { delta: m.xr[0] * rho * 1e-6, beta: m.xr[1] * rho * 1e-8 };
}

// Critical angle θc = √(2δ) (degrees, θ not 2θ).
export const chrCriticalAngle = (delta) => Math.sqrt(2 * delta) * 180 / Math.PI;

// Parratt recursion with Névot–Croce roughness. layers: [{ delta, beta, d (nm),
// sigma (nm, roughness of the top of the layer)}], substrate { delta, beta, sigma }.
export function chrParratt(layers, substrate, thetaDeg, lambda = CHR_CU_KA) {
  const th = thetaDeg * Math.PI / 180;
  const k0 = 2 * Math.PI / lambda;
  const kz = (m) => chrCmul(chrCx(k0), chrCsqrt(chrCx(Math.sin(th) ** 2 - 2 * m.delta, 2 * m.beta)));
  const media = [{ delta: 0, beta: 0 }, ...layers, substrate].map((m) => ({ ...m, kz: kz(m) }));
  let X = chrCx(0);
  for (let j = media.length - 2; j >= 0; j--) {
    const a = media[j], b = media[j + 1];
    const sigma = b.sigma ?? 0;
    const nc = chrCexp(chrCmul(chrCx(-2 * sigma * sigma), chrCmul(a.kz, b.kz)));
    const r = chrCmul(chrCdiv(chrCsub(a.kz, b.kz), chrCadd(a.kz, b.kz)), nc);
    const phase = b.d ? chrCexp(chrCmul(chrCx(0, 2 * b.d), b.kz)) : chrCx(1);
    const Xb = chrCmul(X, phase);
    X = chrCdiv(chrCadd(r, Xb), chrCadd(chrCx(1), chrCmul(r, Xb)));
  }
  return chrCabs(X) ** 2;
}

// X-ray layers of a sample, with the student's model for the main film.
export function chrXrrLayers(sampleId, model = null) {
  const sample = CHR_SAMPLES[sampleId];
  const main = chrFilm(sample);
  const layers = sample.layers.map((l) => {
    const own = model && l === main;
    const rho = own ? model.rho : CHR_MATERIALS[l.mat].rho * (1 - (l.porosity ?? 0));
    return { ...chrXrayIndex(l.mat, rho), d: own ? model.d : l.t, sigma: own ? model.sigma : l.rough };
  });
  return { layers, substrate: { ...chrXrayIndex(sample.substrate), sigma: model ? model.sigmaSub : 0.3 } };
}

export const CHR_XRR_ANGLES = Array.from({ length: 400 }, (_, i) => 0.05 + i * 0.015); // 2θ in degrees

// Reflectivity with footprint (10 mm sample, 0.1 mm beam) and background.
export function chrXrrCurve(sampleId, model = null, angles = CHR_XRR_ANGLES) {
  const { layers, substrate } = chrXrrLayers(sampleId, model);
  return angles.map((tt) => {
    const th = tt / 2;
    const footprint = Math.min(1, 10 * Math.sin(th * Math.PI / 180) / 0.1);
    return [tt, chrParratt(layers, substrate, th) * footprint + 1e-8];
  });
}

// "Measured" data: Poisson counting noise for 10⁸ counts in the direct beam.
export function chrXrrData(sampleId) {
  const rand = chrRandom(chrHash(sampleId) + 99);
  return chrXrrCurve(sampleId).map(([tt, R]) => {
    const counts = R * 1e8;
    const noisy = Math.max(0.5, counts + Math.sqrt(counts) * chrGauss(rand));
    return [tt, noisy / 1e8];
  });
}

export function chrXrrMse(data, model) {
  let sum = 0;
  data.forEach(([, R], i) => { sum += (Math.log10(R) - Math.log10(model[i][1])) ** 2; });
  return Math.sqrt(sum / data.length);
}

// Kiessig fringe spacing Δ(2θ) ≈ λ/d well above the critical angle (degrees).
export const chrKiessig = (dNm, lambda = CHR_CU_KA) => lambda / dNm * 180 / Math.PI;

// ------------------------------------------------------------------------ XPS
export const CHR_SOURCES_XPS = {
  al: { label: 'Al Kα, monochromated', hv: 1486.6, width: 0.3 },
  mg: { label: 'Mg Kα, twin anode', hv: 1253.6, width: 0.7 },
};

// Atom density of each element (atoms nm⁻³) in a material.
export function chrAtomDensity(mat, porosity = 0) {
  const m = CHR_MATERIALS[mat];
  const mass = Object.entries(m.atoms).reduce((s, [el, n]) => s + n * CHR_ELEMENTS[el].A, 0); // g/mol per formula
  const formulae = m.rho * (1 - porosity) * 6.02214e23 / mass * 1e-21; // formula units per nm³
  return Object.fromEntries(Object.entries(m.atoms).map(([el, n]) => [el, n * formulae]));
}

// Attenuation length λ (nm) of a photoelectron with kinetic energy E (eV) in a
// material: λ ∝ E^0.75 (Seah and Dench), scaled to 2.996 nm for Si 2p
// (E ≈ 1387 eV) in SiO₂ (Seah and Spencer) and by an approximate factor for
// other materials.
export const chrAttenuation = (mat, E) => 2.996 * (Math.max(E, 50) / 1387) ** 0.75 * (CHR_MATERIALS[mat].att ?? 1);

// Layers seen by XPS: adventitious carbon on top, then the sample.
export function chrXpsLayers(sampleId) {
  const sample = CHR_SAMPLES[sampleId];
  return [CHR_ADV, ...sample.layers, { mat: sample.substrate, t: Infinity }];
}

// Photoelectron peaks: [{ el, level, label, state, BE, area }]; area is the
// relative intensity (ASF × atoms × depth weighting). takeoff: angle from the surface.
export function chrXpsPeaks(sampleId, source = 'al', takeoff = 90) {
  const hv = CHR_SOURCES_XPS[source].hv;
  const sinT = Math.sin(takeoff * Math.PI / 180);
  const layers = chrXpsLayers(sampleId);
  const peaks = [];
  for (let li = 0; li < layers.length; li++) {
    const layer = layers[li], mat = CHR_MATERIALS[layer.mat];
    const dens = chrAtomDensity(layer.mat, layer.porosity ?? 0);
    const formula = mat.atoms;
    for (const [el, share, BE0, state] of mat.xps) {
      const shift = BE0 - CHR_ELEMENTS[el].xps[0][1];
      const n = dens[el] * share / formula[el];
      for (const [orbital, BEel, split, ratio, asf] of CHR_ELEMENTS[el].xps) {
        const BE = BEel + shift;
        const Ek = hv - BE - 4.5;
        if (Ek < 20) continue;
        let above = 1;
        for (let k = 0; k < li; k++) above *= Math.exp(-layers[k].t / (chrAttenuation(layers[k].mat, Ek) * sinT));
        const L = chrAttenuation(layer.mat, Ek) * sinT;
        const own = Number.isFinite(layer.t) ? 1 - Math.exp(-layer.t / L) : 1;
        const area = n * asf * L * own * above;
        if (area <= 0) continue;
        const base = { el, level: `${el} ${orbital}`, state, layer: li };
        if (split > 0) {
          const j = orbital.endsWith('p') ? ['3/2', '1/2'] : orbital.endsWith('d') ? ['5/2', '3/2'] : ['7/2', '5/2'];
          peaks.push({ ...base, label: `${el} ${orbital}${j[0]}`, BE, area: area / (1 + ratio) });
          peaks.push({ ...base, label: `${el} ${orbital}${j[1]}`, BE: BE + split, area: area * ratio / (1 + ratio) });
        } else {
          peaks.push({ ...base, label: `${el} ${orbital}`, BE, area });
        }
      }
      // Auger peaks have fixed kinetic energy, so their binding-energy position moves with hν.
      if (CHR_ELEMENTS[el].auger) {
        const BEa = hv - CHR_ELEMENTS[el].auger - 4.5;
        const L = chrAttenuation(layer.mat, CHR_ELEMENTS[el].auger) * sinT;
        let above = 1;
        for (let k = 0; k < li; k++) above *= Math.exp(-layers[k].t / (chrAttenuation(layers[k].mat, CHR_ELEMENTS[el].auger) * sinT));
        const own = Number.isFinite(layer.t) ? 1 - Math.exp(-layer.t / L) : 1;
        peaks.push({ el, level: `${el} Auger`, label: `${el} ${el === 'O' ? 'KLL' : 'LMM'} (Auger)`, state, layer: li, BE: BEa, area: n * 0.5 * L * own * above, auger: true });
      }
    }
  }
  return peaks;
}

// Apparent atomic composition from the main peak areas (homogeneous-sample assumption).
export function chrXpsComposition(peaks) {
  const sums = {};
  for (const p of peaks) {
    if (p.auger) continue;
    const main = CHR_ELEMENTS[p.el].xps[0][0];
    if (!p.level.endsWith(main)) continue;
    const asf = CHR_ELEMENTS[p.el].xps[0][4];
    sums[p.el] = (sums[p.el] ?? 0) + p.area / asf;
  }
  const total = Object.values(sums).reduce((a, b) => a + b, 0);
  return Object.entries(sums).map(([el, v]) => [el, 100 * v / total]).sort((a, b) => b[1] - a[1]);
}

// Spectrum on a binding-energy grid: Gaussian–Lorentzian peaks, a Shirley-like
// step background and counting noise.
export function chrXpsSpectrum(peaks, { from, to, step, fwhm, counts = 2e4, seed = 1 }) {
  const n = Math.round((to - from) / step) + 1;
  const rand = chrRandom(seed);
  const xs = Array.from({ length: n }, (_, i) => from + i * step);
  const max = Math.max(...peaks.map((p) => p.area), 1e-12);
  const shape = (x, c, w) => { const t = (x - c) / (w / 2); return 0.7 * Math.exp(-Math.LN2 * t * t) + 0.3 / (1 + t * t); };
  const signal = xs.map((x) => peaks.reduce((s, p) => s + p.area / max * shape(x, p.BE, fwhm), 0));
  const background = xs.map((x) => peaks.reduce((s, p) => s + 0.25 * p.area / max / (1 + Math.exp(-(x - p.BE - 2) / 3)), 0.04 + 0.02 * x / 1000));
  return xs.map((x, i) => {
    const c = (signal[i] + background[i]) * counts;
    return [x, Math.max(0, c + Math.sqrt(c) * chrGauss(rand)), (signal[i] + background[i]) * counts];
  });
}

// Oxide thickness from the Si 2p oxide/element ratio, d = λ sinθ ln(1 + R/R₀),
// with R₀ the ratio for bulk SiO₂ and bulk Si in the same model.
export function chrOxideThickness(peaks, source = 'al', takeoff = 90) {
  const ox = peaks.filter((p) => p.el === 'Si' && p.level === 'Si 2p' && p.state === 'SiO₂').reduce((s, p) => s + p.area, 0);
  const si = peaks.filter((p) => p.el === 'Si' && p.level === 'Si 2p' && p.state === 'Si⁰').reduce((s, p) => s + p.area, 0);
  if (!ox || !si) return null;
  const hv = CHR_SOURCES_XPS[source].hv, Ek = hv - 103.5 - 4.5;
  const nOx = chrAtomDensity('sio2').Si, nSi = chrAtomDensity('si').Si;
  const lOx = chrAttenuation('sio2', Ek), lSi = chrAttenuation('si', Ek);
  const R0 = nOx * lOx / (nSi * lSi);
  const sinT = Math.sin(takeoff * Math.PI / 180);
  return { ratio: ox / si, R0, lambda: lOx, d: lOx * sinT * Math.log(1 + ox / si / R0) };
}

// Fraction of the signal from depths below z: e^(−z/(λ sinθ)).
export const chrXpsDepthFraction = (z, lambda, takeoff) => Math.exp(-z / (lambda * Math.sin(takeoff * Math.PI / 180)));

// ------------------------------------------------------------------------ SEM
// Mass-weighted Z and A of a material.
export function chrMeanZA(mat) {
  const atoms = CHR_MATERIALS[mat].atoms;
  const mass = Object.entries(atoms).reduce((s, [el, n]) => s + n * CHR_ELEMENTS[el].A, 0);
  let Z = 0, A = 0;
  for (const [el, n] of Object.entries(atoms)) { const w = n * CHR_ELEMENTS[el].A / mass; Z += w * CHR_ELEMENTS[el].Z; A += w * CHR_ELEMENTS[el].A; }
  return { Z, A, mass };
}

// Mass fractions of the elements in a material.
export function chrMassFractions(mat) {
  const atoms = CHR_MATERIALS[mat].atoms;
  const mass = Object.entries(atoms).reduce((s, [el, n]) => s + n * CHR_ELEMENTS[el].A, 0);
  return Object.fromEntries(Object.entries(atoms).map(([el, n]) => [el, n * CHR_ELEMENTS[el].A / mass]));
}

// Kanaya–Okayama electron range (nm): R = 0.0276 A E^1.67 / (Z^0.889 ρ) µm, E in keV.
export function chrKanaya(mat, keV, porosity = 0) {
  const { Z, A } = chrMeanZA(mat);
  return 1000 * 0.0276 * A * keV ** 1.67 / (Z ** 0.889 * CHR_MATERIALS[mat].rho * (1 - porosity));
}

// Back-scattered electron coefficient (Reuter), mass-fraction weighted for compounds.
export function chrBackscatter(mat) {
  const eta = (Z) => -0.0254 + 0.016 * Z - 1.86e-4 * Z * Z + 8.3e-7 * Z ** 3;
  return Object.entries(chrMassFractions(mat)).reduce((s, [el, c]) => s + c * eta(CHR_ELEMENTS[el].Z), 0);
}

// Fluorescence yield ω ≈ Z⁴/(a + Z⁴) (a ≈ 10⁶ for K, 10⁸ for L, 1.5·10⁹ for M shells).
const chrOmega = (Z, shell) => Z ** 4 / ({ K: 1e6, L: 1e8, M: 1.5e9 }[shell] + Z ** 4);

// EDS: the electron loses energy layer by layer (range ∝ E^1.67). Generated
// intensity of a line ∝ c ω (U − 1)^1.67 (U = E/E_c), counted for the energy
// spent in each layer. Detector efficiency and absorption are ignored, so peak
// heights are approximate.
export function chrEdsLines(sampleId, keV) {
  const sample = CHR_SAMPLES[sampleId];
  const stack = [...sample.layers.filter((l) => l.t >= 1), { mat: sample.substrate, t: Infinity }];
  let E = keV;
  const lines = [];
  const gen = (U) => (U > 1 ? (U - 1) ** 1.67 : 0);
  const fracFilm = [];
  for (const layer of stack) {
    if (E <= 0.1) break;
    const R = chrKanaya(layer.mat, E, layer.porosity ?? 0);
    const Eout = Number.isFinite(layer.t) && layer.t < R ? E * (1 - layer.t / R) ** (1 / 1.67) : 0;
    for (const [el, c] of Object.entries(chrMassFractions(layer.mat))) {
      const data = CHR_ELEMENTS[el];
      const shells = data.K && data.K[1] < keV ? [['K', data.K]] : [];
      if (data.L && (!data.K || data.K[1] >= keV || el === 'Cu' || el === 'Ni')) shells.push(['L', data.L]);
      if (data.M) shells.push(['M', data.M]);
      for (const [shell, [line, edge]] of shells) {
        const I = c * chrOmega(data.Z, shell) * (gen(E / edge) - gen(Eout / edge));
        if (I > 0) lines.push({ el, label: `${el} ${shell}α`, E: line, I, layer: layer.mat, film: Number.isFinite(layer.t) });
      }
    }
    fracFilm.push([layer.mat, E, Eout]);
    E = Eout;
  }
  return { lines, layers: fracFilm };
}

export function chrEdsSpectrum(lines, keV, step = 0.01) {
  const n = Math.round(Math.min(keV, 10) / step) + 1;
  const max = Math.max(...lines.map((l) => l.I), 1e-12);
  return Array.from({ length: n }, (_, i) => {
    const E = Math.max(step, i * step);
    const brems = 0.012 * Math.max(0, keV - E) / E * (1 - Math.exp(-((E / 0.6) ** 3))); // Kramers continuum, cut off by absorption at low E
    const peaks = lines.reduce((s, l) => {
      const fwhm = Math.sqrt(129 ** 2 + 2.49 * (l.E * 1000 - 5895)) / 1000; // keV, Si drift detector (Fano)
      return s + l.I / max * Math.exp(-4 * Math.LN2 * ((E - l.E) / fwhm) ** 2);
    }, 0);
    return [E, peaks + brems];
  });
}

// ------------------------------------------------------------------------ AFM
// Synthetic topography (heights in nm) on an n × n grid covering `size` nm,
// built from bumps of the sample's lateral size and scaled to its rms roughness.
export function chrSurface(sampleId, size, n = 128) {
  const sample = CHR_SAMPLES[sampleId];
  const top = sample.layers[0].surface ? sample.layers[1] ?? sample.layers[0] : sample.layers[0];
  const rough = top.rough;
  const corr = sample.corr;
  const rand = chrRandom(chrHash(sampleId) + 7);
  const px = size / n;
  const z = new Float64Array(n * n);
  const count = Math.min(4000, Math.max(30, Math.round((size / corr) ** 2 * 1.2)));
  const radius = corr / 2 / px; // pixels
  for (let b = 0; b < count; b++) {
    const cx0 = rand() * n, cy0 = rand() * n, h = 0.6 + rand(), r = radius * (0.7 + 0.6 * rand());
    const reach = Math.ceil(r * 1.6);
    if (reach > n) continue;
    for (let dy = -reach; dy <= reach; dy++) {
      for (let dx = -reach; dx <= reach; dx++) {
        const d2 = (dx * dx + dy * dy) / (r * r);
        if (d2 > 2.56) continue;
        const x = ((Math.floor(cx0) + dx) % n + n) % n, y = ((Math.floor(cy0) + dy) % n + n) % n;
        const bump = sample.kind === 'nodules' ? h * Math.sqrt(Math.max(0, 1 - d2 / 2.56)) : h * Math.exp(-2 * d2);
        z[x + y * n] = sample.kind === 'grains' ? Math.max(z[x + y * n], bump) : z[x + y * n] + bump;
      }
    }
  }
  // fine-scale noise (atomic-scale roughness and instrument noise floor)
  for (let i = 0; i < z.length; i++) z[i] += 0.04 * chrGauss(rand);
  const mean = z.reduce((a, b) => a + b, 0) / z.length;
  const rms = Math.sqrt(z.reduce((a, b) => a + (b - mean) ** 2, 0) / z.length) || 1;
  // Pixel size larger than the features averages them away.
  const sampling = radius < 1 ? Math.max(0.15, radius) : 1;
  for (let i = 0; i < z.length; i++) z[i] = (z[i] - mean) / rms * rough * sampling;
  return { z, n, size, px };
}

export function chrRms(z) {
  const mean = z.reduce((a, b) => a + b, 0) / z.length;
  return Math.sqrt(z.reduce((a, b) => a + (b - mean) ** 2, 0) / z.length);
}

// Tip dilation (Villarrubia): image(x) = max_u [surface(x + u) − tip(u)] for a
// spherical tip of radius R (nm).
export function chrDilate(surface, R) {
  const { z, n, px } = surface;
  const zmax = Math.max(...z), zmin = Math.min(...z);
  const reach = Math.min(Math.floor(n / 4), Math.ceil(Math.sqrt(Math.max(0, 2 * R * (zmax - zmin) + 0.01)) / px));
  const offsets = [];
  for (let dy = -reach; dy <= reach; dy++) {
    for (let dx = -reach; dx <= reach; dx++) {
      const r2 = (dx * dx + dy * dy) * px * px;
      if (r2 > R * R) continue;
      offsets.push([dx, dy, R - Math.sqrt(R * R - r2)]);
    }
  }
  const out = new Float64Array(n * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      let best = -Infinity;
      for (const [dx, dy, t] of offsets) {
        const v = z[((x + dx + n) % n) + ((y + dy + n) % n) * n] - t;
        if (v > best) best = v;
      }
      out[x + y * n] = best;
    }
  }
  return { z: out, n, size: surface.size, px };
}

// ----------------------------------------------------------------- stylus
// Hertz contact of a spherical diamond stylus (radius R µm, force F mg) on the
// film: peak pressure p₀ = (6 F E*² / (π³ R²))^(1/3). Yield starts at p₀ ≈ 1.6 Y,
// with Y ≈ H/3 (Johnson), so damage is expected when p₀ > 0.53 H.
export function chrStylusContact(sampleId, forceMg, radiusUm) {
  const sample = CHR_SAMPLES[sampleId];
  const film = CHR_MATERIALS[chrFilm(sample).mat];
  const H = sample.H ?? film.H;
  const F = forceMg * 9.81e-6; // N
  const R = radiusUm * 1e-6;
  const Ed = 1141e9, nud = 0.07;
  const Estar = 1 / ((1 - nud * nud) / Ed + (1 - film.nu ** 2) / (film.E * 1e9));
  const p0 = (6 * F * Estar ** 2 / (Math.PI ** 3 * R * R)) ** (1 / 3) / 1e9; // GPa
  const a = (3 * F * R / (4 * Estar)) ** (1 / 3) * 1e9; // nm
  const limit = 0.53 * H;
  const plastic = p0 > limit;
  // Residual groove depth for fully plastic contact: F = H π a² with a² ≈ 2 R δ.
  const groove = plastic ? Math.max(0, F / (2 * Math.PI * R * H * 1e9) * 1e9 * Math.min(1, (p0 - limit) / limit)) : 0;
  return { p0, a, H, limit, plastic, groove, Estar: Estar / 1e9 };
}

// Stylus trace across a masked step (x in µm from −L/2 to +L/2; film for x > 0).
export function chrStylusTrace(sampleId, { forceMg, radiusUm, length = 400, points = 801 }) {
  const sample = CHR_SAMPLES[sampleId];
  const t = chrFilmThickness(sample);
  const film = chrFilm(sample);
  const rough = film.rough, subRough = 0.3;
  const corr = sample.corr / 1000; // µm
  const rand = chrRandom(chrHash(sampleId) + 3);
  const dx = length / (points - 1);
  const xs = Array.from({ length: points }, (_, i) => -length / 2 + i * dx);
  // Surface heights (nm): sum of random cosines with correlation length corr.
  const modes = Array.from({ length: 40 }, () => [2 * Math.PI / (corr * (0.5 + 2.5 * rand())), 2 * Math.PI * rand(), chrGauss(rand)]);
  const norm = Math.sqrt(modes.reduce((s, m) => s + m[2] ** 2, 0) / 2) || 1;
  // The tip rides over features narrower than its contact zone, w ≈ √(2 R · 3 Rq):
  // a low-pass filter with standard deviation s = w/2 (µm).
  const s = Math.sqrt(2 * radiusUm * 3 * rough / 1000) / 2;
  const filtered = modes.map(([k, ph, a]) => [k, ph, a * Math.exp(-((k * s) ** 2) / 2)]);
  const texture = (x) => filtered.reduce((sum, [k, ph, a]) => sum + a * Math.cos(k * x + ph), 0) / norm;
  const edge = Math.max(0.5, Math.min(20, t / 100)); // µm, width of the shadowed edge of the masked step
  const truth = xs.map((x) => {
    const f = x < -edge / 2 ? 0 : x > edge / 2 ? 1 : (x + edge / 2) / edge;
    return f * t + (f > 0.5 ? rough : subRough) * texture(x);
  });
  // 1D dilation by the stylus (radius R in µm) on the sampled grid; height in nm.
  const Rnm = radiusUm * 1000;
  const reach = Math.ceil(Math.min(radiusUm, Math.sqrt(2 * radiusUm * (t + 10 * rough) / 1000) + 1) / dx);
  const contact = chrStylusContact(sampleId, forceMg, radiusUm);
  const measured = xs.map((x, i) => {
    let best = -Infinity;
    for (let j = -reach; j <= reach; j++) {
      const k = i + j;
      if (k < 0 || k >= points) continue;
      const u = j * dx * 1000; // nm
      const tip = Rnm - Math.sqrt(Math.max(0, Rnm * Rnm - u * u));
      best = Math.max(best, truth[k] - tip);
    }
    // Fine texture below the stylus contact width is averaged out (lateral filter).
    return best - (x > edge ? contact.groove : 0) + 0.3 * chrGauss(rand);
  });
  const ideal = xs.map((x) => (x < -edge / 2 ? 0 : x > edge / 2 ? t : (x + edge / 2) / edge * t));
  return { xs, truth, ideal, measured, t, edge, lateral: s };
}

// Ra and Rq of a profile after removing the mean line (ISO 21920-2).
export function chrRaRq(values) {
  const n = values.length;
  const xs = values.map((_, i) => i);
  const mx = (n - 1) / 2, my = values.reduce((a, b) => a + b, 0) / n;
  const slope = xs.reduce((s, x, i) => s + (x - mx) * (values[i] - my), 0) / xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  const dev = values.map((v, i) => v - my - slope * (i - mx));
  return { Ra: dev.reduce((s, d) => s + Math.abs(d), 0) / n, Rq: Math.sqrt(dev.reduce((s, d) => s + d * d, 0) / n), dev };
}

// ------------------------------------------------------------------------ CSI
export const CHR_OBJECTIVES = {
  x5: { label: '5× Michelson, NA 0.13', mag: 5, NA: 0.13, field: 1700 },
  x20: { label: '20× Mirau, NA 0.40', mag: 20, NA: 0.40, field: 430 },
  x50: { label: '50× Mirau, NA 0.55', mag: 50, NA: 0.55, field: 170 },
  x100: { label: '100× Mirau, NA 0.70', mag: 100, NA: 0.70, field: 85 },
};
export const CHR_CSI_LAMBDA = 560; // nm, mean wavelength of the white LED
export const CHR_CSI_COHERENCE = 1200; // nm, FWHM of the fringe envelope in the height scan

// Reflections of one region at normal incidence: [{ z (apparent height, nm), r (complex) }].
// Light reflected at a buried interface appears lower by the optical path n_g·t.
export function chrCsiReflectors(sampleId, region) {
  const sample = CHR_SAMPLES[sampleId];
  const nm = CHR_CSI_LAMBDA;
  const sub = CHR_MATERIALS[sample.substrate].optics ?? 'si';
  const N = (key) => (key === 'steel' ? [2.6, -3.2] : chrIndex(key, nm));
  const fresnel = (a, b) => chrCdiv(chrCsub(a, b), chrCadd(a, b));
  if (region === 'substrate') return [{ z: 0, r: fresnel(chrCx(1), N(sample.substrate === 'steel' ? 'steel' : sub)) }];
  const film = chrFilm(sample);
  const key = CHR_MATERIALS[film.mat].optics ?? (film.mat === 'nip' || film.mat === 'tin' ? 'steel' : 'au');
  const Nf = film.mat === 'nip' ? [1.95, -3.5] : film.mat === 'tin' ? [1.3, -2.1] : chrIndex(key, nm, film.porosity ?? 0);
  const t = chrFilmThickness(sample);
  const r1 = fresnel(chrCx(1), Nf);
  const out = [{ z: t, r: r1 }];
  if (-Nf[1] < 0.05) { // transparent film: a second reflection from the film–substrate interface
    const Ns = sample.substrate === 'steel' ? [2.6, -3.2] : chrIndex(sub, nm);
    const r2 = fresnel(Nf, Ns);
    const t01 = chrCdiv(chrCx(2), chrCadd(chrCx(1), Nf)), t10 = chrCdiv(chrCmul(chrCx(2), Nf), chrCadd(Nf, chrCx(1)));
    const ng = Nf[0] * 1.04; // group index ≈ 1.04 n for these dielectrics in the visible (illustrative)
    const absorb = Math.exp(-4 * Math.PI * Math.abs(Nf[1]) * t / nm);
    const phase = chrCexp(chrCx(0, -4 * Math.PI * (Nf[0] - ng) * t / nm)); // phase index and group index differ
    out.push({ z: t - ng * t, r: chrCmul(chrCmul(chrCmul(t01, t10), r2), chrCmul(chrCx(absorb), phase)) });
  }
  return out;
}

// Correlogram I(z) along the height scan and the measured height (envelope peak,
// refined by the fringe phase), as in phase-sensitive CSI.
export function chrCsiSignal(reflectors, zFrom, zTo, step = 5) {
  const lam = CHR_CSI_LAMBDA, w = CHR_CSI_COHERENCE;
  const n = Math.round((zTo - zFrom) / step) + 1;
  const S = (z) => reflectors.reduce((acc, { z: zi, r }) => {
    const g = Math.exp(-4 * Math.LN2 * ((z - zi) / w) ** 2);
    const ph = 4 * Math.PI * (z - zi) / lam + chrCarg(r);
    return chrCadd(acc, [chrCabs(r) * g * Math.cos(ph), chrCabs(r) * g * Math.sin(ph)]);
  }, chrCx(0));
  const base = reflectors.reduce((s, { r }) => s + chrCabs(r) ** 2, 0);
  const pts = Array.from({ length: n }, (_, i) => { const z = zFrom + i * step; const s = S(z); return [z, base + 2 * s[0], chrCabs(s)]; });
  let at = 0;
  pts.forEach((p, i) => { if (p[2] > pts[at][2]) at = i; });
  const peak = pts[at];
  // envelope only: parabola through the three samples around the maximum
  let envelope = peak[0];
  if (at > 0 && at < n - 1) {
    const [a, b, c] = [pts[at - 1][2], pts[at][2], pts[at + 1][2]];
    const den = a - 2 * b + c;
    if (den < 0) envelope += step * 0.5 * (a - c) / den;
  }
  // phase: the zero-phase position nearest the envelope peak
  const phase = chrCarg(S(peak[0]));
  const height = peak[0] - phase * lam / (4 * Math.PI);
  return { pts, envelopePeak: peak[0], envelope, height };
}

export function chrCsiStep(sampleId) {
  const sub = chrCsiSignal(chrCsiReflectors(sampleId, 'substrate'), -3000, 3000);
  const t = chrFilmThickness(CHR_SAMPLES[sampleId]);
  const reflectors = chrCsiReflectors(sampleId, 'film');
  const lo = Math.min(...reflectors.map((r) => r.z)) - 3000, hi = t + 3000;
  const film = chrCsiSignal(reflectors, lo, hi);
  const separated = reflectors.length > 1 && Math.abs(reflectors[0].z - reflectors[1].z) > 1.5 * CHR_CSI_COHERENCE;
  return { sub, film, reflectors, t, step: film.height - sub.height, envelopeStep: film.envelope - sub.envelope, transparent: reflectors.length > 1, separated,
    optical: reflectors.length > 1 ? reflectors[0].z - reflectors[1].z : null };
}

// ------------------------------------------------------------------ adhesion
// Energy released per unit area when a stressed film debonds (equi-biaxial
// stress σ, thickness h): G = (1 − ν) σ² h / E (Hutchinson and Suo).
export function chrStressEnergy(sampleId, thicknessNm) {
  const sample = CHR_SAMPLES[sampleId];
  const film = CHR_MATERIALS[chrFilm(sample).mat];
  const h = (thicknessNm ?? chrFilmThickness(sample)) * 1e-9;
  const s = (sample.stress ?? 0) * 1e9;
  return (1 - film.nu) * s * s * h / (film.E * 1e9);
}

// Cross-cut tape test: fraction of the cut area removed from the energy balance
// between the interfacial fracture energy and the stored stress energy plus the
// load from the tape at the cut edges (illustrative), and the ISO 2409 class.
export function chrTapeTest(sampleId, { spacing = 1, prep = 'clean' } = {}) {
  const sample = CHR_SAMPLES[sampleId];
  const Gc = sample.Gc * (prep === 'clean' ? 1 : 0.25);
  const Gs = chrStressEnergy(sampleId);
  const Gtape = 2.5 * (1 + 0.4 * (spacing - 1)); // J/m², illustrative: more cut-edge damage with denser cuts is offset by wider squares
  const drive = 0.5 * Gs + Gtape; // about half the stored energy is released at the cut edges (illustrative)
  const x = Math.log(drive / Gc);
  const removed = chrClamp(1 / (1 + Math.exp(-5 * (x + 0.2))), 0, 1);
  const pct = 100 * removed;
  const iso = pct < 0.5 ? 0 : pct < 5 ? 1 : pct < 15 ? 2 : pct < 35 ? 3 : pct < 65 ? 4 : 5;
  const thick = chrFilmThickness(sample) / 1000; // µm
  const recommended = thick <= 60 ? 1 : thick <= 120 ? 2 : 3;
  return { Gc, Gs, Gtape, removed, pct, iso, recommended, spontaneous: Gs > Gc };
}

export const CHR_ISO2409 = [
  'The edges of the cuts are completely smooth; none of the squares of the lattice is detached.',
  'Detachment of small flakes at the intersections of the cuts; not more than 5 % of the area is affected.',
  'The coating has flaked along the edges and/or at the intersections; 5–15 % affected.',
  'The coating has flaked along the edges partly or wholly in large ribbons and/or on parts of the squares; 15–35 % affected.',
  'Large ribbons along the edges and/or whole squares detached; 35–65 % affected.',
  'Any degree of flaking that cannot be classified even by class 4 (more than 65 %).',
];

// Scratch test critical loads (N). Lc2 is anchored at 30 N for 2 µm DLC with a
// Cr interlayer on hardened steel (20–40 N counts as good adhesion for hard coatings) and scaled
// with √Gc, √t and √H_substrate (trends from Bull; illustrative scaling).
export function chrScratch(sampleId, { thickness, substrateH = 7, rate = 100 } = {}) {
  const sample = CHR_SAMPLES[sampleId];
  const t = (thickness ?? chrFilmThickness(sample)) / 1000; // µm
  const film = CHR_MATERIALS[chrFilm(sample).mat];
  const Gs = chrStressEnergy(sampleId, t * 1000);
  const Geff = Math.max(0.05 * sample.Gc, sample.Gc - 0.5 * Gs);
  const Lc2 = 30 * Math.sqrt(Geff / 20) * Math.sqrt(t / 2) * Math.sqrt(substrateH / 7) * (1 + 0.03 * Math.log10(rate / 100));
  const brittle = film.H > 8;
  const Lc1 = Lc2 * (brittle ? 0.45 : 0.7);
  const Lc3 = Lc2 * (brittle ? 1.6 : 1.4);
  const rating = Lc2 < 10 ? 'Poor (< 10 N)' : Lc2 < 20 ? 'Weak (10–20 N)' : Lc2 < 40 ? 'Good (20–40 N)' : 'Very good (> 40 N)';
  return { Lc1, Lc2, Lc3, rating, Gs, Geff, t, spontaneous: Gs > sample.Gc, muFilm: sample.layers[0].mat === 'dlc' ? 0.1 : film.mat === 'nip' ? 0.35 : 0.25, muSub: 0.45 };
}

// Four-point bend (Charalambides): G = 21 P² L² (1 − ν²) / (16 E b² h³), P the
// plateau load, L the distance between inner and outer pins, b the width and h
// the thickness of each Si beam (E = 169 GPa along ⟨110⟩, ν = 0.22).
export const CHR_SI_BEAM = { E: 169e9, nu: 0.22 };
export function chrBendG(P, { L, b, h }) {
  const { E, nu } = CHR_SI_BEAM;
  return 21 * P * P * (L * 1e-3) ** 2 * (1 - nu * nu) / (16 * E * (b * 1e-3) ** 2 * (h * 1e-3) ** 3);
}
export function chrBendLoad(G, { L, b, h }) {
  const { E, nu } = CHR_SI_BEAM;
  return Math.sqrt(G * 16 * E * (b * 1e-3) ** 2 * (h * 1e-3) ** 3 / (21 * (L * 1e-3) ** 2 * (1 - nu * nu)));
}

// Load–displacement curve: elastic loading of the bonded beam pair, a plateau at
// P_c while the crack runs between the pins, then stiffer loading once the crack
// reaches the inner pins (two separate beams, a quarter of the bending stiffness).
export function chrBendCurve(sampleId, geometry) {
  const sample = CHR_SAMPLES[sampleId];
  const Pc = chrBendLoad(sample.Gc, geometry);
  const { E } = CHR_SI_BEAM;
  const { L, b, h, inner = 20 } = geometry;
  const span = inner + 2 * L; // mm
  const I = (b * 1e-3) * (2 * h * 1e-3) ** 3 / 12;
  const a = L * 1e-3, S = span * 1e-3;
  const k = 1 / ((a * a * (3 * S - 4 * a)) / (12 * E * I)) / 1000; // N per mm (load-point deflection)
  const kc = k / 4;
  const rand = chrRandom(chrHash(sampleId) + 11);
  const pts = [];
  const dEl = Pc / k * 1.15; // a small overload is needed to start the crack from the notch
  const dPlateauEnd = dEl + inner * 0.004 + Pc / kc - Pc / k; // compliance change as the crack runs along the inner span
  for (let i = 0; i <= 240; i++) {
    const d = (dPlateauEnd + 0.6 * Pc / kc) * i / 240;
    let P;
    if (d < dEl) P = k * d;
    else if (d < dPlateauEnd) P = Pc * (1 + 0.015 * chrGauss(rand)) + (d - dEl < 0.002 ? 0.15 * Pc * (1 - (d - dEl) / 0.002) : 0);
    else P = Pc + kc * (d - dPlateauEnd);
    pts.push([d, P]);
  }
  return { pts, Pc, k, G: sample.Gc };
}

// ------------------------------------------------------------------ helpers
// Nominal thickness (nm) from the sample description, e.g. "2 µm Cu" → 2000.
export function chrNominalNm(sample) {
  const m = /([\d.]+)\s*(nm|µm)/.exec(sample.nominal);
  return m ? Number(m[1]) * (m[2] === 'µm' ? 1000 : 1) : chrFilmThickness(sample);
}

// Step height from a stylus trace: mean level on the film minus mean level on the
// substrate, away from the edge.
export function chrStepHeight(trace) {
  const left = [], right = [];
  trace.xs.forEach((x, i) => {
    if (x < -trace.edge / 2 - 20) left.push(trace.measured[i]);
    else if (x > trace.edge / 2 + 20) right.push(trace.measured[i]);
  });
  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  return { step: mean(right) - mean(left), film: right, substrate: left };
}

// Optical lateral resolution of an objective (Rayleigh, nm) and the areal
// roughness CSI reports: a surface with Gaussian correlation length ξ, filtered
// by a Gaussian point-spread function of standard deviation s, keeps
// Sq·ξ/√(ξ² + 4s²). FWHM of the PSF ≈ 0.51 λ/NA. Noise floor 0.05 nm.
export const chrCsiResolution = (NA, lambda = CHR_CSI_LAMBDA) => 0.61 * lambda / NA;
export function chrCsiSq(sampleId, NA) {
  const sample = CHR_SAMPLES[sampleId];
  const top = sample.layers[0].surface ? sample.layers[1] ?? sample.layers[0] : sample.layers[0];
  const s = 0.51 * CHR_CSI_LAMBDA / NA / 2.355;
  const xi = sample.corr;
  return Math.hypot(top.rough * xi / Math.sqrt(xi * xi + 4 * s * s), 0.05);
}

// AFM scan: the true surface, the tip-dilated image and their Sq. In contact
// mode the tip drags across the surface; on soft films this shows as streaks
// along the fast-scan direction (amplitude illustrative).
export function chrAfmScan(sampleId, { scan = 1, tip = 8, mode = 'tapping', n = 128 } = {}) {
  const surface = chrSurface(sampleId, scan * 1000, n);
  const image = chrDilate(surface, tip);
  const sample = CHR_SAMPLES[sampleId];
  const H = sample.H ?? CHR_MATERIALS[chrFilm(sample).mat].H ?? 5;
  const soft = H < 3;
  if (mode === 'contact') {
    const rand = chrRandom(chrHash(sampleId) + 21);
    const rms = chrRms(surface.z) || 0.1;
    for (let y = 0; y < n; y++) {
      const offset = (soft ? 0.35 : 0.08) * rms * chrGauss(rand);
      let streak = 0;
      for (let x = 0; x < n; x++) {
        if (soft && rand() < 0.01) streak = 0.6 * rms * rand();
        streak *= 0.9;
        image.z[x + y * n] += offset + streak;
      }
    }
  }
  return { surface, image, SqTrue: chrRms(surface.z), Sq: chrRms(image.z), soft };
}

// Cross-cut lattice: removed fraction of each of the 25 squares. Flaking starts at
// the intersections and the cut edges, so squares with more cut edges go first.
export function chrTapeCells(sampleId, result) {
  const rand = chrRandom(chrHash(sampleId) + 5);
  const cells = Array.from({ length: 25 }, (_, i) => {
    const r = Math.floor(i / 5), c = i % 5;
    const edge = (r === 0 || r === 4 ? 0.15 : 0) + (c === 0 || c === 4 ? 0.15 : 0);
    return { i, w: rand() * 0.8 + edge };
  }).sort((a, b) => b.w - a.w);
  const out = new Array(25).fill(0);
  let left = result.removed * 25;
  for (const { i } of cells) {
    if (left <= 0) break;
    out[i] = Math.min(1, left);
    left -= out[i];
  }
  // small flakes at the intersections for class 1
  if (result.iso === 1) for (let i = 0; i < 25; i++) if (!out[i] && rand() < 0.3) out[i] = 0.08;
  return out;
}

// Scratch test signals along a linearly rising load: friction coefficient (film
// value up to Lc2, rising towards the substrate value at Lc3) and acoustic
// emission (bursts from cracking after Lc1, stronger after Lc2).
export function chrScratchTrace(sampleId, opts = {}, maxLoad = 100) {
  const r = chrScratch(sampleId, opts);
  const rand = chrRandom(chrHash(sampleId) + 17);
  const pts = [];
  for (let i = 0; i <= 400; i++) {
    const L = maxLoad * i / 400;
    const f = L < r.Lc2 ? 0 : L < r.Lc3 ? (L - r.Lc2) / (r.Lc3 - r.Lc2) : 1;
    const mu = r.muFilm + (r.muSub - r.muFilm) * f * f * (3 - 2 * f) + 0.006 * chrGauss(rand) + (L > r.Lc2 ? 0.02 * rand() : 0);
    const burst = L > r.Lc1 ? (rand() < (L > r.Lc2 ? 0.25 : 0.08) ? rand() * (L > r.Lc2 ? 1 : 0.4) : 0) : 0;
    pts.push([L, Math.max(0, mu), 0.03 * rand() + burst]);
  }
  return { ...r, pts };
}

// ------------------------------------------------------------ Stocker wafers
// Wafers made in the Atom Shop and kept in the Stocker become Inspection Room
// samples. The film thickness is the wafer's centre thickness and the roughness
// that of the modelled morphology; adhesion and stress are typical values
// (illustrative), since the Atom Shop does not model them.
const CHR_STOCKER_FILMS = {
  Ag: { mat: 'ag', Gc: 0.5, kind: 'grains' }, Al: { mat: 'al', Gc: 4, kind: 'grains', oxide: { mat: 'alox', t: 2.5 } },
  Au: { mat: 'au', Gc: 0.4, kind: 'grains' }, Cr: { mat: 'cr', Gc: 10, kind: 'grains' },
  Cu: { mat: 'cu', Gc: 1.0, kind: 'grains', oxide: { mat: 'cu2o', t: 1.5 } }, Ti: { mat: 'ti', Gc: 10, kind: 'grains' },
  SiO2: { mat: 'sio2', Gc: 10, kind: 'smooth' }, Al2O3: { mat: 'alox', Gc: 8, kind: 'smooth' }, TiN: { mat: 'tin', Gc: 20, kind: 'grains' },
  ITO: { mat: 'ito', Gc: 6, kind: 'grains' }, InSn: { mat: 'insn', Gc: 2, kind: 'grains' }, InSnOx: { mat: 'ito', Gc: 4, kind: 'grains' },
};
const CHR_STOCKER_SUBSTRATES = {
  silicon: ['si', 'Si'], borofloat: ['boro', 'borosilicate glass'], silica: ['sio2', 'fused silica'], steel: ['steel', 'steel'],
  polycarbonate: ['pc', 'polycarbonate'], kapton: ['pi', 'Kapton'],
};

export function chrStockerSample({ film, centre, roughness, substrate, sputtered, short }) {
  const spec = CHR_STOCKER_FILMS[film];
  if (!spec || !(centre > 0.5)) return null;
  const oxideNm = Number(/^sio2-(\d+)$/.exec(substrate)?.[1] ?? 0);
  const [sub, subName] = oxideNm ? ['si', `${oxideNm} nm SiO₂ on Si`] : CHR_STOCKER_SUBSTRATES[substrate] ?? CHR_STOCKER_SUBSTRATES.silicon;
  const rough = Math.max(0.2, roughness ?? 0.5);
  // A native oxide grows from the metal itself; a very thin film is half oxidised at most.
  const oxide = spec.oxide ? { ...spec.oxide, t: Number(Math.min(spec.oxide.t, centre / 2).toFixed(2)), rough, surface: true } : null;
  const t = Number((centre - (oxide ? oxide.t : 0)).toFixed(1));
  const layers = [...(oxide ? [oxide] : []), { mat: spec.mat, t, rough },
    ...(oxideNm ? [{ mat: 'sio2', t: oxideNm, rough: 0.25 }] : [])];
  const label = CHR_MATERIALS[spec.mat].label.split(' (')[0];
  return {
    label: `${label}, ${t < 10 ? t : Math.round(t)} nm on ${subName} · ${short}`, from: 'Stocker (Atom Shop)', nominal: `${Math.round(t)} nm ${label} (wafer centre)`,
    substrate: sub, layers, corr: Math.min(400, Math.max(20, 15 + 0.4 * t)), kind: spec.kind,
    Gc: spec.Gc, stress: spec.mat === 'tin' ? -2.0 : sputtered ? -0.4 : 0.1, stocker: true,
  };
}

// Whether an instrument can measure a sample: ellipsometry needs optical
// constants of every layer and of the substrate over 300–1000 nm; X-ray
// reflectivity needs a thin, smooth film.
export function chrMeasurable(method, sample) {
  if (method === 'se') return Boolean(CHR_MATERIALS[sample.substrate].optics) && sample.layers.every((l) => l.surface || CHR_MATERIALS[l.mat].optics);
  if (method === 'xrr') return chrFilmThickness(sample) < 300 && Math.max(...sample.layers.map((l) => l.rough)) < 6;
  return true;
}

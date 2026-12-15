# Changelog

## 1.7.0-dev (in development)

### Reaction Room: excimer-lamp photo-CVD

- New Stimulated CVD method **Excimer-lamp photo-CVD**: direct VUV photolysis with a Xe₂* dielectric-barrier-discharge lamp at 172 nm (7.2 eV) through a MgF₂ window, after Bergonzo and Boyd.
- Recipes **SiO₂ from SiH₄ + O₂ (Ar)** (200 °C, 8 mbar, 20 mW/cm², SiH₄/O₂/Ar 1/10/55 sccm, 12 mm) and **SiNₓ from SiH₄ + NH₃** (300 °C, 10 mbar, 10 mW/cm², SiH₄/NH₃ 2/20 sccm, 12 mm, Ar purge, gas grade 5.0).
- Model fitted to the published lamp-on/lamp-off, pressure, gas-ratio and temperature series (oxide, within about 30 %) and the gas-ratio series (nitride). Intensity and distance dependences are illustrative.
- New controls: lamp intensity, window–substrate distance, Ar diluent flow, Ar window purge, gas purity (nitride) and "Shade half the wafer" (oxide).
- New plot **Rate and n** (rate and refractive index against gas ratio, or against pressure for the oxide, with the published points). The Source tab shows rate against lamp intensity, the photon flux at the wafer and the light absorbed in the gas.
- Regime plot for the oxide shows lamp on and lamp off with the published points.
- New reactor drawing: lamp chamber with water cooling, MgF₂ window, Ar purge ring, gas ring, heater on a lift; the window clouds over without the purge.
- Precursor cards for NH₃ and O₂; thermodynamics for 3 SiH₄ + 4 NH₃ → Si₃N₄ + 12 H₂.
- Theory: DBD excimer lamps, VUV windows, which gases absorb at 172 nm, reaction schemes, comparison with Hg-sensitised photo-CVD and PECVD.
- The Hg method is now labelled **Photo-CVD (Hg-sensitised)** (was "Photo-assisted CVD"). Its values are unchanged.
- The recipe panel also shows the overall reaction where one is given.

### Other

- Wet Lab and Inspection Room are visible on `dev`.

## 1.6.2

- Phones: larger reactor and chamber drawings; settings scroll inside their panel.

## 1.6.1

- Regime plots: comparison curves are dotted and hidden behind a "Compare with …" checkbox (off by default).

## 1.6

- Atom Shop and the complete Reaction Room released. Wet Lab and Inspection Room hidden on `main`.

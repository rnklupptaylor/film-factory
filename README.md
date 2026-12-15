# Film Factory

Film Factory is an interactive guide to thin-film deposition. Open **The Atom Shop (PVD)** from the start menu to explore evaporation, sputtering and ion plating in an interactive chamber. Open **The Reaction Room (CVD)** to explore thermal, stimulated and metal-organic CVD and atomic layer deposition with the 2-step model of CVD growth. Open **The Wet Lab (liquid phase)** for electroplating, anodising, electroless plating, sol-gel coating and chemical bath deposition. Open **The Inspection Room (characterisation)** to measure films with profilometry, ellipsometry, X-rays, microscopy and adhesion tests.

| Branch | Cloudflare address |
| --- | --- |
| `main` · Public release | https://film-factory.tinymatter.app |
| `dev` · Development | https://dev-film-factory.ipt-apps.workers.dev |

## In The Atom Shop

- **Evaporation** includes direct and indirect resistance heating, electron beam heating and radiation heating. Vary source temperature, pressure, distance and substrate temperature.
- **Sputtering** offers DC diode, DC magnetron, Pulsed DC magnetron and RF at 13.56 MHz. The two DC magnetron methods show optional O₂ for Al and N₂ for Ti. In Pulsed DC magnetron, select an ITO ceramic or In–Sn alloy target to explore the two ITO routes. The chamber shows the magnet poles and magnetic field B for the magnetron methods.
- **Supply mode** in DC sputtering lets students set power, voltage or current and see the estimated electrical operating point and ion bombardment. Pulsed DC distinguishes on-state and average values. Independent **Ion settings** remain available and are used for RF and the ITO target recipes. The Stocker can compare centre deposition per joule at the final recipe settings. Theory documents the experimental anchors and model limits.
- **Arcing** shows relative risk for DC and pulsed DC magnetron sputtering. With an Al target, vary oxygen to explore oxide formation and then vary duty and frequency to see the effect of pulse reversal. Growth displays localised target flashes at an illustrative cadence. Theory explains the measured trends and model assumptions.
- **Ion plating** includes classic plasma-based plating, cathodic arc ion plating of TiN in N₂ and ion beam assisted deposition. Brightened neutral trajectories illustrate source-to-substrate transport in classic ion plating and IBAD. Use **Pre-clean** in classic ion plating to turn off the coating source while Ar⁺ removes modelled surface residue. Switch to **Deposit** to grow a film on the prepared substrate.
- **Preview** projects the result from a bare substrate at the current settings over 5–180 seconds, with a default of 60 seconds. **Growth** lets you run, pause and reset a 60-second simulation. Returning from Preview restores the paused run.
- **Film and diagnostics** includes the source response, centre thickness over time, the 100 mm wafer profile and a rotatable 3D morphology. The SEM-style view uses coarse stochastic deposition, shadowing, surface hops and resputtering. The surface grid gives a modelled areal RMS roughness estimate.
- **Lightbox** renders the full sample under studio or raking light. Switch to a light background to inspect a transparent coating on glass. Drag to rotate and use a scroll wheel or pinch to zoom. Roughness, coverage, porosity and the radial thickness profile drive the illustrated finish. Coatings with modelled optical constants gain thin-film interference colours that follow the local thickness.
- **Zone model** marks the current conditions on a Movchan–Demchishin or Thornton schematic, an Anders projection, or a material-specific comparison. Model notes give the sources, the substrate context and the limits of each comparison.
- **Grains** colours the simulated grain identities in the Morphology tab. The readout shows exposed grain count and median apparent diameter in grid cells. Amorphous films retain a neutral tint.
- **Chamber** shows free flights, collisions and ion impacts during Growth. Use **Labels** to toggle the callouts. Particle paths remain visible with reduced motion enabled, which suppresses arc flashes. Gas-fed recipes open their feed before the process starts and keep it open during the run, with the pump connected. The chamber goes dark when a run pauses or finishes. Flight, fill and cooldown times are scaled for viewing.
- **Sensors** include a 6 MHz QCM with Sauerbrey frequency shift, tooling factor and wafer comparison, a pressure gauge, a holder thermocouple, modelled gas partial pressures and a relative Ti optical emission signal for reactive sputtering.
- **Substrates** include silicon, two glasses, stainless steel, polycarbonate and polyimide. The chamber shows the selected substrate mounted beneath a separately heated platen with a thermocouple. A warning identifies the thermal reference and links to the data.

The Theory page introduces the deposition methods, explains the plots and instruments, and links to the scientific literature and material data. Expand the model details to find equations and assumptions. The rates are reduced-order teaching estimates. The morphology drawings illustrate trends.

## In The Reaction Room

- **Thermal CVD** covers APCVD of silicon from SiH₄ in H₂ and of SiO₂ from SiH₄ + O₂ on a flat or tilted susceptor, and LPCVD of polysilicon, silicon nitride, LTO and TEOS oxide in a hot-wall tube or a cold-wall chamber, plus tungsten from WF₆ + H₂ in a cold-wall chamber.
- **Stimulated CVD** covers PECVD of silicon nitride, SiO₂ and TiC, hot-wire CVD of amorphous, microcrystalline and polycrystalline silicon, Hg-sensitised photo-CVD of SiO₂, and excimer-lamp photo-CVD of SiO₂ and silicon nitride with a 172 nm Xe₂* lamp.
- **MOCVD** (metal-organic CVD) compares three ways of delivering the precursor: a TMGa bubbler for GaAs, direct liquid injection of a Cr precursor, and aerosol-assisted CVD of P-doped SnO₂ with a 1.6 or 2.4 MHz nebuliser.
- **ALD** runs cycles for Al₂O₃ (TMA/H₂O), HfO₂ (TDMAHf/H₂O), TiO₂ (TDMAT/H₂O) and ZnO (DEZ/H₂O) with adjustable pulses, purges and temperature to explore the ALD window.
- The reactor drawing shows precursor, co-reactant, carrier gas, activated species and by-product molecules on their way through the reactor; they move during a Growth run.
- **Film and diagnostics** shows the precursor source, growth over time, the regime plot of log v against 1/T (with an optional temperature scale on top), the boundary layer, the thickness profile along the reactor and trench step coverage. Film properties and sources sit under the process settings. Each recipe lists its published process conditions and sources. Values marked illustrative are trends without a measured anchor.

The CVD Theory sections give the 2-step model, h_δ and k_r scaling, reactive sticking and step coverage, with literature links for every recipe.

## In The Wet Lab

- **Electroplating** covers DC plating of acid copper, Watts nickel and silver with a choice of complexing agent, and pulse plating of copper.
- **Anodising** covers aluminium in sulfuric or oxalic acid (porous) or a neutral tartrate or borate bath (barrier oxide), with colouring by organic dyes, electrolytic tin, nickel or copper deposits, or ferric ammonium oxalate and cobalt–permanganate dips, and hot-water or nickel-acetate sealing.
- **Electroless** covers autocatalytic Ni–P with hypophosphite, formaldehyde-reduced copper on a catalysed board, and galvanic displacement (immersion) gold on nickel.
- **Sol-gel** covers dip and spin coating of silica and titania, with drying and firing that shrink the film and set its porosity.
- **Chemical bath** covers CdS from a cadmium salt, thiourea and ammonia, and SILAR with alternating cation and anion dips.
- **Film and diagnostics** shows, depending on the method, the polarisation curve, the Nernst diffusion layer, the cell voltage, a Hull cell, throwing power, and growth over time, using standard electrochemical symbols. Each recipe lists its published bath composition and operating window with sources.

## In The Inspection Room

- **Profilometry** offers stylus profilometry (tip radius, stylus force, contact pressure and ploughing of soft films) and coherence scanning interferometry (objective, envelope or phase analysis, and the phase error on metal steps or transparent films).
- **Ellipsometry** measures Ψ and Δ against wavelength and fits a layer model by hand or with **Fit**.
- **X-rays** offers X-ray reflectivity (critical angle, Kiessig fringes, density and roughness, with a fit) and XPS (survey, high-resolution regions, take-off angle and oxide thickness from the information depth).
- **Microscopy** offers SEM (Kanaya–Okayama range, backscatter contrast and EDS from the film or substrate) and AFM (tip radius, scan size, contact or tapping mode, and tip convolution).
- **Adhesion** offers the cross-cut tape test with the ISO 2409 class, the scratch test with critical loads, and the four-point bend test for the interface energy G.
- Samples come from all three labs and from reference wafers, and any wafer in the Stocker can be measured (**From the Stocker** in the sample list). Press **Measure** to watch the instrument at work and the data build up. Values without a measured anchor are marked illustrative.

**Morphology** and **Lightbox** are in all three deposition labs. Silicon with thermal oxide (100, 300, 500 or 1000 nm) is a substrate in all three, and the Lightbox includes the oxide in its interference colours. The Stocker holds Atom Shop wafers.

## Wafer stocker

Use **Add to Stocker** for any Preview or once a Growth run completes. The stocker keeps the recipe, recorded process changes, and film results in this browser. Its sortable columns distinguish technique, subtechnique and method. Double-click a row or choose **Inspect wafer** to reopen its Film & Diagnostics. The inspector can load the final saved recipe into a fresh PVD case.

Use the checkboxes, Ctrl-click, Shift-click, or **Select all** to compare samples. The comparison covers thickness profiles, growth and cleaning traces, process conditions, QCM, zone-model operating points, and morphology. Operating points share axes when they use the same diagram. SEM and Grains share a camera and grid scale across groups of up to four wafers. The Lightbox also compares up to four wafers at once with linked viewing controls. Use **Save selected** to download a titled JSON collection and **Reload saved wafers** to import it.

The **Graphs** tab plots one point per wafer. Choose any available process setting, film measurement, sensor reading, or morphology statistic for either axis. Working pressure uses a logarithmic scale. The table shows both values and identifies readings that do not apply to a wafer.

## Build and test

Use Node.js 20 or later. No dependencies to install.

```text
npm run build
npm test
```

Open `build/deploy/index.html` in a browser. The generated page is self-contained and works offline. Sources are in `src/`, the build is in `tools/` and checks are in `tests/`. The mode menu lives in `src/index.html`. Each lab keeps its content, calculations, graphics and controls in its own modules (`cvd-*`, `wet-*`, `char-*`).

Cloudflare Workers Builds runs `npm run build`, publishes with `npx wrangler deploy`, and uses `npx wrangler preview` for preview builds. The production branch is `main`. Develop on `dev`, verify the preview and merge for release. Changes are listed in `CHANGELOG.md`. The footer uses `teachingVersion` from `package.json`.

MIT licence. Concept by Prof. Robin N. Klupp Taylor. Developed with Codex.

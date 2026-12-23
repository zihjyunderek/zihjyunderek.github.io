# Figure data

One folder per project, named after the project file. One CSV per figure or table. `Figure.astro` reads these files when the site is built, and what a CSV says is what the figure prints.

Everything here is published with the site. Only numbers that may be public belong here: published results, public data, or simulated data. The project's frontmatter says which (`basis`).

## Transcribed from a publication

| File | Source | How it was made |
| --- | --- | --- |
| `implied-vol-var/breach_ratio_1pct.csv` | NCCU master's thesis (2026), Table 5-2 | Transcribed by hand: 13 models by 7 currency pairs, breach ratio in percent. |
| `implied-vol-var/basel_zone.csv` | Same thesis, Table 5-10 | Transcribed by hand: `zone` is the rating, `code` the letter printed in the table. |
| `implied-vol-var/events.csv` | Same thesis, Table 7-1 (G7-VaR `results/tables/Table_7-1.csv`) | Stage `risk` (`scripts/figures/s08_risk.py`): one-week ATM implied volatility, mean over the trading days before and after each event, as printed. |

## Built from public data

Source: U.S. Census Bureau, American Community Survey 2019–2023 5-year estimates, census tracts of the five New York City counties, downloaded once by `scripts/fetch_acs.py` into `scripts/figures/data/acs/`. Rebuild with `python scripts/build_figures.py`; settings in `scripts/figures/config.py`.

| Folder | Built by | Files |
| --- | --- | --- |
| `multiscale-gwr/` | `scripts/figures/s02_mgwr.py` | `forward_selection.csv`, `model_comparison.csv`, `bandwidths.csv`, `coefficients.csv`, `diagnostics.csv`, `residuals.csv` |
| `city-clusters/` | `scripts/figures/s03_archetypes.py` | `validity.csv`, `density_family.csv`, `archetype_map.csv`, `agreement.csv`, `geography_map.csv`, `medoids.csv`, `profiles.csv` |
| `city-indices/` | `scripts/figures/s04_exclusion_index.py` | `components.csv`, `index_map.csv`, `borough_profile.csv`, `robustness.csv` |

Maps draw each tract from `geometry/nyc_tracts.json`: one SVG path per GEOID, in drawing units, written by stage `geometry` (`scripts/figures/s06_geometry.py`) from `scripts/figures/data/geometry/nyc_tracts_2023.shp`. Those shapes are U.S. Census Bureau TIGER/Line 2023 census tracts clipped to the shoreline, saved once by `scripts/extract_tracts.py` with GEOID as their only attribute. The map CSVs name each tract by GEOID and carry no coordinates.

These pages describe client work whose data is confidential. Their figures show the same methods on public data and are not the client's results.

This product uses the Census Bureau Data API but is not endorsed or certified by the Census Bureau.

## Built from the public repositories

Copies of their published outputs sit in `scripts/figures/data/{atlas,plimsoll,g7-var}/`; refresh them by hand when a repository reruns, then run the stage.

| Folder | Built by | From | Files |
| --- | --- | --- | --- |
| `atlas/` | `scripts/figures/s07_taiwan.py` (stage `taiwan`) | Atlas `studies/2026-12_Prices-and-Rents/data/`: the Ministry of the Interior's actual price registration, 2019 Q1 to 2026 Q3 | `price_growth.csv`, `yield.csv`, `district_map.csv`, `presale.csv`, `age_gap.csv` |
| | the same stage | Atlas studies `2026-12_Presale-Volume-Price`, `2026-12_Price-Thresholds`, `2026-12_Presale-Cancellations` and `2026-12_Stocks-and-Housing`: the same registration, 2012 Q4 to 2026 Q3, and the TAIEX | `squeeze_volume_price.csv`, `squeeze_ceiling.csv`, `squeeze_bunching.csv`, `squeeze_cancel.csv`, `squeeze_cancel_price.csv`, `squeeze_drivers.csv` |
| | the same stage | Atlas `web/data/catalog.csv`: the catalogue of the data items | `data_items.csv` |
| `plimsoll/` | `scripts/figures/s08_risk.py` (stage `risk`) | Plimsoll `examples/taiex/output/`: TAIEX daily close, Taiwan Stock Exchange, 1990–2026 | `breach_ratio.csv`, `tests.csv`, `zones.csv`, `episodes.csv` |

The Taipei and New Taipei districts are drawn from `geometry/taipei_districts.json`, written by stage `taiwan` from `scripts/figures/data/geometry/taipei_towns.geojson`: the 41 districts of the Ministry of the Interior's district boundaries (鄉鎮市區界線), taken from `towns-10t.json` of the taiwan-atlas package (MIT, version 2021.9.20). The map CSV names each district by its town code.

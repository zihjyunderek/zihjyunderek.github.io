"""Figures for the Atlas page: home prices, rents and yields in Taiwan's six municipalities,
and the 2024-2026 credit squeeze.

Reads the summary tables of the Atlas study "Prices, rents and yields, 2019-2026"
and of the four credit-tightening studies (squeeze_*.csv), and the catalogue of
the Atlas data items (data_items.csv), all copied to scripts/figures/data/atlas/, and the Taipei and New Taipei district
boundaries, and writes src/data/figures/atlas/*.csv and the district shapes
src/data/figures/geometry/taipei_districts.json. No number is computed here that
the study has not computed: this stage only reshapes, rounds and labels.
"""

from __future__ import annotations

import json
import logging

import geopandas as gpd
import numpy as np
import pandas as pd
import shapely

from figures import config
from figures.s06_geometry import path, project

logger = logging.getLogger(__name__)
OUT = config.FIGURE_DATA / "atlas"


def _read(name: str, cities: list[str] = config.ATLAS_CITIES) -> pd.DataFrame:
    df = pd.read_csv(config.ATLAS_DATA / name)
    if "city" in df and not set(df["city"]) <= set(cities):
        raise ValueError(f"{name}: unknown cities {set(df['city']) - set(cities)}")
    return df


def _city_order(df: pd.DataFrame, cities: list[str] = config.ATLAS_CITIES) -> pd.DataFrame:
    rank = {c: i for i, c in enumerate(cities)}
    return df.sort_values("city", key=lambda s: s.map(rank), kind="stable")


def squeeze() -> None:
    """The four credit-tightening studies: one figure each, reshaped and rounded only."""
    markets = config.ATLAS_MARKETS

    # 1. presale volume against the quality-adjusted presale price, 2024 H1 to 2026 H1
    c = _city_order(_read("squeeze_city_change.csv", [*markets, "Seven markets"]).query("city != 'Seven markets'"), markets)
    pd.concat([
        pd.DataFrame({"city": c["city"], "measure": "Presale contracts", "change": c["presale_volume_chg_pct"].round(0).astype(int)}),
        pd.DataFrame({"city": c["city"], "measure": "Presale price, same building", "change": c["presale_index_chg_pct"].round(0).astype(int)}),
    ]).to_csv(OUT / "squeeze_volume_price.csv", index=False)

    # 2. share of transactions priced at NT$10 million or less, by market and year
    b = _city_order(_read("squeeze_price_bands.csv", [*markets, "Seven markets"]), [*markets, "Seven markets"])
    b = b[b["year"] % 2 == 0]                                   # every other year keeps the grid readable
    pd.DataFrame({"city": b["city"], "year": b["year"].astype(str).replace({"2026": "2026 Jan-Jul"}),
                  "share": (100 * b["share_le_10m"]).round(0).astype(int)}).to_csv(OUT / "squeeze_ceiling.csv", index=False)

    # 3. presale contracts cancelled within 180 and 365 days, by quarter of signing
    k = _read("squeeze_cancellations.csv")
    k = k[k["vintage"] != "All"]
    rows = [pd.DataFrame({"vintage": k["vintage"], "horizon": f"{h} days", "share": k[f"cum_{h}d_pct"]})
            for h in (180, 365)]
    cancel = pd.concat(rows).dropna(subset=["share"])
    cancel["share"] = cancel["share"].map("{:.2f}".format)
    cancel.to_csv(OUT / "squeeze_cancel.csv", index=False)

    # 4. the same contracts by the project's price in the quarter after signing: a price known before the cancellations
    n = _read("squeeze_cancel_by_price.csv").set_index("next_quarter_price")
    moves = {"lower": "Fell by more than 3%", "flat": "Within 3%", "higher": "Rose by more than 3%"}
    pd.DataFrame({
        "Project price after signing": list(moves.values()),
        "Contracts": [f"{n.loc[k, 'contracts']:,.0f}" for k in moves],
        "Cancelled in the next 180 days, %": [f"{n.loc[k, 'cum_180d_pct']:.2f}" for k in moves],
        "Standard error": [f"{n.loc[k, 'se_180d_pct']:.2f}" for k in moves],
    }).to_csv(OUT / "squeeze_cancel_price.csv", index=False)

    # 5. extra transactions just below each threshold, in bins of NT$200,000
    b = _read("squeeze_bunching.csv")
    periods = dict(zip(b["period"].unique(), ["Jan 2021 to Jul 2023", "Aug 2023 to 19 Sep 2024", "20 Sep 2024 to Jul 2026"], strict=True))
    lines = {"NT$10M": "NT$10 million", "High-priced line": "High-priced home", "Another market's line": "Placebo: another market's line"}
    at = b.set_index(["threshold", "period"])["excess_bins"].round(1) + 0.0            # no negative zero
    pd.DataFrame([{"Threshold": name, **{label: f"{at[(k, p)]:.1f}".replace("-", "−") for p, label in periods.items()}} for k, name in lines.items()]
                 ).to_csv(OUT / "squeeze_bunching.csv", index=False)

    # 6. what moved housing volume: the stock market against the credit rules
    lv = _read("squeeze_level_model.csv")
    names = {"ret_12m": "TAIEX up 10% over a year", "youth": "Youth-loan period", "seventh": "Seventh round of controls"}
    series = {"sale": "Existing-home sales", "presale": "Presale contracts"}
    eff = np.where(lv["term"] == "ret_12m", 100 * (np.exp(0.1 * lv["coef"]) - 1), lv["pct_effect"])
    pd.DataFrame({"driver": lv["term"].map(names), "series": lv["series"].map(series),
                  "effect": np.round(eff, 0).astype(int)}).to_csv(OUT / "squeeze_drivers.csv", index=False)


def _when(period: str) -> str:
    """2013Q4 -> 2013 Q4, 2026-11 -> Nov 2026, 2012 -> 2012."""
    if "Q" in period:
        return period.replace("Q", " Q")
    return pd.Timestamp(period).strftime("%b %Y") if "-" in period else period


def data_items() -> None:
    """The Atlas data items by theme: names and period, from the catalogue Atlas publishes."""
    c = pd.read_csv(config.ATLAS_DATA / "data_items.csv", encoding="utf-8-sig")
    rows = []
    for theme, g in c.groupby("theme_en", sort=False):
        names = [n if n.startswith("NT$") else n[0].lower() + n[1:] for n in g["name_en"]]
        text = ", ".join(names)
        rows.append({
            "Theme": theme, "Data items": text[0].upper() + text[1:],
            "Period": f"{_when(str(g['first_period'].iloc[0]))} to {_when(str(g['last_period'].iloc[-1]))}",
        })
    pd.DataFrame(rows).to_csv(OUT / "data_items.csv", index=False)


def geometry() -> dict[str, str]:
    """Taipei and New Taipei districts as drawing paths; returns district name -> TOWNCODE."""
    towns = gpd.read_file(config.TAIPEI_TOWNS).sort_values("TOWNCODE")
    if len(towns) != 41:
        raise ValueError(f"expected the 41 districts of Taipei and New Taipei, got {len(towns)}")
    placed, height = project(np.asarray(towns.geometry))
    simple = shapely.coverage_simplify(placed, config.MAP_TOLERANCE)
    places = {code: path(shape) for code, shape in zip(towns["TOWNCODE"], simple)}
    head = {"source": config.TAIPEI_SHAPES_SOURCE, "width": config.MAP_WIDTH, "height": height}
    lines = [f"{json.dumps(code)}:{json.dumps(d)}" for code, d in places.items()]
    body = json.dumps(head, separators=(",", ":"))[:-1] + ',"places":{\n' + ",\n".join(lines) + "\n}}\n"
    config.TAIPEI_SHAPES.write_text(body, encoding="utf-8")
    logger.info("  > %d districts, drawing %d x %d", len(places), config.MAP_WIDTH, height)
    city = towns["COUNTYNAME"].map({"台北市": "Taipei", "新北市": "New Taipei"})
    return dict(zip(city + "|" + towns["TOWNNAME"], towns["TOWNCODE"]))


def run() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    codes = geometry()

    # 1. existing-home prices by city and year, shaded by the change since 2019
    year = _city_order(_read("city_year.csv"))
    growth = pd.DataFrame({
        "city": year["city"],
        "year": year["year"].astype(str).replace({"2026": "2026 H1"}),
        "change": year["existing_vs_2019_pct"].round(0).astype(int),
        "price": (year["existing"] / 1000).round(0).astype(int),
    })
    growth.to_csv(OUT / "price_growth.csv", index=False)

    # 2. gross yield by city and year, from 2023 (rents are sparse before)
    y = year[year["year"] >= 2023]
    yields = pd.DataFrame({
        "city": y["city"],
        "year": y["year"].astype(str).replace({"2026": "2026 H1"}),
        "yield": y["gross_yield_pct"].map("{:.2f}".format),
    })
    yields.to_csv(OUT / "yield.csv", index=False)

    # 3. districts of Taipei and New Taipei: price, rent and gross yield
    dist = _read("district_latest.csv")
    dist = dist[dist["city"].isin(["Taipei", "New Taipei"])].copy()
    dist["towncode"] = (dist["city"] + "|" + dist["district"]).map(codes)
    if dist["towncode"].isna().any():
        raise ValueError(f"districts without a shape: {dist.loc[dist['towncode'].isna(), 'district'].tolist()}")
    # a district with no record at all still gets a row, so it reads "too few records" like the rest
    dist = dist.set_index("towncode").reindex(sorted(codes.values())).rename_axis("towncode").reset_index()
    views = [
        ("Price, NT$ thousand per ping", (dist["price"] / 1000).map("{:.0f}".format)),
        ("Rent, NT$ per ping per month", dist["rent"].map("{:.0f}".format)),
        ("Gross yield, %", dist["gross_yield_pct"].map("{:.2f}".format)),
    ]
    # a district with too few records has no value: blank, which the map draws as "No value"
    views = [(name, v.replace("nan", "")) for name, v in views]
    rows = [pd.DataFrame({"view": name, "towncode": dist["towncode"], "value": v}) for name, v in views]
    pd.concat(rows).to_csv(OUT / "district_map.csv", index=False)

    # 4. presale contracts against existing homes up to five years old
    prem = _city_order(_read("presale_premium.csv"))
    presale = pd.concat([
        pd.DataFrame({"city": prem["city"], "contract": "Presale", "price": (prem["presale"] / 1000).round(0).astype(int)}),
        pd.DataFrame({"city": prem["city"], "contract": "Existing, up to 5 years old",
                      "price": (prem["existing_0_5"] / 1000).round(0).astype(int)}),
    ])
    presale.to_csv(OUT / "presale.csv", index=False)

    # 5. price by building age, against homes up to five years old
    age = _city_order(_read("age_profile.csv"))
    pd.DataFrame({
        "city": age["city"],
        "age": age["age"].astype(str) + " years",
        "gap": age["vs_newest_pct"].round(0).astype(int),
    }).to_csv(OUT / "age_gap.csv", index=False)
    squeeze()
    data_items()
    logger.info("  > wrote %s", ", ".join(sorted(p.name for p in OUT.glob("*.csv"))))

"""Figures for the risk pages: Plimsoll's TAIEX backtest and the G7-VaR tariff event study.

Reads copies of published outputs (scripts/figures/data/plimsoll/ and g7-var/) and
writes src/data/figures/plimsoll/*.csv and src/data/figures/implied-vol-var/events.csv.
This stage reshapes, rounds and labels; it computes nothing the repositories have not.
"""

from __future__ import annotations

import logging

import pandas as pd

from figures import config

logger = logging.getLogger(__name__)
# short names: a cell chart's row names stay under about 20 characters
METHODS = {
    "historical": "Historical sim.",
    "normal": "Normal",
    "student_t": "Student-t",
    "ewma": "EWMA",
    "fhs": "Filtered HS",
}
# G7-VaR's event labels are cut at 30 characters in Table 7-1; the full names, by date
EVENTS = {
    "2018-07-06": "2018-07-06, US-China tariffs on $34bn",
    "2019-05-10": "2019-05-10, US tariff raised to 25%",
    "2019-08-23": "2019-08-23, tariffs raised from 25% to 30%",
    "2025-04-02": "2025-04-02, universal US tariffs",
}


def plimsoll() -> None:
    out = config.FIGURE_DATA / "plimsoll"
    out.mkdir(parents=True, exist_ok=True)
    s = pd.read_csv(config.PLIMSOLL_DATA / "summary.csv")
    if set(s["method"]) != set(METHODS):
        raise ValueError(f"summary.csv methods {sorted(set(s['method']))} differ from {sorted(METHODS)}")
    pd.DataFrame({
        "method": s["method"].map(METHODS),
        "level": s["level"].map({0.99: "99% VaR", 0.975: "97.5% VaR"}),
        "ratio": (s["breach_rate"] / s["expected_rate"]).round(2),
    }).to_csv(out / "breach_ratio.csv", index=False)

    z = pd.read_csv(config.PLIMSOLL_DATA / "zones_by_year.csv")
    z = z[z["year"] >= 1993]                      # 1992 has fewer than 250 forecasts
    pd.DataFrame({
        "method": z["method"].map(METHODS),
        "year": z["year"].astype(str),
        "zone": z["zone"].str.capitalize(),
        "code": z["zone"].str[0].str.upper(),
    }).to_csv(out / "zones.csv", index=False)

    e = pd.read_csv(config.PLIMSOLL_DATA / "episodes.csv")
    exp = e.drop_duplicates("episode").set_index("episode")["expected"]
    wide = e.pivot(index="episode", columns="method", values="breaches")[list(METHODS)]
    wide.columns = [METHODS[c] for c in wide.columns]
    wide.insert(0, "Expected", exp.round(1))
    order = sorted(wide.index, key=lambda name: name[:4])
    wide.loc[order].rename_axis("Episode").reset_index().to_csv(out / "episodes.csv", index=False)

    s99 = s[s["level"] == 0.99]
    pd.DataFrame({
        "Method": s99["method"].map(METHODS),
        "Breaches": s99["breaches"],
        "Rate, %": (100 * s99["breach_rate"]).round(2),
        "Kupiec p": s99["kupiec_p"].map(lambda p: "< 0.001" if p < 0.001 else f"{p:.2f}"),
        "Christoffersen p": s99["cc_p"].map(lambda p: "< 0.001" if p < 0.001 else f"{p:.3f}"),
    }).to_csv(out / "tests.csv", index=False)


def g7var() -> None:
    t = pd.read_csv(config.G7VAR_DATA / "Table_7-1.csv")
    t["event"] = t["Event"].str[:10].map(EVENTS)
    if t["event"].isna().any():
        raise ValueError("Table_7-1.csv has an event that is not in EVENTS")
    rows = []
    for when, col in (("10 days before", "ATM_pre"), ("10 days after", "ATM_post")):
        rows.append(pd.DataFrame({"event": t["event"], "pair": t["Pair"], "window": when, "atm": t[col].round(2)}))
    pd.concat(rows).to_csv(config.FIGURE_DATA / "implied-vol-var" / "events.csv", index=False)


def run() -> None:
    plimsoll()
    g7var()
    logger.info("  > wrote plimsoll/*.csv and implied-vol-var/events.csv")

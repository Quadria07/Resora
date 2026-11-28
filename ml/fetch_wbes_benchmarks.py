"""Fetch and normalize World Bank Enterprise Surveys (WDI) benchmark indicators."""

import csv
import json
import urllib.request
from pathlib import Path

COUNTRIES = "NGA;KEN;GHA;ZAF;EGY;IND;BRA;IDN;VNM;MEX"
INDICATORS = [
    "IC.ELC.OUTG.ZS",
    "IC.FRM.OUTG.ZS",
    "IC.FRM.BKWC.ZS",
]
API_TEMPLATE = (
    "https://api.worldbank.org/v2/country/{countries}/indicator/{indicator}"
    "?format=json&per_page=1000"
)


def main() -> None:
    out_dir = Path(__file__).resolve().parent / "data"
    out_dir.mkdir(parents=True, exist_ok=True)
    out_csv = out_dir / "wbes_benchmarks.csv"

    rows: list[dict[str, object]] = []
    for ind in INDICATORS:
        url = API_TEMPLATE.format(countries=COUNTRIES, indicator=ind)
        with urllib.request.urlopen(url, timeout=20) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
        meta, records = payload[0], payload[1]
        non_null = [r for r in records if r.get("value") is not None]
        print(
            f"{ind}: total_api_rows={len(records)}, "
            f"non_null={len(non_null)}, lastupdated={meta.get('lastupdated')}"
        )
        for r in non_null:
            rows.append(
                {
                    "country_iso3": r["countryiso3code"],
                    "country_name": r["country"]["value"],
                    "year": int(r["date"]),
                    "indicator_id": r["indicator"]["id"],
                    "indicator_name": r["indicator"]["value"].strip(),
                    "value": round(float(r["value"]), 4),
                    "last_updated": meta.get("lastupdated", ""),
                }
            )

    rows.sort(key=lambda x: (str(x["indicator_id"]), str(x["country_iso3"]), -int(x["year"])))
    fieldnames = [
        "country_iso3",
        "country_name",
        "year",
        "indicator_id",
        "indicator_name",
        "value",
        "last_updated",
    ]
    with out_csv.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)

    years = [int(r["year"]) for r in rows]
    countries = sorted({str(r["country_iso3"]) for r in rows})
    print(f"Saved {len(rows)} rows to {out_csv}")
    print(f"Year range: {min(years)} to {max(years)}")
    print(f"Countries ({len(countries)}): {countries}")


if __name__ == "__main__":
    main()


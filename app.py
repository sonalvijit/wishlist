"""A small Flask app for browsing the wishlist in sample.json."""

import json
import os
from decimal import Decimal, InvalidOperation
from pathlib import Path
from dotenv import load_dotenv

from flask import Flask, abort, render_template, request

app = Flask(__name__)
DATA_FILE = Path(os.environ.get("WISHLIST_FILE", Path(__file__).with_name("sample.json")))


def load_entries():
    """Read wishlist entries, accepting the list-of-lists JSON shape in sample.json."""
    try:
        with DATA_FILE.open(encoding="utf-8") as data_file:
            data = json.load(data_file)
    except (OSError, json.JSONDecodeError) as error:
        app.logger.error("Could not load wishlist data from %s: %s", DATA_FILE, error)
        return []

    entries = []
    groups = data if isinstance(data, list) else [data]
    for group in groups:
        if isinstance(group, dict) and isinstance(group.get("entries"), list):
            entries.extend(entry for entry in group["entries"] if isinstance(entry, dict))
    return entries


@app.get("/")
def home():
    entries = load_entries()
    total_price = sum(
        (price for entry in entries if (price := _numeric_price(entry.get("numeric_price"))) is not None),
        Decimal("0"),
    )
    selected_entry = None
    selected_id = None
    requested_item = request.args.get("item", type=int)
    if requested_item is not None and 0 <= requested_item < len(entries):
        selected_id = requested_item
        selected_entry = entries[requested_item]
    return render_template("index.html", entries=entries, selected_entry=selected_entry, selected_id=selected_id, total_price=format_indian_currency(total_price))


def _numeric_price(value):
    if isinstance(value, bool) or value is None:
        return None
    try:
        price = Decimal(str(value))
    except (InvalidOperation, ValueError):
        return None
    return price if price.is_finite() else None


def format_indian_currency(amount):
    whole, dot, fraction = f"{amount:.2f}".partition(".")
    if len(whole) > 3:
        whole = whole[:-3] + "," + whole[-3:]
        prefix = whole[:-4]
        suffix = whole[-3:]
        groups = []
        while len(prefix) > 2:
            groups.insert(0, prefix[-2:])
            prefix = prefix[:-2]
        whole = ",".join([prefix, *groups, suffix])
    return f"{whole}.{fraction}" if dot and fraction != "00" else whole


@app.get("/item/<int:item_id>")
def item_detail(item_id):
    entries = load_entries()
    if item_id < 0 or item_id >= len(entries):
        abort(404)
    return render_template("detail.html", entry=entries[item_id], item_id=item_id)


if __name__ == "__main__":
    load_dotenv()
    print(os.environ.get("FLASK_DEBUG"))
    app.run(debug=os.environ.get("FLASK_DEBUG") == "1")

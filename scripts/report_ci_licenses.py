"""Report declared CI package license metadata for manual review."""
from importlib.metadata import distributions
import json

rows = []
for dist in distributions():
    meta = dist.metadata
    rows.append({"name": meta["Name"], "version": dist.version,
                 "license": meta.get("License-Expression") or meta.get("License"),
                 "license_classifiers": [v for v in (meta.get_all("Classifier") or [])
                                         if v.startswith("License ::")]})
print(json.dumps(sorted(rows, key=lambda x: x["name"].lower()), indent=2))

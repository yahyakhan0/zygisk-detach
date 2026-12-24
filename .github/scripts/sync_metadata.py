#!/usr/bin/env python3
"""Sync version and versionCode from upstream/master module.prop while keeping fork metadata intact."""

import json
import re
import subprocess
from pathlib import Path


def parse_prop(text: str) -> dict[str, str]:
    props: dict[str, str] = {}
    for line in text.splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        props[k.strip()] = v.strip()
    return props


def main() -> None:
    upstream_prop_text = subprocess.check_output(
        ["git", "show", "upstream/master:module/module.prop"], text=True
    )
    upstream_props = parse_prop(upstream_prop_text)
    version = upstream_props["version"]
    version_code = int(upstream_props["versionCode"])

    prop_path = Path("module/module.prop")
    prop_text = prop_path.read_text(encoding="utf-8")
    prop_text, n_ver = re.subn(
        r"^version=.*$", f"version={version}", prop_text, count=1, flags=re.MULTILINE
    )
    prop_text, n_code = re.subn(
        r"^versionCode=.*$",
        f"versionCode={version_code}",
        prop_text,
        count=1,
        flags=re.MULTILINE,
    )
    if n_ver != 1 or n_code != 1:
        raise RuntimeError(
            f"Expected single version and versionCode entries in {prop_path} (got {n_ver}, {n_code})"
        )
    prop_path.write_text(prop_text, encoding="utf-8")

    update_path = Path("update.json")
    data = json.loads(update_path.read_text(encoding="utf-8"))
    data["version"] = version
    data["versionCode"] = version_code
    base_url = data["zipUrl"].rsplit("/", 1)[0]
    data["zipUrl"] = f"{base_url}/zygisk-detach-miuix-webui-{version}.zip"
    update_path.write_text(json.dumps(data, indent="\t") + "\n", encoding="utf-8")

    print(
        f"Synced metadata: version={version}, versionCode={version_code}, "
        f"zipUrl={data['zipUrl']}"
    )


if __name__ == "__main__":
    main()

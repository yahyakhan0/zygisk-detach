#!/usr/bin/env python3
"""Sync version and versionCode from upstream/master module.prop while keeping fork metadata intact."""

import argparse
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


def read_upstream_version() -> tuple[str, int]:
    upstream_prop_text = subprocess.check_output(
        ["git", "show", "upstream/master:module/module.prop"], text=True
    )
    upstream_props = parse_prop(upstream_prop_text)
    return upstream_props["version"], int(upstream_props["versionCode"])


def update_module_prop(prop_path: Path, version: str, version_code: int) -> None:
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


def update_manifest(
    update_path: Path, version: str, version_code: int, zip_name: str
) -> str:
    data = json.loads(update_path.read_text(encoding="utf-8"))
    data["version"] = version
    data["versionCode"] = version_code
    base_url = data["zipUrl"].rsplit("/", 1)[0]
    data["zipUrl"] = f"{base_url}/{zip_name}"
    update_path.write_text(json.dumps(data, indent="\t") + "\n", encoding="utf-8")
    return data["zipUrl"]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument(
        "--prop-only",
        action="store_true",
        help="Only update version and versionCode in module/module.prop from upstream/master.",
    )
    mode.add_argument(
        "--update-json-only",
        action="store_true",
        help="Only update update.json with the given or upstream version metadata.",
    )
    parser.add_argument("--update-json-path", type=Path, default=Path("update.json"))
    parser.add_argument("--version")
    parser.add_argument("--version-code", type=int)
    parser.add_argument("--zip-name")
    args = parser.parse_args()

    if args.update_json_only:
        if args.version is not None and args.version_code is not None:
            version, version_code = args.version, args.version_code
        elif args.version is None and args.version_code is None:
            version, version_code = read_upstream_version()
        else:
            parser.error("--version and --version-code must be provided together")
        zip_name = args.zip_name or f"zygisk-detach-miuix-webui-{version}.zip"
        zip_url = update_manifest(args.update_json_path, version, version_code, zip_name)
        print(
            f"Updated {args.update_json_path}: version={version}, "
            f"versionCode={version_code}, zipUrl={zip_url}"
        )
        return

    version, version_code = read_upstream_version()
    update_module_prop(Path("module/module.prop"), version, version_code)
    if args.prop_only:
        print(f"Synced module.prop: version={version}, versionCode={version_code}")
        return

    zip_name = args.zip_name or f"zygisk-detach-miuix-webui-{version}.zip"
    zip_url = update_manifest(args.update_json_path, version, version_code, zip_name)
    print(
        f"Synced metadata: version={version}, versionCode={version_code}, "
        f"zipUrl={zip_url}"
    )


if __name__ == "__main__":
    main()

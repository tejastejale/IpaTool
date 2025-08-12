#!/usr/bin/env python3
import re
import json
import subprocess
import pandas as pd

# Regex to strip ANSI escape sequences (colors, formatting)
ANSI_ESCAPE = re.compile(r'\x1B\[[0-?]*[ -/]*[@-~]')

def extract_first_app(output: str) -> dict:
    """
    Remove ANSI escape sequences, extract the JSON array after 'apps=' and before ' count=',
    parse it, and return the first element (or empty dict on failure).
    """
    # Strip ANSI codes
    cleaned = ANSI_ESCAPE.sub('', output)
    if cleaned != output:
        print("[DEBUG] Stripped ANSI escape sequences.")
    # Try to find a non-empty apps list
    m = re.search(r'apps=(\[\{.*?\}\])\s+count=', cleaned)
    if not m:
        # Check for empty list case
        if re.search(r'apps=\[\]\s+count=', cleaned):
            print("[DEBUG] apps list is empty.")
        else:
            print("[DEBUG] No 'apps=[...] count=' pattern found in cleaned output.")
        return {}
    try:
        apps = json.loads(m.group(1))
    except json.JSONDecodeError as e:
        print(f"[DEBUG] JSON parsing error: {e}")
        return {}
    if isinstance(apps, list) and apps:
        return apps[0]
    print("[DEBUG] Parsed 'apps' is empty or not a list.")
    return {}


def main():
    default = "ios_apps.xlsx"
    infile = input(f"Enter Excel filename [{default}]: ").strip() or default
    print(f"[DEBUG] Loading Excel file: {infile}")

    try:
        df = pd.read_excel(infile)
    except Exception as e:
        print(f"[ERROR] Could not open '{infile}': {e}")
        return

    print(f"[DEBUG] Columns found: {list(df.columns)}")
    print(f"[DEBUG] Number of rows to process: {len(df)}")

    # Prepare new columns
    for col in ("bundleID", "id", "name", "version"):
        df[col] = None

    for idx, row in df.iterrows():
        app_name = row.get("Application Name")
        print(f"\n[DEBUG] Processing row {idx}: Application Name='{app_name}'")
        if pd.isna(app_name) or not str(app_name).strip():
            print("[DEBUG] Skipping empty or invalid application name.")
            continue

        cmd = ["ipatool", "search", str(app_name)]
        print(f"[DEBUG] Executing command: {' '.join(cmd)}")
        try:
            result = subprocess.check_output(
                cmd,
                stderr=subprocess.STDOUT,
                text=True
            )
        except subprocess.CalledProcessError as e:
            print(f"[ERROR] Command failed for '{app_name}': {e.output}")
            continue

        print(f"[DEBUG] Raw output for '{app_name}':\n{result}")
        first = extract_first_app(result)
        print(f"[DEBUG] Extracted first app dict: {first}")

        if first:
            df.at[idx, "bundleID"] = first.get("bundleID")
            df.at[idx, "id"]       = first.get("id")
            df.at[idx, "name"]     = first.get("name")
            df.at[idx, "version"]  = first.get("version")
            print(f"[DEBUG] Updated row {idx} with bundleID={first.get('bundleID')}, id={first.get('id')}, name={first.get('name')}, version={first.get('version')}")
        else:
            print(f"[WARNING] No valid app data extracted for '{app_name}'")

    outfile = infile.rsplit(".", 1)[0] + "_updated.xlsx"
    print(f"[DEBUG] Saving updated DataFrame to: {outfile}")
    try:
        df.to_excel(outfile, index=False)
        print(f"[✓] Completed. Updated file saved as: {outfile}")
    except Exception as e:
        print(f"[ERROR] Failed to save file '{outfile}': {e}")


if __name__ == "__main__":
    main()
 
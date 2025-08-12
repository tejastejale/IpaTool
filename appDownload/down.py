#!/usr/bin/env python3
import pandas as pd
import subprocess
import sys

# Configuration: set the input file here (CSV or Excel) without needing a CLI argument\INPUT_FILE = 'ios_apps.xlsx'

def sanitize_filename(name: str) -> str:
    """
    Convert an application name into a safe filename.
    Lowercase, replace spaces with underscores, and strip problematic characters.
    """
    filename = name.strip().lower().replace(' ', '_')
    # Keep only alphanumeric, underscores, hyphens, and dots
    return ''.join(c for c in filename if c.isalnum() or c in ('_', '-', '.'))


def main():
    file_path = "ios_apps_updated.xlsx"

    # Read the input file
    if file_path.lower().endswith('.csv'):
        df = pd.read_csv(file_path)
    elif file_path.lower().endswith(('.xls', '.xlsx')):
        df = pd.read_excel(file_path)
    else:
        print("Error: Unsupported file type. Please provide a .csv, .xls, or .xlsx file.", file=sys.stderr)
        sys.exit(1)

    # Validate required columns
    required_cols = {'id', 'Application Name'}
    if not required_cols.issubset(df.columns):
        print(f"Error: Input file must contain columns: {', '.join(required_cols)}", file=sys.stderr)
        sys.exit(1)

    # Drop rows with missing required data
    df = df.dropna(subset=['id', 'Application Name'])

    # Ensure id is treated as a string without scientific notation
    df['id'] = df['id'].apply(lambda x: str(int(x)) if isinstance(x, float) else str(x))

    # Iterate through each row and download the app
    for _, row in df.iterrows():
        app_id = str(row['id']).strip()
        app_name = str(row['Application Name']).strip()
        safe_name = sanitize_filename(app_name)
        output_file = f"{safe_name}.ipa"

        cmd = [
            'ipatool', 'download',
            '--app-id', app_id,
            '--output', output_file,
            '--verbose', '--purchase'
        ]
        
        print(f"Comand:========> {cmd}")
        
        print(f"Downloading \"{app_name}\" (id: {app_id}) -> {output_file}")
        result = subprocess.run(cmd, text=True)

        if result.returncode == 0:
            print(f"✔ Successfully downloaded {output_file}")
        else:
            print(f"✖ Failed to download {app_name}.")


if __name__ == '__main__':
    main()
 
"""Keep one encrypted SQL editor result, then run the local recovery drill."""
import csv
from datetime import datetime, timezone
import hashlib
from pathlib import Path
import re
import subprocess
import sys

from verify import VAULT


def read_export(path):
    csv.field_size_limit(32 * 1024 * 1024)
    with path.open(encoding="utf-8-sig", newline="") as stream:
        rows = csv.reader(stream, strict=True)
        header, row = next(rows, []), next(rows, [])
        if (header != ["yamaha_encrypted"] or len(row) != 1 or next(rows, None) is not None
                or not re.fullmatch(r"yamaha1_[a-f0-9]+", row[0])):
            raise SystemExit("Expected one encrypted Yamaha export")
        return bytes.fromhex(row[0][8:])


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: archive.py <downloaded.csv>")
    data = read_export(Path(sys.argv[1]))
    digest = hashlib.sha256(data).hexdigest()
    archive = VAULT / datetime.now(timezone.utc).strftime("yamaha-%Y%m%dT%H%M%SZ.gpg")
    with archive.open("xb") as out:
        out.write(data)
    print("Candidate", archive, digest, flush=True)
    sys.exit(subprocess.call([sys.executable, "-B", Path(__file__).with_name("verify.py"),
                              archive, digest]))

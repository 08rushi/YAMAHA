"""Record utterances from the isolated Orca process on the disposable CI desktop."""
import os
from pathlib import Path
import runpy
import sys
from xml.etree import ElementTree

import speechd

transcript = Path(os.environ["RUNNER_TEMP"]) / "orca-speech.txt"
transcript.write_text("", encoding="utf-8")
speak = speechd.SSIPClient.speak


def observe(self, text, *args, **kwargs):
    result = speak(self, text, *args, **kwargs)
    # Orca inserts SSML word-position marks between spoken words.
    if text.lstrip().startswith("<speak"):
        text = "".join(ElementTree.fromstring(text).itertext())
    with transcript.open("a", encoding="utf-8") as stream:
        print(text, file=stream)
    return result


speechd.SSIPClient.speak = observe
sys.argv[0] = "/usr/bin/orca"
runpy.run_path(sys.argv[0], run_name="__main__")

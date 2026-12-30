"""Build one-file copies of the three functions for the Catalyst console editor, which holds a single index.js each.

Usage: python3 tools/bundle.py     (writes dist/start.js, dist/status.js, dist/work.js)

Each helper file a function requires (./http, ./prompt) is pasted in above the function's own code.
The console copy is updated by loading dist/<name>.js into the editor and pressing Save.
"""
import re, pathlib, hashlib
root = pathlib.Path(__file__).resolve().parent.parent
def body(path):
    text = path.read_text(encoding="utf-8")
    text = re.sub(r"^'use strict';\n", "", text)
    text = re.sub(r"\nmodule\.exports = \{[^}]*\};\n?$", "\n", text)   # helper files end with one export line
    return text
for name in ("start", "status", "work"):
    src = (root / "functions" / name / "index.js").read_text(encoding="utf-8")
    src = re.sub(r"^'use strict';\n", "", src)
    helpers = []
    for m in re.finditer(r"^const \{[^}]*\} = require\('\./(\w+)'\);\n", src, flags=re.M):
        helpers.append(body(root / "functions" / name / (m.group(1) + ".js")))
    src = re.sub(r"^const \{[^}]*\} = require\('\./\w+'\);\n", "", src, flags=re.M)
    assert "require('./" not in src, name + ": a local require was left in"
    out = "'use strict';\n// Built by tools/bundle.py from functions/" + name + "/. Edit the files there, not this copy.\n" + "".join(helpers) + src
    (root / "dist" / (name + ".js")).write_text(out, encoding="utf-8")
    print(name, len(out.encode()), hashlib.sha256(out.encode()).hexdigest()[:16])

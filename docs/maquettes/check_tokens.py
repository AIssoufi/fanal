"""Vérifie que les maquettes n'utilisent que des valeurs du design system.

Usage : python3 docs/maquettes/check_tokens.py [fichiers .dc.html…]
Sans argument, vérifie toutes les maquettes du dossier. Sort en erreur (code 1)
si une valeur n'est pas un jeton de docs/design-system/tokens.json.

Contrôlé : couleurs hexadécimales, tailles de texte, marges (padding, margin, gap)
et rayons. Les largeurs et hauteurs de mise en page ne sont pas contrôlées, sauf
height des boutons, champs et listes (éléments button, input, select, a avec un fond).
"""

import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
TOKENS = HERE.parent / "design-system" / "tokens.json"

# Valeurs admises sans jeton : bordures fines, et zéro.
FREE_PX = {0, 1, 2}
# Exceptions documentées dans docs/design-system/README.md, « Règles de conception » :
# fond gris des planches qui présentent une fenêtre seule (annotation, pas l'app) ;
ANNOTATION_COLORS = {"#3A3F45"}
# traits du logo sur fond sombre (fichier fanal-mark-on-dark, un asset) ;
LOGO_STROKE = re.compile(r'stroke="#E4E6E2"', re.I)
# lettres des pastilles de réseau (10 px et moins) et chiffre décoratif de la page 404.
FONT_EXCEPTIONS = {96}
MAX_GLYPH_FONT = 10


def load_tokens():
    t = json.loads(TOKENS.read_text(encoding="utf-8"))
    colors = set()
    for tok in t["color"]["tokens"]:
        for v in tok["value"].values():
            colors.add(v.upper())
    font_sizes = set()
    for g in t["type"]["groups"]:
        for s in g["styles"]:
            font_sizes.add(int(s["fontSize"].rstrip("px")))
    spacing = {int(x["value"].rstrip("px")) for x in t["spacing"]["tokens"]}
    radius = set()
    for x in t["radius"]["tokens"]:
        v = x["value"]
        if v.endswith("px"):
            radius.add(int(v.rstrip("px")))
    sizes = {int(x["value"].rstrip("px")) for x in t["size"]["tokens"] if x["value"].endswith("px")}
    return colors, font_sizes, spacing, radius, sizes


def px_values(value):
    return [int(float(n)) for n in re.findall(r"(-?\d+(?:\.\d+)?)px", value)]


def check(path, tokens):
    colors, font_sizes, spacing, radius, sizes = tokens
    text = path.read_text(encoding="utf-8")
    body = text.split("<x-dc>", 1)[-1]
    body = re.sub(r"data-props='[^']*'", "", body)
    body = LOGO_STROKE.sub("", body)
    problems = []
    for hexa in re.findall(r"#[0-9A-Fa-f]{6}\b", body):
        if hexa.upper() not in colors | ANNOTATION_COLORS:
            problems.append(f"couleur {hexa}")
    for prop, value in re.findall(r"(font-size|padding|margin|gap|border-radius)\s*:\s*([^;\"]+)", body):
        for n in px_values(value):
            n = abs(n)
            if n in FREE_PX:
                continue
            if prop == "font-size" and (n <= MAX_GLYPH_FONT or n in FONT_EXCEPTIONS):
                continue
            ok = {"font-size": font_sizes, "border-radius": radius | {999}}.get(prop, spacing)
            if n not in ok:
                problems.append(f"{prop} {n}px")
    return problems


def main():
    tokens = load_tokens()
    files = [Path(a) for a in sys.argv[1:]] or sorted(HERE.glob("*.dc.html"))
    failed = 0
    for f in files:
        problems = check(f, tokens)
        if problems:
            failed += 1
            counts = {}
            for pb in problems:
                counts[pb] = counts.get(pb, 0) + 1
            detail = ", ".join(f"{k} ×{v}" if v > 1 else k for k, v in sorted(counts.items()))
            print(f"{f.name} : {detail}")
    print(f"{len(files) - failed} maquette(s) conformes sur {len(files)}.")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()

from pathlib import Path


ROOT = Path(__file__).resolve().parent


def main():
    template = (ROOT / "index.template.html").read_text(encoding="utf-8")
    app = (ROOT / "app.js").read_text(encoding="utf-8")
    for marker, name in (("CATALOG", "catalog-load.js"), ("CATALOG_VIEW", "catalog-view.js"), ("PASSES", "passes.js"),
                         ("ACCOUNT", "account.js"), ("IMAGE", "plan-image.js")):
        slot = f"/* DUGAE_{marker} */"
        assert app.count(slot) == 1
        app = app.replace(slot, (ROOT / name).read_text(encoding="utf-8"))
    template = template.replace("__DUGAE_STYLE__", (ROOT / "dugae.css").read_text(encoding="utf-8"))
    assert template.count("__APP_CODE__") == 1
    html = template.replace("__APP_CODE__", app)
    output = ROOT / "dist" / "index.html"
    output.parent.mkdir(exist_ok=True)
    output.write_text(html, encoding="utf-8", newline="\n")
    print(f"Built {output.relative_to(ROOT)}")


if __name__ == "__main__":
    main()

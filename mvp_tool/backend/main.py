import json
import os
import tempfile
from pathlib import Path

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from parse_to_json import parse_html_to_tree
from test_parse2 import extract_text_from_pdf2html

app = FastAPI(title="Financial Fraud Analysis API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

BACKEND_DIR = Path(__file__).parent


@app.post("/api/parse")
async def parse_report(file: UploadFile = File(...)):
    if not file.filename.lower().endswith((".html", ".htm")):
        raise HTTPException(400, "Only HTML files are supported")

    content = await file.read()

    with tempfile.NamedTemporaryFile(suffix=".html", delete=False, mode="wb") as tmp:
        tmp.write(content)
        tmp_path = tmp.name

    try:
        graph = parse_html_to_tree(tmp_path)
        with open(BACKEND_DIR / "graph.json", "w") as f:
            json.dump(graph, f, indent=2)

        stats = _compute_stats(BACKEND_DIR / "data.json")
        return {"status": "ok", "graph": graph, "stats": stats}
    finally:
        os.unlink(tmp_path)


@app.get("/api/graph")
async def get_graph():
    graph_path = BACKEND_DIR / "graph.json"
    if not graph_path.exists():
        raise HTTPException(404, "No graph found. Upload a file first.")
    with open(graph_path) as f:
        return json.load(f)


@app.get("/api/stats")
async def get_stats():
    data_path = BACKEND_DIR / "data.json"
    if not data_path.exists():
        raise HTTPException(404, "No data found.")
    return _compute_stats(data_path)


def _compute_stats(data_path: Path) -> dict:
    if not data_path.exists():
        return {}
    with open(data_path) as f:
        data = json.load(f)

    layers: dict[int, int] = {}
    banks: set[str] = set()
    total_amount = 0.0

    for row in data:
        layer = row.get("layer", 0)
        layers[layer] = layers.get(layer, 0) + 1
        bank = row.get("to_bank", "")
        if bank:
            banks.add(bank)
        try:
            amt = float(row.get("txn_amount", "0").replace(",", ""))
            total_amount += amt
        except (ValueError, AttributeError):
            pass

    return {
        "total_transactions": len(data),
        "total_layers": max(layers.keys()) if layers else 0,
        "unique_banks": len(banks),
        "total_amount": round(total_amount, 2),
        "transactions_per_layer": {str(k): v for k, v in sorted(layers.items())},
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

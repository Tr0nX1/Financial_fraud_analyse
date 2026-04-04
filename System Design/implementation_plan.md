# Foundational MVP: File to Chart Pipeline

We will skip all the "bells & whistles" (CrewAI, database, authentication, advanced analytics) and strictly implement the core pipeline: **Input File** \(\rightarrow\) **Output Chart**.

## Proposed Architecture for MVP

Our goal is a simple, stateless two-step process:

1. **Backend Script (Python)**
   - Takes a sample NCRP PDF or HTML file as input.
   - Parses the "Fund Trace" table to extract FROM and TO accounts via `pdfplumber` or `BeautifulSoup`.
   - Uses `NetworkX` to link the accounts layer by layer.
   - Exports the structured graph into a raw `data.json` file.

2. **Frontend UI (React + Vite)**
   - A single-page minimal web app built with React.
   - Imports the `data.json` directly.
   - Uses `react-d3-tree` to draw a simple hierarchical graph (the Output Chart).

## User Review Required
> [!IMPORTANT]
> **Sample Data Required**
> I noticed we don't have a sample NCRP complaint PDF or HTML file in the workspace yet. To build and test the parser accurately, I'll need a sample file. Could you please provide one?

## Proposed Changes

---

### Python Data Parser
We will create a command-line script that acts as our ingestion module.

#### [NEW] `data_parser/parse.py`
A python script that uses `pdfplumber` (or `bs4` if you provide the pdf2htmlEX output) to extract the transaction rows, determine parent-child node relationships, and dump `{name: "...", children: [...]}` JSON.
#### [NEW] `data_parser/requirements.txt`
Dependencies: `pdfplumber`, `networkx`, `pandas`

---

### React Frontend Chart
We will initialize a barebones Vite + React project.

#### [NEW] `frontend/package.json`
Dependencies: `react`, `react-dom`, `react-d3-tree`
#### [NEW] `frontend/src/App.jsx`
A single component that fetches our parsed JSON and renders the D3 tree. It won't have filters or a sidebar initially—just a clean, scrollable/zoomable tree visualization of the fund layers.

## Open Questions
> [!WARNING]
> 1. Do you have a dummy/sample NCRP PDF report (or the HTML version) that I can use to build the parser against right now?
> 2. Should I use `pdfplumber` for a PDF or `BeautifulSoup` for an HTML layout to write the parser? Providing a sample file first will largely dictate the approach.

## Verification Plan
1. Run the Python parser against your sample. Check `data.json` for proper layer nesting and node counts.
2. Run the Vite developer server for the frontend (`npm run dev`).
3. Manually verify the visual output in the browser to ensure the tree accurately represents the multi-layer fund trace.

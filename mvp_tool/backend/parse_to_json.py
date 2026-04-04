import re
import json
from bs4 import BeautifulSoup
import networkx as nx


# ─── helpers ──────────────────────────────────────────────────────────────────

def _clean_account(raw: str) -> str:
    """Strip spaces that pdf2htmlEX injects into account-number strings."""
    return re.sub(r'\s+', '', raw)


def _extract_txn_type(text: str) -> str:
    for t in ('UPI', 'IMPS', 'NEFT', 'RTGS', 'NACH'):
        if t in text.upper():
            return t
    return 'Transfer'


def _extract_txn_id(text: str) -> str:
    """Return a plausible transaction-ID string (long alphanumeric run)."""
    # Prefer long alphanumeric IDs like KKBKN62025…
    alnum = re.findall(r'[A-Z0-9]{12,}', text)
    if alnum:
        return alnum[0]
    # Fall back to long numeric string
    nums = re.findall(r'\d{12,}', text)
    return nums[0] if nums else ''


def _parse_amount(text: str) -> str:
    """Extract first Indian-format amount like 1,00,000.00"""
    m = re.search(r'\d{1,2}(?:,\d{2,3})*\.\d{2}', text)
    return m.group(0) if m else '0.00'


# ─── main parser ──────────────────────────────────────────────────────────────

def parse_html_to_tree(html_path: str) -> dict:
    with open(html_path, 'r', encoding='utf-8') as f:
        html_content = f.read()

    soup = BeautifulSoup(html_content, 'html.parser')
    divs = [d.get_text().strip() for d in soup.find_all('div', class_='t') if d.get_text().strip()]

    raw_rows = []

    for i, text in enumerate(divs):
        layer_match = re.search(r'Layer\s*:\s*(\d+)', text)
        if not layer_match:
            continue

        layer = int(layer_match.group(1))
        to_bank = divs[i - 1] if i > 0 else 'Unknown Bank'

        # --- forward window (after "Layer: N") ---
        lookahead = ' '.join(divs[i + 1: i + 20])

        amounts = re.findall(r'\d{1,2}(?:,\d{2,3})*\.\d{2}', lookahead)
        txn_amount     = amounts[0] if len(amounts) > 0 else '0.00'
        disputed_amount = amounts[1] if len(amounts) > 1 else txn_amount

        date_match = re.search(
            r'(\d{2}/\d{2}/\d{4}(?:\s+\d{1,2}:\d{2}:\d{2}\s*(?:AM|PM)?)?)',
            lookahead, re.IGNORECASE
        )
        txn_date = date_match.group(1).strip() if date_match else ''

        to_accs = re.findall(r'\d{9,}', lookahead)
        to_account = _clean_account(to_accs[0]) if to_accs else ''

        txn_id   = _extract_txn_id(lookahead)
        txn_type = _extract_txn_type(lookahead)

        # Remarks: text after the word "Remarks" in the window
        remarks_m = re.search(r'Remarks?\s*[:\-]?\s*(.{5,120})', lookahead, re.IGNORECASE)
        remarks = remarks_m.group(1).strip() if remarks_m else ''

        # --- backward window (to find parent account) ---
        lookbehind = ' '.join(divs[max(0, i - 20):i])
        from_accs = re.findall(r'\d{9,}', lookbehind)
        from_account = _clean_account(from_accs[-1]) if from_accs else 'Root'

        raw_rows.append({
            'id':              str(i),
            'layer':           layer,
            'to_bank':         to_bank,
            'to_account':      to_account,
            'from_account':    from_account if layer > 1 else 'Root',
            'txn_id':          txn_id,
            'txn_type':        txn_type,
            'txn_date':        txn_date,
            'txn_amount':      txn_amount,
            'disputed_amount': disputed_amount,
            'remarks':         remarks,
        })

    # ── group multiple transactions into one node per (layer, to_account, to_bank) ──
    # key: (to_account, to_bank, layer)  →  node dict
    account_nodes: dict[tuple, dict] = {}
    ordered_keys: list[tuple] = []

    for row in raw_rows:
        key = (row['to_account'] or row['id'], row['to_bank'], row['layer'])
        txn_obj = {
            'txnId':           row['txn_id'],
            'txnType':         row['txn_type'],
            'txnAmount':       row['txn_amount'],
            'disputedAmount':  row['disputed_amount'],
            'txnDate':         row['txn_date'],
            'remarks':         row['remarks'],
        }
        if key not in account_nodes:
            ordered_keys.append(key)
            account_nodes[key] = {
                'nodeId':       f"node_{row['id']}",
                'layer':        row['layer'],
                'to_bank':      row['to_bank'],
                'to_account':   row['to_account'],
                'from_account': row['from_account'],
                'totalAmount':  row['txn_amount'],
                'totalRecovered': '0.00',
                'transactions': [txn_obj],
            }
        else:
            # Same account – append transaction, update total
            node = account_nodes[key]
            node['transactions'].append(txn_obj)
            try:
                existing = float(node['totalAmount'].replace(',', ''))
                new_amt  = float(row['txn_amount'].replace(',', ''))
                total = existing + new_amt
                # format back to Indian style
                node['totalAmount'] = f'{total:,.2f}'
            except (ValueError, AttributeError):
                pass

    # ── build NetworkX directed graph ──────────────────────────────────────────
    G = nx.DiGraph()
    ROOT = 'Victim'
    G.add_node(ROOT, data={
        'name': 'Victim',
        'layer': 0,
        'accountNumber': '',
        'totalAmount': '0.00',
        'totalRecovered': '0.00',
        'transactions': [],
    })

    acc_to_node: dict[str, str] = {'Root': ROOT}

    for key in ordered_keys:
        node = account_nodes[key]
        nid = node['nodeId']

        G.add_node(nid, data={
            'name':           node['to_bank'],
            'layer':          node['layer'],
            'accountNumber':  node['to_account'],
            'totalAmount':    node['totalAmount'],
            'totalRecovered': node['totalRecovered'],
            'transactions':   node['transactions'],
        })

        parent = ROOT if node['layer'] == 1 else acc_to_node.get(node['from_account'], ROOT)
        G.add_edge(parent, nid)

        if node['to_account']:
            acc_to_node[node['to_account']] = nid

    # ── convert to react-d3-tree JSON ─────────────────────────────────────────
    def build_hierarchy(nid: str) -> dict:
        nd = G.nodes[nid]['data']
        return {
            'name': nd['name'],
            'attributes': {
                'layer':          nd['layer'],
                'accountNumber':  nd['accountNumber'],
                'totalAmount':    nd['totalAmount'],
                'totalRecovered': nd['totalRecovered'],
                'transactions':   nd['transactions'],
            },
            'children': [build_hierarchy(c) for c in G.successors(nid)],
        }

    return build_hierarchy(ROOT)


if __name__ == '__main__':
    import sys
    path = (sys.argv[1] if len(sys.argv) > 1
            else r'd:\developer\Financial Fraud Analysis\System Design\files\input files sample\Full Details of Complaint Report Manish Tandon html - Copy.html')
    tree = parse_html_to_tree(path)
    with open('graph.json', 'w') as f:
        json.dump(tree, f, indent=2)
    print(f"Done. Root has {len(tree['children'])} layer-1 children.")

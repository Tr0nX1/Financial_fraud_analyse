import re
from bs4 import BeautifulSoup

def extract_text_from_pdf2html(html_path):
    with open(html_path, 'r', encoding='utf-8') as f:
        html_content = f.read()

    # 1. Extract CSS rules for y (bottom coordinates) and x (left/width... wait, pdf2html usually defines .x1 { left: 10px; } or something)
    # Actually, pdf2htmlEX uses absolute positioning or margins. Let's just find the inline styles or the style tag
    css_text = ""
    soup = BeautifulSoup(html_content, 'html.parser')
    for style in soup.find_all('style'):
        css_text += style.get_text()

    # Extract .yN { bottom: ... }
    y_pattern = re.compile(r'\.(y[0-9a-fA-F]+)\s*\{\s*bottom:\s*([0-9.-]+)px')
    y_map = {}
    for match in y_pattern.finditer(css_text):
        y_map[match.group(1)] = float(match.group(2))

    # Extract .xN { left: ... }
    x_pattern = re.compile(r'\.(x[0-9a-fA-F]+)\s*\{\s*left:\s*([0-9.-]+)px')
    x_map = {}
    for match in x_pattern.finditer(css_text):
        x_map[match.group(1)] = float(match.group(2))

    page_texts = []
    
    # Process each page
    pages = soup.find_all('div', class_='pf')
    for page in pages:
        elements = []
        for div in page.find_all('div', class_='t'):
            text = div.get_text().strip()
            if not text:
                continue
            
            # Find y class
            y_val = 0.0
            x_val = 0.0
            classes = div.get('class', [])
            for c in classes:
                if c in y_map:
                    y_val = y_map[c]
                elif c in x_map:
                    x_val = x_map[c]
            
            elements.append((y_val, x_val, text))
            
        # Sort elements by y descending (larger bottom means higher on page), then x ascending
        elements.sort(key=lambda item: (-item[0], item[1]))
        
        # Group into lines (if y difference is small, say < 2.0, same line)
        lines = []
        current_line = []
        last_y = None
        
        for y_val, x_val, text in elements:
            if last_y is None or abs(y_val - last_y) > 2.0:
                if current_line:
                    # Sort current line by x
                    current_line.sort(key=lambda i: i[0])
                    lines.append(" ".join([i[1] for i in current_line]))
                current_line = [(x_val, text)]
                last_y = y_val
            else:
                current_line.append((x_val, text))
                
        if current_line:
            current_line.sort(key=lambda i: i[0])
            lines.append(" ".join([i[1] for i in current_line]))
            
        page_texts.append("\n".join(lines))
        
    return "\n\n---PAGE---\n\n".join(page_texts)

if __name__ == '__main__':
    text = extract_text_from_pdf2html(r'd:\developer\Financial Fraud Analysis\System Design\files\input files sample\Full Details of Complaint Report Manish Tandon html - Copy.html')
    with open('parsed_text.txt', 'w', encoding='utf-8') as f:
        f.write(text)
    print("Success. First 1000 chars:")
    print(text[:1000])


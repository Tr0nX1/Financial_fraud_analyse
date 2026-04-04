import zipfile
import xml.etree.ElementTree as ET

z = zipfile.ZipFile(r'd:\developer\Financial Fraud Analysis\System Design\Financial_Fraud_Analysis_Tool_System_Design.docx')
xml_content = z.read('word/document.xml')
root = ET.fromstring(xml_content)
ns = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
p_texts = []
for p in root.findall('.//w:p', ns):
    p_texts.append(''.join([t.text for t in p.findall('.//w:t', ns) if t.text]))

with open(r'd:\developer\Financial Fraud Analysis\System Design\parsed.txt', 'w', encoding='utf-8') as f:
    f.write('\n'.join(p_texts))

"""One style for the guide's text: s128 CIA, r65 RTC, $36,000, a space before the Act, and one dash.
   Works on the text of a page and never on its tags. python3 tools/uniform.py file.html"""
import re, sys
ACT = r'(?:RTA|CIIPA|CIA|ROA|MDA|MDR|MPA|MPR|MHA|LCA|LCR|YOA|EPA|CCSA|TOPCA|TOPC|GVA|RTC|AWA|PCA|CPA|HRSO|SAA|GRA|RBO|RT|CC|BA|FA|WA|SA)'
YEAR = r'(?!(?:19|20)\d\d\b)'
FORM = r'(?! Notice)'                       # "Section 79B Notice of Impound" is the name of a form
def text(t):
    t = re.sub(r'\b[Ss]ections? (?=\d)(?!\d+[A-Z]* Notice)', 's', t)
    t = re.sub(r'\b[Rr]egulations? (?=\d)' + YEAR, 'r', t)
    t = re.sub(r'\b[Rr]egs?\.? ?(?=\d)' + YEAR, 'r', t)
    t = re.sub(r'(?<![A-Za-z])[Ss]{1,2}\. ?(?=\d)', 's', t)
    t = re.sub(r'(?<![A-Za-z])[Rr]\. ?(?=\d)', 'r', t)
    t = re.sub(r'(?<![A-Za-z])([sr]\d+[A-Z]*?)(' + ACT + r')(?![\w(])(?! ?' + ACT + r'\b)', r'\1 \2', t)
    t = re.sub(r'\)(?=' + ACT + r'\b)', ') ', t)
    t = re.sub(r'\bRT ?\((AtD|Admin|Vehicles)\) ?(?=Regs|Act)', r'RT (\1) ', t)
    t = re.sub(r'\$(\d{4,})(?![\d,])', lambda m: '$' + format(int(m[1]), ','), t)
    t = re.sub(r'(?<=\d)PU\b', ' PU', t)
    t = re.sub(r'(?<=\S)– ', ' - ', t); t = t.replace('–', '-')
    return t
def page(h):
    out = []
    for p in re.split(r'(<(?:style|script)\b.*?</(?:style|script)>|<[^>]+>)', h, flags=re.S): out.append(p if p.startswith('<') else text(p))
    return ''.join(out)
if __name__ == '__main__':
    p = sys.argv[1]; h = open(p, encoding='utf-8').read(); open(p, 'w', encoding='utf-8').write(page(h))

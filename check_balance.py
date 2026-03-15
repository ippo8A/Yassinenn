
import re

with open(r'c:/Users/youssef/Desktop/Yacinetech/client/src/pages/AdminDashboard.jsx', 'r', encoding='utf-8') as f:
    content = f.read()

braces_open = content.count('{')
braces_close = content.count('}')
parens_open = content.count('(')
parens_close = content.count(')')
divs_open = content.count('<div')
divs_close = content.count('</div>')
main_open = content.count('<main')
main_close = content.count('</main>')

print(f"Braces: {{: {braces_open}, }}: {braces_close}")
print(f"Parens: (: {parens_open}, ): {parens_close}")
print(f"Divs: <div: {divs_open}, </div>: {divs_close}")
print(f"Main: <main: {main_open}, </main>: {main_close}")

# Simple stack-based tag balancer for common tags
def check_balance(text):
    stack = []
    # simplified regex for tags
    tags = re.findall(r'<(div|main|aside|header|footer|nav|ul|li|table|thead|tbody|tr|td|h1|h2|h3|p|span|button|form|input|textarea|label|aside|section|article|header|footer|nav|ul|li|table|thead|tbody|tr|td|h1|h2|h3|p|span|button|form|input|textarea|label|/div|/main|/aside|/header|/footer|/nav|/ul|/li|/table|/thead|/tbody|/tr|/td|/h1|/h2|/h3|/p|/span|/button|/form|/aside|/main|/header|/footer|/nav|/ul|/li|/table|/thead|/tbody|/tr|/td|/h1|/h2|/h3|/p|/span|/button|/form)>', text)
    
    for tag in tags:
        if tag.startswith('/'):
            if not stack:
                print(f"Extra closing tag: {tag}")
                continue
            last = stack.pop()
            if last != tag[1:]:
                print(f"Mismatched tag: open={last}, close={tag}")
        else:
            stack.append(tag)
    
    if stack:
        print(f"Unclosed tags: {stack}")
    else:
        print("Tags are balanced (simplified check)")

check_balance(content)

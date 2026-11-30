import re, sys
src = open('dist-artifact/index.html', encoding='utf-8').read()
head = re.search(r'<head>(.*?)</head>', src, re.S).group(1)
body = re.search(r'<body>(.*?)</body>', src, re.S).group(1)
# buang meta/link yang sudah disediakan kerangka artifact atau tidak bisa dimuat di sana
head = re.sub(r'<meta charset[^>]*>|<meta name="viewport"[^>]*>|<link rel="(manifest|icon|apple-touch-icon)"[^>]*>', '', head)
title = re.search(r'<title>.*?</title>', head).group(0)
head = head.replace(title, '')
out = title + '\n<style>:root{color-scheme:light}html,body{background:#FFD43B;color:#13183A}</style>\n' + head.strip() + '\n' + body.strip() + '\n'
open('dist-artifact/siswa-verse.html', 'w', encoding='utf-8').write(out)
print(len(out), out[:300].replace('\n', ' '))

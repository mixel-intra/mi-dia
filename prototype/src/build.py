"""Arma prototype/index.html a partir de las fuentes. Uso: python3 build.py"""
import os
d = os.path.dirname(os.path.abspath(__file__)) + '/'
base = open(d + 'base.css', encoding='utf-8').read()
css = ''.join(open(d + f, encoding='utf-8').read()
              for f in ('extra.css', 'extra2.css', 'extra3.css', 'extra4.css', 'extra5.css', 'extra6.css', 'extra7.css'))
body = open(d + 'body.html', encoding='utf-8').read()
head = ('<!DOCTYPE html>\n<html lang="es">\n<head>\n<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
        '<title>Tablero de pendientes</title>\n<style>\n')
open(d + '../index.html', 'w', encoding='utf-8').write(head + base + css + '</style>\n</head>\n' + body)
print('ok')

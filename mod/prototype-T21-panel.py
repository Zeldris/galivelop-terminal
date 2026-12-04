#!/usr/bin/env python3
"""PROTOTIPO T21 — se tira cuando se elija. No es código del mod.

Pinta en texto (ANSI, colores de la paleta oscura) la tabla de segundo plano del Panel y la banda
de /gvterm mini a 80, 96, 120 y 160 columnas, con filas reales, en varias variantes.

    python3 mod/prototype-T21-panel.py            # todo
    python3 mod/prototype-T21-panel.py 120        # un ancho
    python3 mod/prototype-T21-panel.py --plain    # sin colores
"""
import sys
import unicodedata

PLAIN = '--plain' in sys.argv
ANCHOS = [int(a) for a in sys.argv[1:] if a.isdigit()] or [80, 96, 120, 160]

C = dict(verde='#3fb27f', celeste='#1aa6df', ambar='#e0a526', magenta='#e0559a',
         acento='#8f82ee', tinta='#e6eef3', alga='#8fb09e')


def pinta(texto, color, bold=False, dim=False):
    if PLAIN:
        return texto
    r, g, b = (int(C[color][i:i + 2], 16) for i in (1, 3, 5))
    pre = ('\x1b[1m' if bold else '') + ('\x1b[2m' if dim else '')
    return f'{pre}\x1b[38;2;{r};{g};{b}m{texto}\x1b[0m'


def ancho(s):
    return sum(2 if unicodedata.east_asian_width(ch) in 'WF' else 1 for ch in s)


def corta(s, w):
    if ancho(s) <= w:
        return s
    out = ''
    for ch in s:
        if ancho(out + ch) > w - 1:
            break
        out += ch
    return out + '…'


def celda(s, w, derecha=False):
    s = corta(s, w)
    hueco = ' ' * (w - ancho(s))
    return (hueco + s) if derecha else (s + hueco)


# ── Filas reales (de las sesiones de T10) ───────────────────────────────────────────────
EST = {
    'trabaja': ('●', 'trabaja', 'celeste'), 'espera': ('◌', 'espera', 'ambar'),
    'terminado': ('✓', 'terminado', 'verde'), 'falló': ('✗', 'falló', 'magenta'),
    'detenido': ('✗', 'detenido', 'magenta'), 'programada': ('◌', 'programada', 'ambar'),
    'desconocido': ('?', 'desconocido', 'ambar'),
}
FILAS = [
    # desc, tipo, modelo, esfuerzo, tokens, estado, tiempo, coste
    ('Arreglos de la revisión de T10 (4 hallazgos)', 'gw-worker', 'Sonnet 5.5', 'med', '45k', 'trabaja', '4m10', '$0.21'),
    ('Revisión del diff de T10 contra origin/main', 'gw-reviewer', 'Opus 5.5', 'high', '182k', 'terminado', '11m32', '$2.47'),
    ('Buscar dónde se dibuja la banda del prompt', 'Explore', 'Haiku 5.5', '', '9k', 'terminado', '38s', '$0.01'),
    ('claude plugin test mod', 'shell', '', '', '', 'trabaja', '1m05', ''),
    ('CI del PR #18', 'monitor', '', '', '', 'trabaja', '6m40', ''),
    ('↳ bash .claude/gw/scripts/push.sh agent/T10-segundo-plano', 'shell', '', '', '', 'falló', '12s', ''),
    ('Mirar el CI de version/0.3.0', 'programada', '', '', '', 'programada', '↻ en 12m', ''),
    ('Tarea b7f3e2 lanzada antes de cargar el mod', 'desconocido', '', '', '', 'desconocido', '0s', ''),
]
CAB = ('SEGUNDO PLANO', 'Tipo', 'Modelo · esfuerzo', 'Tokens', 'Estado', 'Tiempo', 'Coste')


def leyenda(dentro):
    partes = [pinta('──', 'alga')]
    usado = 2
    for k in ('trabaja', 'espera', 'terminado', 'falló'):
        i, t, c = EST[k]
        partes.append(pinta(f' {i} {t} ', c))
        usado += len(t) + 4
    partes.append(pinta('─' * max(0, dentro - usado), 'alga'))
    return ''.join(partes)


# ── Variante 0: lo de hoy (register.tsx) ────────────────────────────────────────────────
def tabla_hoy(total):
    dentro = total - 2
    q = dentro // 4
    amplia = total >= 96
    tipo_w = min(q, max(ancho(s) for s in [CAB[1]] + [f[1] for f in FILAS]) + 1)
    w = (dict(tipo=tipo_w, modelo=q - 7, tokens=7, estado=14, tiempo=11, coste=max(7, q - 25)) if amplia
         else dict(tipo=0, modelo=11, tokens=6, estado=3, tiempo=10, coste=7))
    w['desc'] = max(12, dentro - sum(w.values()))
    orden = ['desc', 'tipo', 'modelo', 'tokens', 'estado', 'tiempo', 'coste']

    def linea(vals, colores, bold0=False):
        out = ''
        for k, v, col in zip(orden, vals, colores):
            if w[k] <= 0:
                continue
            # paddingRight 1 dentro del ancho de la celda
            out += pinta(celda(v, w[k] - 1), col, bold=bold0 and k == 'desc') + ' '
        return out

    lineas = [leyenda(dentro), linea([CAB[0], CAB[1], CAB[2] if amplia else 'Modelo', CAB[3],
                                      CAB[4] if amplia else '', CAB[5], CAB[6]],
                                     ['acento'] + ['alga'] * 6, bold0=True)]
    for d, t, m, e, tok, est, tiempo, coste in FILAS:
        i, et, ec = EST[est]
        mod = m + (f' · {e}' if amplia and e and m else '')
        lineas.append(linea([d, t, mod, tok, f'{i} {et}' if amplia else i, tiempo, coste],
                            ['tinta', 'alga', 'acento', 'tinta', ec, 'tinta', 'tinta']))
    return lineas


# ── Variantes nuevas (Q-92 a) ───────────────────────────────────────────────────────────
# Hueco de 2 espacios entre columnas, Tipo en alga atenuado, Modelo en acento, cifras a la derecha.
# A: cada columna mide su texto más largo; la descripción se queda con el resto.
# B: como A, pero la descripción también mide su texto más largo: la tabla queda junta a la
#    izquierda y lo que sobra, vacío a la derecha.
HUECO = 2


def filas_tabla(amplia):
    out = []
    for d, t, m, e, tok, est, tiempo, coste in FILAS:
        mod = m + (f' · {e}' if amplia and e and m else '')
        out.append((d, t, mod, tok, est, tiempo, coste))
    return out


def tabla_nueva(total, rejilla=False):
    dentro = total - 2
    amplia = total >= 96
    filas = filas_tabla(amplia)
    cab = list(CAB) if amplia else [CAB[0], '', 'Modelo', CAB[3], '', CAB[5], CAB[6]]
    est_txt = lambda k: (f'{EST[k][0]} {EST[k][1]}' if amplia else EST[k][0])
    mide = lambda i, f=lambda r, i: r[i]: max([ancho(cab[i])] + [ancho(f(r, i)) for r in filas])
    w = {
        'tipo': mide(1) if amplia else 0,
        'modelo': mide(2) if amplia else 10,
        'tokens': mide(3),
        'estado': max([ancho(cab[4])] + [ancho(est_txt(r[4])) for r in filas]),
        'tiempo': mide(5),
        'coste': mide(6),
    }
    resto = sum(v for v in w.values()) + HUECO * sum(1 for v in w.values() if v > 0)
    w['desc'] = max(12, dentro - resto)
    if rejilla:
        # B: la descripción mide su texto más largo (con el resto como tope): sobra a la derecha.
        w['desc'] = max(12, min(w['desc'], max([ancho(cab[0])] + [ancho(r[0]) for r in filas])))
    orden = ['desc', 'tipo', 'modelo', 'tokens', 'estado', 'tiempo', 'coste']
    derecha = {'tokens', 'tiempo', 'coste'}

    def linea(vals, estilos):
        partes = []
        for k, v, (col, bold, dim) in zip(orden, vals, estilos):
            if w[k] <= 0:
                continue
            partes.append(pinta(celda(v, w[k], k in derecha), col, bold, dim))
        return (' ' * HUECO).join(partes)

    cab_est = [('acento', True, False)] + [('alga', False, False)] * 6
    lineas = [leyenda(dentro), linea(cab, cab_est)]
    for d, t, mod, tok, est, tiempo, coste in filas:
        lineas.append(linea([d, t, mod, tok, est_txt(est), tiempo, coste], [
            ('tinta', False, False), ('alga', False, True), ('acento', False, False), ('tinta', False, False),
            (EST[est][2], False, False), ('tinta', False, False), ('tinta', False, False)]))
    return lineas


# ── Columnas de arriba (iguales en todas las variantes, para ver la rejilla) ────────────
def columnas(total):
    dentro = total - 2
    por = 4 if total >= 96 else 2 if total >= 62 else 1
    cw = dentro // por
    cols = [
        ('SESIÓN', [('Proyecto', 'galivelop-terminal', 'tinta'), ('Rama', 'agent/T21-diseno-panel', 'tinta'),
                    ('Tarea', 'T21  CI ✓', 'tinta'), ('Repo', '◌ ✚1 sin commit', 'ambar'), ('Modelo', 'Opus 5.5', 'acento')]),
        ('USO', [('Contexto', '▰▰▰▱▱▱ 54%', 'verde'), ('Tokens', '86k/160k', 'tinta'),
                 ('Coste', '$3.21', 'tinta'), ('Caché', '✓ 52 min', 'verde')]),
        ('LÍMITES', [('5 h', '▰▰▱▱ 42% ↻1h05', 'verde'), ('semana', '▰▰▰▱ 71% ↻2d4h', 'ambar')]),
        ('MÁQUINA', [('CPU', '61 °C', 'verde'), ('GPU', '74 °C', 'ambar'), ('Agentes', '● 3 en marcha', 'celeste')]),
    ]
    out = []
    for i in range(0, 4, por):
        grupo = cols[i:i + por]
        alto = max(len(c[1]) for c in grupo) + 1
        for f in range(alto):
            linea = ''
            for titulo, filas in grupo:
                if f == 0:
                    linea += pinta(celda(titulo, cw), 'acento', bold=True)
                elif f - 1 < len(filas):
                    et, v, col = filas[f - 1]
                    linea += pinta(celda(et, 9), 'alga') + pinta(celda(v, cw - 9 - 1), col) + ' '
                else:
                    linea += ' ' * cw
            out.append(linea)
    return out


# ── /gvterm mini: una fila sobre el prompt ──────────────────────────────────────────────
# Debajo del prompt ya está la Línea de estado (proyecto, rama, modelo, ctx, límites, CPU).
# M1: lo que la Línea de estado no dice: Espera, contexto con barra, coste, y el segundo plano por tipo.
# M2: el segundo plano por nombre (lo que está en marcha, con su tiempo); el resto se cae primero.
def mini(total, variante):
    sep = pinta(' │ ', 'alga')
    if variante == 1:
        trozos = [
            pinta('◌ espera: permiso Bash', 'ambar'),
            pinta('● 2 subagentes  ● 2 shells  ● 1 monitor  ◌ 1 programada', 'celeste'),
            pinta('ctx ▰▰▰▱▱▱ 54%', 'verde'),
            pinta('$3.21', 'tinta'),
        ]
        planos = ['◌ espera: permiso Bash', '● 2 subagentes  ● 2 shells  ● 1 monitor  ◌ 1 programada',
                  'ctx ▰▰▰▱▱▱ 54%', '$3.21']
    else:
        trozos = [
            pinta('◌ permiso Bash', 'ambar'),
            pinta('● gw-worker 4m10', 'celeste') + '  ' + pinta('● test mod 1m05', 'celeste') + '  '
            + pinta('● CI #18 6m40', 'celeste') + '  ' + pinta('◌ CI ↻ en 12m', 'ambar'),
            pinta('ctx 54%', 'verde'),
            pinta('$3.21', 'tinta'),
        ]
        planos = ['◌ permiso Bash', '● gw-worker 4m10  ● test mod 1m05  ● CI #18 6m40  ◌ CI ↻ en 12m',
                  'ctx 54%', '$3.21']
    # Se quitan trozos desde el final hasta que cabe; el último que queda se corta con «…».
    while len(trozos) > 1 and ancho(' │ '.join(planos)) > total:
        trozos.pop(); planos.pop()
    if ancho(' │ '.join(planos)) > total:
        return pinta(corta(planos[0], total), 'ambar')
    return sep.join(trozos)


def regla(total, titulo):
    return pinta(f'┄┄ {titulo} ' + '┄' * max(0, total - len(titulo) - 4), 'alga', dim=True)


if __name__ == '__main__':
    for total in ANCHOS:
        print(pinta(f'\n══════════ {total} columnas ' + '═' * max(0, total - 22), 'acento', bold=True))
        print(regla(total, 'Columnas de arriba (como hoy)'))
        for l in columnas(total):
            print(' ' + l)
        for nombre, f in [('0 · hoy', lambda: tabla_hoy(total)),
                          ('A · 2 espacios, cifras a la derecha, cada columna a su texto', lambda: tabla_nueva(total)),
                          ('B · como A, todo junto a la izquierda', lambda: tabla_nueva(total, True))]:
            print(regla(total, nombre))
            for l in f():
                print(' ' + l)
        print(regla(total, '/gvterm mini · M1 (Espera, ctx, coste, segundo plano por tipo)'))
        print(mini(total, 1))
        print(regla(total, '/gvterm mini · M2 (segundo plano por nombre y tiempo)'))
        print(mini(total, 2))

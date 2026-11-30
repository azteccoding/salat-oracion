"""Prepara una figura del ṣalāt para el sitio.

Quita el fondo claro, recorta, escala y lleva el color al patrón HSV
(la figura de perfil de Mālik b. al-Ḥuwayriṯ), y guarda un webp transparente
y una vista previa sobre fondo oscuro.

Uso:
    python preparar_figura.py original.png public/img/salat/nombre.webp [carpeta_previas]

Escala fija (0.5 del original), no por alto del recorte: así una figura
inclinada o postrada conserva el mismo tamaño que una de pie.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

# Patrón: takbir-malik-perfil (mediana de los píxeles opacos, escala 0-255 de PIL)
PATRON_HSV = (25.0, 115.0, 232.0)
ESCALA = 0.5
MARGEN = 16


def quitar_fondo(im):
    a = np.asarray(im.convert("RGB")).astype(np.float32)
    h, w, _ = a.shape
    borde = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    bg = np.median(borde, axis=0)
    dist = np.sqrt(((a - bg) ** 2).sum(axis=2))
    # .copy(): floodfill no modifica imágenes creadas directo de numpy
    cand = Image.fromarray(np.where(dist < 22, 255, 0).astype(np.uint8), "L").copy()
    for p in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), (w // 2, 0), (0, h // 2), (w - 1, h // 2)]:
        if cand.getpixel(p) == 255:
            ImageDraw.floodfill(cand, p, 128)
    # también los huecos encerrados (entre pies, bajo los brazos)
    fondo = (np.asarray(cand) == 128) | (dist < 34)
    # sombras de contacto en el suelo: grises (poca saturación), la figura es beige saturado
    mx, mn = a.max(axis=2), a.min(axis=2)
    sat = (mx - mn) / np.maximum(mx, 1)
    fondo |= (sat < 0.12) & (mx > 90)
    fd = np.asarray(Image.fromarray(fondo.astype(np.uint8) * 255, "L").filter(ImageFilter.MaxFilter(5))) > 0
    nd = np.asarray(Image.fromarray((~fondo).astype(np.uint8) * 255, "L").filter(ImageFilter.MaxFilter(5))) > 0
    anillo = fd & nd
    alpha = (~fondo).astype(np.float32)
    suave = np.clip((dist - 8) / 30, 0, 1)
    # en el contorno, un gris (sombra) no cuenta como figura aunque esté lejos del blanco
    suave = np.minimum(suave, np.clip((sat - 0.08) / 0.15, 0, 1))
    alpha[anillo] = suave[anillo]
    alpha = np.asarray(
        Image.fromarray((alpha * 255).astype(np.uint8), "L").filter(ImageFilter.GaussianBlur(0.6))
    ).astype(np.float32) / 255
    al = np.clip(alpha, 1e-3, 1)[..., None]
    rgb = np.clip((a - bg * (1 - al)) / al, 0, 255)  # des-mezcla el blanco del contorno
    rgb = np.where(al > 0.02, rgb, 0)
    return Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), "RGBA")


def mediana_hsv(im):
    a = np.asarray(im)
    m = a[..., 3] > 250
    return np.median(np.asarray(im.convert("RGB").convert("HSV")).astype(float)[m], 0)


def igualar_color(im, patron=PATRON_HSV):
    h, s, v = mediana_hsv(im)
    a = np.asarray(im)
    hsv = np.asarray(im.convert("RGB").convert("HSV")).astype(float)
    hsv[..., 0] = (hsv[..., 0] + (patron[0] - h)) % 256
    hsv[..., 1] = np.clip(hsv[..., 1] * patron[1] / s, 0, 255)  # proporcional: conserva sombras
    hsv[..., 2] = np.clip(hsv[..., 2] * patron[2] / v, 0, 255)
    rgb = np.asarray(Image.fromarray(hsv.astype(np.uint8), "HSV").convert("RGB"))
    return Image.fromarray(np.dstack([rgb, a[..., 3]]), "RGBA"), (h, s, v)


def main():
    src, dst = sys.argv[1], sys.argv[2]
    previas = sys.argv[3] if len(sys.argv) > 3 else os.path.dirname(dst)
    img = quitar_fondo(Image.open(src))
    img = img.crop(img.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())
    lienzo = Image.new("RGBA", (img.width + 2 * MARGEN, img.height + 2 * MARGEN), (0, 0, 0, 0))
    lienzo.paste(img, (MARGEN, MARGEN))
    lienzo = lienzo.resize((round(lienzo.width * ESCALA), round(lienzo.height * ESCALA)), Image.LANCZOS)
    lienzo, antes = igualar_color(lienzo)
    lienzo.save(dst, "WEBP", quality=82, method=6, alpha_quality=90)
    previa = Image.new("RGBA", lienzo.size, (20, 28, 40, 255))
    previa.alpha_composite(lienzo)
    nombre = os.path.splitext(os.path.basename(dst))[0]
    previa.convert("RGB").save(os.path.join(previas, nombre + "-oscuro.png"))
    print(f"{dst} {lienzo.size[0]}x{lienzo.size[1]}  HSV antes {antes[0]:.0f}/{antes[1]:.0f}/{antes[2]:.0f}"
          f" -> {mediana_hsv(lienzo)[0]:.0f}/{mediana_hsv(lienzo)[1]:.0f}/{mediana_hsv(lienzo)[2]:.0f}")


if __name__ == "__main__":
    main()
